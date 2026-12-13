(() => {
  "use strict";
  const PROBE_EVENT = "__vamber_probe__";
  const PROBE_ATTR = "data-vamber-probe";
  const NOISE_COMPONENTS = new Set([
    "Fragment", "Suspense", "StrictMode", "Profiler", "ErrorBoundary",
    "Provider", "Consumer", "Context", "ForwardRef", "Memo",
    "Primitive", "Slot", "Slottable", "Presence", "Portal",
    "Collection", "CollectionSlot", "CollectionItemSlot",
    "DismissableLayer", "DismissableLayerBranch", "FocusScope", "FocusGuards",
    "Popper", "PopperAnchor", "PopperContent", "RovingFocusGroup", "RovingFocusGroupItem",
    "InnerLayoutRouter", "OuterLayoutRouter", "RedirectErrorBoundary", "RedirectBoundary",
    "NotFoundErrorBoundary", "NotFoundBoundary", "LoadingBoundary", "ErrorBoundaryHandler",
    "ScrollAndFocusHandler", "RenderFromTemplateContext", "HotReload",
    "AppRouter", "ServerRoot", "Root", "Head", "Html", "Body", "Router", "Routes", "Route"
  ]);

  function cleanSourcePath(rawFile, lineNumber) {
    if (!rawFile || typeof rawFile !== "string") return "";
    let file = rawFile
      .replace(/^rsc:\/\/[^/]+\/[^/]+\//i, "")
      .replace(/^(webpack-internal:\/\/\/|vite:\/\/\/|file:\/\/\/|https?:\/\/[^/]+\/)/i, "")
      .replace(/^(\(\w+-pages-browser\)\/|\.\.?\/)+/, "")
      .replace(/^\/@fs\//, "")
      .split("?")[0]
      .split("#")[0]
      .replace(/\\/g, "/")
      .trim();

    if (!file || /(^|\/)(node_modules|\.next|\.nuxt|\.svelte-kit|\.vite|dist|build|chunks)\//i.test(file)) {
      return "";
    }
    const parts = file.split("/").filter(Boolean);
    const srcIdx = parts.findIndex((p) => /^(src|app|pages|components|views|lib|modules|features)$/i.test(p));
    const trimmed = srcIdx !== -1 ? parts.slice(srcIdx).join("/") : parts.slice(-4).join("/");
    return lineNumber ? `${trimmed}:${lineNumber}` : trimmed;
  }

  function parseStackSource(stack) {
    if (!stack || typeof stack !== "string") return "";
    for (const line of stack.split("\n")) {
      const match = line.match(/(?:https?:\/\/[^/\s]+\/|webpack-internal:\/\/\/|\/@fs\/)?([^\s():?]+\.(?:tsx|ts|jsx|js|vue|svelte))(?:\?[^\s:)]*)?:(\d+)(?::\d+)?/i);
      if (match) {
        // Stack frames point at the transpiled module, so the line is only approximate ("~").
        const cleaned = cleanSourcePath(match[1], match[2] ? `~${match[2]}` : "");
        if (cleaned) return cleaned;
      }
    }
    return "";
  }

  // Shared UI-kit folders (shadcn `components/ui`, design systems...). An element defined there is
  // rarely what the user wants to edit; the call site that renders it is.
  const PRIMITIVE_PATH = /(^|\/)(ui|primitives?|design-system|atoms)\//i;
  const sourceFile = (source) => String(source || "").replace(/:~?\d+$/, "");

  function pushSource(list, source) {
    if (!source) return;
    if (list.length && sourceFile(list[list.length - 1]) === sourceFile(source)) return;
    list.push(source);
  }

  // `list` is ordered innermost-first: [where the DOM node is written, where its owner is used, ...]
  function pickSources(list) {
    if (!list.length) return { source: "" };
    const first = list[0];
    if (PRIMITIVE_PATH.test(sourceFile(first))) {
      const usage = list.find((s) => !PRIMITIVE_PATH.test(sourceFile(s)));
      if (usage) return { source: usage, definedIn: first };
    }
    return { source: first, usedIn: list[1] || "" };
  }

  const SKIP_PROP = /^(children|className|class|style|key|ref|as|asChild|id|tabIndex|dangerouslySetInnerHTML|on[A-Z].*|aria-.*|data-.*|render[A-Z]?.*)$/;
  const SENSITIVE_PROP = /password|token|secret|api[_-]?key|auth|cookie|value|href|url|session|credential/i;

  function formatProps(name, props) {
    if (!name || !props || typeof props !== "object") return null;
    const out = [];
    try {
      for (const key of Object.keys(props)) {
        if (out.length >= 6) break;
        if (SKIP_PROP.test(key) || SENSITIVE_PROP.test(key)) continue;
        const value = props[key];
        if (typeof value === "string") {
          const text = value.trim();
          if (!text || text.length > 40 || /[\n\r]/.test(text)) continue;
          out.push(`${key}="${text.replace(/"/g, "\\\"")}"`);
        } else if (typeof value === "number" && Number.isFinite(value)) {
          out.push(`${key}={${value}}`);
        } else if (value === true) {
          out.push(key);
        }
      }
    } catch {}
    return out.length ? { name, text: out.join(" ") } : null;
  }

  function normalizeComponentName(rawName) {
    if (!rawName || typeof rawName !== "string") return "";
    let name = rawName.trim();
    const wrapperMatch = name.match(/^(?:ForwardRef|Memo|Context\.Provider|Styled)\(([^)]+)\)$/);
    if (wrapperMatch) name = wrapperMatch[1].trim();
    name = name.replace(/\$.*$/, "");
    if (
      name.length <= 1 ||
      /^[a-z]/.test(name) ||
      /^_?[A-Z0-9]{1,2}$/.test(name) ||
      NOISE_COMPONENTS.has(name) ||
      /(Provider|Context|Boundary|Slot|Portal|Presence|Fragment)$/.test(name)
    ) {
      return "";
    }
    return name;
  }

  function getReactTypeName(type) {
    if (!type) return "";
    if (typeof type === "function") return type.displayName || type.name || "";
    if (typeof type === "object") {
      return (
        type.displayName ||
        type.name ||
        type.render?.displayName ||
        type.render?.name ||
        type.type?.displayName ||
        type.type?.name ||
        ""
      );
    }
    return "";
  }

  function extractFrameworkMetadata(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) return null;

    // 1. React (16–19)
    let fiber = null;
    for (let el = element, depth = 0; el && depth < 4; el = el.parentElement, depth++) {
      const key = Object.keys(el).find(
        (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$")
      );
      if (key && el[key]) {
        fiber = el[key];
        break;
      }
    }

    if (fiber) {
      const sourceOf = (f) => {
        const dbg = f._debugSource;
        if (dbg?.fileName) {
          const cleaned = cleanSourcePath(dbg.fileName, dbg.lineNumber);
          if (cleaned) return cleaned;
        }
        return f._debugStack?.stack ? parseStackSource(f._debugStack.stack) : "";
      };

      const collectFromChain = (startFiber, stepKey) => {
        const names = [];
        const seen = new Set();
        const sources = [];
        let props = null;
        for (
          let curr = startFiber, steps = 0;
          curr && steps < 35 && (names.length < 5 || sources.length < 4);
          curr = curr[stepKey], steps++
        ) {
          if (sources.length < 4) pushSource(sources, sourceOf(curr));
          if (names.length < 5) {
            const clean = normalizeComponentName(getReactTypeName(curr.type));
            if (clean && !seen.has(clean)) {
              if (!names.length) props = formatProps(clean, curr.memoizedProps);
              names.push(clean);
              seen.add(clean);
            }
          }
        }
        return { names: names.reverse(), sources, props };
      };

      const ownerResult = collectFromChain(fiber, "_debugOwner");
      const returnResult = ownerResult.names.length < 2 || !ownerResult.sources.length
        ? collectFromChain(fiber, "return")
        : null;
      const useReturn = Boolean(returnResult && returnResult.names.length > ownerResult.names.length);
      const finalNames = useReturn ? returnResult.names : ownerResult.names;
      const finalProps = useReturn ? returnResult.props : ownerResult.props;
      const finalSources = ownerResult.sources.length ? ownerResult.sources : (returnResult?.sources || []);

      if (finalNames.length || finalSources.length) {
        return {
          component: finalNames.slice(-4).join(" > "),
          ...pickSources(finalSources),
          props: finalProps
        };
      }
    }

    // 2. Vue 3 & Vue 2
    for (let el = element, depth = 0; el && depth < 5; el = el.parentElement, depth++) {
      if (el.__vueParentComponent) {
        const names = [];
        const seen = new Set();
        const sources = [];
        let props = null;
        for (
          let comp = el.__vueParentComponent, steps = 0;
          comp && steps < 15 && (names.length < 4 || sources.length < 4);
          comp = comp.parent, steps++
        ) {
          const file = comp.type?.__file || "";
          if (sources.length < 4) pushSource(sources, cleanSourcePath(file));
          const rawName = comp.type?.__name || comp.type?.name || (file ? file.split("/").pop().replace(/\.vue$/i, "") : "");
          if (names.length < 4 && rawName && !seen.has(rawName) && !/^(Transition|KeepAlive|Teleport|Suspense|RouterView|RouterLink)$/.test(rawName)) {
            if (!names.length) props = formatProps(rawName, comp.props);
            names.push(rawName);
            seen.add(rawName);
          }
        }
        names.reverse();
        if (names.length || sources.length) {
          return { component: names.join(" > "), ...pickSources(sources), props };
        }
      }

      if (el.__vue__) {
        const vm = el.__vue__;
        const file = vm.$options?.__file || "";
        const name = vm.$options?.name || vm.$options?._componentTag || "";
        const source = cleanSourcePath(file);
        if (name || source) return { component: name, source };
      }

      // 3. Svelte
      if (el.__svelte_meta?.loc) {
        const { file, line } = el.__svelte_meta.loc;
        const source = cleanSourcePath(file, line);
        const name = file ? file.split("/").pop().replace(/\.svelte$/i, "") : "";
        if (name || source) return { component: name, source };
      }
    }

    // 4. Angular (dev mode)
    try {
      if (typeof window !== "undefined" && window.ng) {
        const comp = window.ng.getOwningComponent?.(element) || window.ng.getComponent?.(element);
        const name = comp?.constructor?.name?.replace(/^_/, "");
        if (name) return { component: name, source: "" };
      }
    } catch {}

    return null;
  }


  document.addEventListener(PROBE_EVENT, event => {
    const target = event.composedPath().find(node => node instanceof Element);
    if (!target) return;
    try {
      const meta = extractFrameworkMetadata(target);
      if (meta) target.setAttribute(PROBE_ATTR, JSON.stringify(meta));
    } catch {}
  }, true);
})();
