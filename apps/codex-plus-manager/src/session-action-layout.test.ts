import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { it } from "node:test";

const source = await readFile(new URL("../../../assets/inject/renderer-inject.js", import.meta.url), "utf8");
const extract = (name: string) => {
  const match = source.match(new RegExp(`^  function ${name}\\([^]*?^  \\}`, "m"));
  assert.ok(match, name);
  return match[0];
};

it("keeps the single-row entry point and batches global action layout", () => {
  assert.match(extract("syncActionGroupLayout"), /syncActionGroupLayouts\(\[\{ row, group \}\]\)/);
  const all = extract("syncActionGroupsLayout");
  assert.match(all, /force = false/);
  assert.match(all, /syncActionGroupLayouts\(sessionRows\(\)\.map/);
  assert.doesNotMatch(all, /forEach|syncActionGroupLayout\(/);
});

it("separates each action layout measurement phase without copying native resting colors", () => {
  const layout = extract("syncActionGroupLayouts");
  // 外观改为直接套用原生按钮类名；布局阶段不再读计算样式、也不写颜色变量。
  assert.doesNotMatch(layout, /getComputedStyle|--codex-session-action-(?:color|hover-color|hover-background)/);
  assert.match(layout, /force \|\| group\.dataset\.codexActionLayoutStable !== "true"/);
  assert.match(layout, /layout\.group\.getBoundingClientRect\(\)\.right/);
  assert.match(layout, /layout\.group\.getBoundingClientRect\(\)\.left/);
  assert.match(layout, /group\.dataset\.codexActionLayoutStable = "true"/);
  assert.doesNotMatch(layout, /setTimeout|setInterval|requestAnimationFrame/);
});

it("forces one batched layout from the existing resize frame", async () => {
  const startup = await readFile(new URL("../../../assets/inject/renderer-inject/99-startup.js", import.meta.url), "utf8");
  assert.match(startup, /requestAnimationFrame\(/);
  assert.match(startup, /syncActionGroupsLayout\(true\)/);
  assert.doesNotMatch(startup, /sessionRows\(\)\.forEach|delete group\.dataset\.codexActionLayoutStable/);
});

it("batches session row layout in refreshExtensionSessionRows without invalidating unchanged rows (#3686)", () => {
  type FakeNode = {
    tagName: string;
    className: string;
    dataset: Record<string, string>;
    attrs: Record<string, string>;
    children: FakeNode[];
    parentElement: FakeNode | null;
    hidden: boolean;
    textContent: string;
    offsetWidth: number;
    isConnected: boolean;
    style: {
      values: Record<string, string>;
      setProperty(name: string, value: string): void;
      getPropertyValue(name: string): string;
    };
    setAttribute(name: string, value: string): void;
    getAttribute(name: string): string | null;
    hasAttribute(name: string): boolean;
    removeAttribute(name: string): void;
    appendChild(child: FakeNode): FakeNode;
    remove(): void;
    closest(selector: string): FakeNode | null;
    querySelector(selector: string): FakeNode | null;
    querySelectorAll(selector: string): FakeNode[];
    addEventListener(): void;
    getBoundingClientRect(): { left: number; right: number; width: number; height: number };
    [key: string]: unknown;
  };

  let dirty = false;
  let flushes = 0;
  let reads = 0;
  const resetMetrics = () => { dirty = false; flushes = 0; reads = 0; };
  const markDirty = () => { dirty = true; };
  const recordRead = () => {
    reads += 1;
    if (dirty) {
      flushes += 1;
      dirty = false;
    }
  };

  const matchesSimple = (node: FakeNode, selector: string): boolean => {
    return selector.split(",").map((s) => s.trim()).some((part) => {
      if (part.startsWith(".")) return node.className.split(/\s+/).includes(part.slice(1));
      if (part === "button") return node.tagName === "BUTTON";
      if (part === "[data-codex-plus-ext]") return "data-codex-plus-ext" in node.attrs;
      if (part === "[data-codex-plus-extension-item]") return "data-codex-plus-extension-item" in node.attrs;
      return false;
    });
  };

  const makeNode = (tagName: string, className = "", rect = { left: 0, right: 280, width: 280, height: 28 }): FakeNode => {
    const values: Record<string, string> = {};
    const node: FakeNode = {
      tagName: tagName.toUpperCase(),
      className,
      dataset: {},
      attrs: {},
      children: [],
      parentElement: null,
      hidden: false,
      textContent: "",
      offsetWidth: rect.width,
      isConnected: true,
      style: {
        values,
        setProperty(name: string, value: string) {
          const next = String(value);
          if (values[name] !== next) markDirty();
          values[name] = next;
        },
        getPropertyValue(name: string) { return values[name] || ""; },
      },
      setAttribute(name: string, value: string) { this.attrs[name] = String(value); },
      getAttribute(name: string) { return name in this.attrs ? this.attrs[name] : null; },
      hasAttribute(name: string) { return name in this.attrs; },
      removeAttribute(name: string) { delete this.attrs[name]; },
      appendChild(child: FakeNode) {
        child.parentElement = this;
        child.isConnected = true;
        this.children.push(child);
        markDirty();
        return child;
      },
      remove() {
        if (this.parentElement) {
          const idx = this.parentElement.children.indexOf(this);
          if (idx >= 0) this.parentElement.children.splice(idx, 1);
          this.parentElement = null;
        }
        this.isConnected = false;
        markDirty();
      },
      closest(selector: string) {
        let cur: FakeNode | null = this;
        while (cur) {
          if (matchesSimple(cur, selector)) return cur;
          cur = cur.parentElement;
        }
        return null;
      },
      querySelector(selector: string) {
        return this.querySelectorAll(selector)[0] || null;
      },
      querySelectorAll(selector: string) {
        const out: FakeNode[] = [];
        const walk = (cur: FakeNode) => {
          for (const child of cur.children) {
            if (matchesSimple(child, selector)) out.push(child);
            walk(child);
          }
        };
        walk(this);
        return out;
      },
      addEventListener() {},
      getBoundingClientRect() {
        recordRead();
        return rect;
      },
    };
    return node;
  };

  const body = makeNode("body");
  const rows: FakeNode[] = Array.from({ length: 60 }, (_, index) => {
    const row = makeNode("div", "row", { left: 0, right: 300, width: 300, height: 30 });
    row.setAttribute("data-app-action-sidebar-thread-id", `thread-${index}`);
    const title = makeNode("span", "title", { left: 40, right: 200, width: 160, height: 20 });
    title.textContent = `Session ${index}`;
    row.appendChild(title);
    body.appendChild(row);
    return row;
  });

  const documentMock = {
    body,
    createElement(tag: string) {
      const rect = tag === "div" ? { left: 220, right: 272, width: 52, height: 20 } : { left: 0, right: 20, width: 20, height: 20 };
      return makeNode(tag, "", rect);
    },
    querySelectorAll(selector: string) {
      return body.querySelectorAll(selector);
    },
  };

  const rowActions = new Map<string, Record<string, unknown>>();
  const batchSizes: number[] = [];

  const scope: Record<string, unknown> = {
    window: { requestAnimationFrame: (cb: () => void) => cb() },
    document: documentMock,
    HTMLElement: Object,
    actionGroupClass: "codex-session-actions",
    actionButtonClass: "codex-session-action",
    moreButtonClass: "codex-session-more",
    moreMenuClass: "codex-session-more-menu",
    codexActionGroupVersion: "v-test",
    selectors: { threadTitle: ".title" },
    codexPlusBackendSettings: { enhancementsEnabled: true },
    codexPlusRegistry: { rowActions },
    codexPlusExtensionItems: (map: Map<string, Record<string, unknown>>) => [...map.values()],
    sessionRows: () => rows,
    archivedPageRows: () => [],
    attachArchivedPageDeleteButton: () => {},
    sessionRefFromRow: (row: FakeNode) => ({ session_id: row.getAttribute("data-app-action-sidebar-thread-id") || "", title: "t" }),
    isClientNewThreadId: () => false,
    sessionInlineActionsMissing: () => false,
    configureSvgActionButton: () => {},
    ellipsisIconSvg: () => "<svg></svg>",
    applyNativeSessionActionStyle: () => {},
    syncNativeSessionActionStyle: () => {},
    installNativeSessionActionStyleSync: () => {},
    appendCodexPlusExtensionRowActions: () => {},
    installMoreButtonEvents: () => {},
    installSessionMoreMenuAutoClose: () => {},
    installActionButtonEvents: () => {},
    runCodexPlusExtensionCallback: (_k: string, _p: string, fn: () => void) => fn(),
    stopActionButtonEvent: () => {},
    releaseDeleteFocus: () => {},
    hideActionButtonTooltip: () => {},
    toggleSessionMoreMenu: () => {},
    positionSessionMoreMenu: () => {},
    updateSessionMoreMenuDirection: () => {},
    setTimeout: () => assert.fail("do not clone every installed action on a separate timer (#3858)"),
  };

  const fnCode = [
    extract("actionGroupFromRow"),
    extract("nativeActionButtonsFromRow"),
    extract("syncActionGroupLayout"),
    extract("syncActionGroupLayouts"),
    extract("removeActionGroups"),
    extract("closeSessionMoreMenu"),
    extract("disposeSessionMoreMenu"),
    extract("sessionRowActionItems"),
    extract("isSafeCodexPlusSvgMarkup"),
    extract("sessionRowActionIconMarkup"),
    extract("attachButton"),
    extract("tryAttachButton"),
    extract("refreshExtensionSessionRows"),
    `const __origSyncLayouts = syncActionGroupLayouts;`,
    `syncActionGroupLayouts = function(entries, force = false) {`,
    `  if (Array.isArray(entries) && entries.length) batchSizes.push(entries.length);`,
    `  return __origSyncLayouts(entries, force);`,
    `};`,
    `return { refreshExtensionSessionRows };`,
  ].join("\n");

  const api = new Function("scope", "batchSizes", `with (scope) { ${fnCode} }`)(scope, batchSizes) as {
    refreshExtensionSessionRows(): void;
  };

  // 1. 注册「会话删除」：60 行应批量布局 1 次，读写交替次数 <= 2
  rowActions.set("builtin:session-delete:rowAction:session-delete", {
    id: "builtin:session-delete:rowAction:session-delete",
    scriptKey: "builtin:session-delete",
    placement: "inline",
    label: "删除",
    icon: "<svg></svg>",
    order: 10,
  });
  batchSizes.length = 0;
  resetMetrics();
  api.refreshExtensionSessionRows();
  assert.deepEqual(batchSizes, [60], "注册行内操作后 60 行合并为 1 个布局批次");
  assert.ok(flushes <= 2, `注册行内操作应仅触发少量批量布局刷新，实际 ${flushes}`);
  assert.ok(rows.every((row) => row.querySelector(".codex-session-actions")?.dataset.codexActionLayoutStable === "true"));

  // 2. 再注册「Markdown 导出」：60 行重建为 1 个布局批次
  rowActions.set("builtin:markdown-export:rowAction:markdown-export", {
    id: "builtin:markdown-export:rowAction:markdown-export",
    scriptKey: "builtin:markdown-export",
    label: "导出",
    icon: "⇩",
    order: 10,
  });
  batchSizes.length = 0;
  resetMetrics();
  api.refreshExtensionSessionRows();
  assert.deepEqual(batchSizes, [60], "注册菜单操作后 60 行合并为 1 个布局批次");
  assert.ok(flushes <= 2, `注册菜单操作应仅触发少量批量布局刷新，实际 ${flushes}`);

  // 3. 行操作指纹未变化时（如其它拓展注册插槽或补刷定时器）：不重算布局，也不清掉稳定标记
  batchSizes.length = 0;
  resetMetrics();
  api.refreshExtensionSessionRows();
  assert.deepEqual(batchSizes, [], "行操作未变化时不应触发布局测量");
  assert.equal(reads, 0, "行操作未变化时不应读取任何几何尺寸");
  assert.ok(rows.every((row) => row.querySelector(".codex-session-actions")?.dataset.codexActionLayoutStable === "true"),
    "行操作未变化时应保留既有按钮组的布局稳定标记");

  // 4. 撤销「会话删除」并保留「Markdown 导出」：60 行重建为 1 个布局批次
  rowActions.delete("builtin:session-delete:rowAction:session-delete");
  batchSizes.length = 0;
  resetMetrics();
  api.refreshExtensionSessionRows();
  assert.deepEqual(batchSizes, [60], "撤销一项行操作后 60 行合并为 1 个布局批次");
  assert.ok(flushes <= 2, `撤销一项行操作应仅触发少量批量布局刷新，实际 ${flushes}`);

  // 5. 撤销全部行操作：移除按钮组，0 次布局测量
  rowActions.delete("builtin:markdown-export:rowAction:markdown-export");
  batchSizes.length = 0;
  resetMetrics();
  api.refreshExtensionSessionRows();
  assert.deepEqual(batchSizes, [], "全部行操作撤销后不应再触发布局测量");
  assert.equal(reads, 0, "全部行操作撤销后不应读取几何尺寸");
  assert.ok(rows.every((row) => row.querySelector(".codex-session-actions") === null));
});

it("avoids locking 24px title clamp on unlaid-out rows and re-measures when native buttons appear on hover", () => {
  type Rect = { left: number; right: number; width: number; height: number };
  type MockEl = {
    tagName: string;
    className: string;
    dataset: Record<string, string>;
    attrs: Record<string, string>;
    children: MockEl[];
    parentElement: MockEl | null;
    textContent: string;
    offsetWidth: number;
    isConnected: boolean;
    rect: Rect;
    listeners: Record<string, Array<() => void>>;
    style: {
      values: Record<string, string>;
      setProperty(name: string, value: string): void;
      removeProperty(name: string): void;
      getPropertyValue(name: string): string;
    };
    setAttribute(name: string, value: string): void;
    getAttribute(name: string): string | null;
    closest(selector: string): MockEl | null;
    querySelector(selector: string): MockEl | null;
    querySelectorAll(selector: string): MockEl[];
    addEventListener(name: string, handler: () => void): void;
    getBoundingClientRect(): Rect;
  };

  const matches = (node: MockEl, selector: string): boolean => selector.split(",").map((s) => s.trim()).some((part) => {
    if (part.startsWith(".")) return node.className.split(/\s+/).includes(part.slice(1));
    if (part === "button") return node.tagName === "BUTTON";
    if (part === "a") return node.tagName === "A";
    if (part === '[role="button"]') return node.attrs.role === "button";
    return false;
  });

  const makeEl = (tagName: string, className: string, rect: Rect): MockEl => {
    const values: Record<string, string> = {};
    return {
      tagName: tagName.toUpperCase(),
      className,
      dataset: {},
      attrs: {},
      children: [],
      parentElement: null,
      textContent: "",
      offsetWidth: rect.width,
      isConnected: true,
      rect,
      listeners: {},
      style: {
        values,
        setProperty(name: string, value: string) { values[name] = String(value); },
        removeProperty(name: string) { delete values[name]; },
        getPropertyValue(name: string) { return values[name] || ""; },
      },
      setAttribute(name: string, value: string) { this.attrs[name] = String(value); },
      getAttribute(name: string) { return name in this.attrs ? this.attrs[name] : null; },
      closest(selector: string) {
        let cur: MockEl | null = this;
        while (cur) {
          if (matches(cur, selector)) return cur;
          cur = cur.parentElement;
        }
        return null;
      },
      querySelector(selector: string) { return this.querySelectorAll(selector)[0] || null; },
      querySelectorAll(selector: string) {
        const out: MockEl[] = [];
        const walk = (cur: MockEl) => {
          for (const child of cur.children) {
            if (matches(child, selector)) out.push(child);
            walk(child);
          }
        };
        walk(this);
        return out;
      },
      addEventListener(name: string, handler: () => void) {
        (this.listeners[name] ||= []).push(handler);
      },
      getBoundingClientRect() { return this.rect; },
    };
  };

  const append = (parent: MockEl, child: MockEl) => {
    child.parentElement = parent;
    parent.children.push(child);
    return child;
  };

  const rafQueue: Array<() => void> = [];
  const scope: Record<string, unknown> = {
    window: { requestAnimationFrame: (cb: () => void) => rafQueue.push(cb) },
    actionGroupClass: "codex-session-actions",
    selectors: { threadTitle: ".title" },
    syncNativeSessionActionStyle: () => {},
    syncActionGroupsLayout: () => {},
  };

  const fnCode = [
    extract("actionGroupFromRow"),
    extract("nativeActionButtonsFromRow"),
    extract("nativeActionSpanFromRow"),
    extract("syncActionGroupLayout"),
    extract("syncActionGroupLayouts"),
    extract("ensureSidebarActionResizeObserver"),
    extract("syncSessionRowLayoutOnInteraction"),
    extract("installNativeSessionActionStyleSync"),
    "return { nativeActionButtonsFromRow, syncActionGroupLayouts, installNativeSessionActionStyleSync };",
  ].join("\n");

  const api = new Function("scope", `with (scope) { ${fnCode} }`)(scope) as {
    nativeActionButtonsFromRow(row: MockEl): MockEl[];
    syncActionGroupLayouts(entries: Array<{ row: MockEl; group: MockEl }>, force?: boolean): void;
    installNativeSessionActionStyleSync(row: MockEl): void;
  };

  // 1. 隐藏/未布局行（0 宽）：绝不写入 24px / 136px，也绝不标稳定，且清掉残留错误变量
  const row = makeEl("div", "row", { left: 0, right: 0, width: 0, height: 0 });
  row.style.setProperty("--codex-session-title-mask", "136px");
  row.style.setProperty("--codex-session-title-max-width", "24px");
  const titleLink = append(row, makeEl("a", "title", { left: 0, right: 0, width: 0, height: 0 }));
  titleLink.textContent = "排查置顶按钮和 archive 布局异常";
  const group = append(row, makeEl("div", "codex-session-actions", { left: 0, right: 0, width: 0, height: 0 }));
  group.getBoundingClientRect = () => {
    if (row.rect.width === 0) return { left: 0, right: 0, width: 0, height: 0 };
    const rightPx = Number.parseFloat(group.style.getPropertyValue("--codex-session-actions-right") || "28");
    const width = 44;
    const right = row.rect.right - rightPx;
    return { left: right - width, right, width, height: 22 };
  };

  api.syncActionGroupLayouts([{ row, group }]);
  assert.equal(group.dataset.codexActionLayoutStable, undefined, "0 宽行不应标记稳定");
  assert.equal(row.style.getPropertyValue("--codex-session-title-max-width"), "", "0 宽行应清除残留 24px 宽度限制");
  assert.equal(row.style.getPropertyValue("--codex-session-title-mask"), "", "0 宽行应清除残留 136px 遮罩");

  // 2. 行恢复可见后自愈：标题含「置顶 / archive」字样也不得被误判为右侧原生按钮
  row.rect = { left: 0, right: 260, width: 260, height: 32 };
  row.offsetWidth = 260;
  titleLink.rect = { left: 28, right: 200, width: 172, height: 20 };
  assert.deepEqual(api.nativeActionButtonsFromRow(row), [], "左半区宽标题链接即使含置顶/archive字样也不应被识别为原生操作按钮");

  api.syncActionGroupLayouts([{ row, group }]);
  assert.equal(group.dataset.codexActionLayoutStable, "true");
  assert.equal(group.style.getPropertyValue("--codex-session-actions-right"), "28px");
  assert.equal(group.dataset.codexActionLayoutNativeSpan, "0");
  assert.equal(row.style.getPropertyValue("--codex-session-title-max-width"), "152px");

  // 3. 悬停时右侧原生置顶/归档按钮动态出现（占右侧 42px）：pointerenter 下一帧应自动重测消除重叠
  api.installNativeSessionActionStyleSync(row);
  const pinBtn = append(row, makeEl("button", "native-pin", { left: 218, right: 238, width: 20, height: 20 }));
  pinBtn.setAttribute("aria-label", "Pin");
  const archiveBtn = append(row, makeEl("button", "native-archive", { left: 240, right: 260, width: 20, height: 20 }));
  archiveBtn.setAttribute("aria-label", "Archive");

  row.listeners.pointerenter?.forEach((fn) => fn());
  while (rafQueue.length) rafQueue.shift()?.();

  assert.equal(group.dataset.codexActionLayoutNativeSpan, "42");
  assert.equal(group.style.getPropertyValue("--codex-session-actions-right"), "44px", "原生按钮出现后操作组应避让到其左侧 2px，不发生重叠");
  assert.equal(row.style.getPropertyValue("--codex-session-title-max-width"), "136px");
});
