// Screenshots picker: a popup with the newest screenshots from the screenshot
// folder. Enter, 1-9 or a click drops the file into the terminal that was
// focused when the popup opened, like dragging it there (Claude Code attaches
// the path as an image; remote terminals get a copy). Dragging a tile works
// too. Arrows move the selection, Esc closes. "Change folder" picks another
// folder and remembers it. Windows, macOS and Linux each get their own default
// folder, copy and clipboard commands.

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { home, appHome, focused, exec, run, notify, theme, props, closeOverlay, checking, watchFolder, pickFolder, window } from "herdr";
import * as fs from "fs/promises";

// Nine tiles, one per number key 1-9, in three rows of three.
const LIMIT = 9;
const COLS = 3;
// Exactly three tile rows (about 146px each) plus the two 8px gaps.
const BODY_HEIGHT = 458;
const IMAGE = /\.(png|jpe?g|gif|webp|bmp)$/i;
// image() only loads from the app home, so thumbnails are copied there.
// Outside mods/ so the copies never hot-reload the mod; names without spaces.
const CACHE_REL = "data/screenshots-thumbs";
const FOLDER_KEY = "folder";
const cacheName = (n) => n.replace(/[^\w.-]/g, "_");

// window() is null during `herdr-app check`; the home path tells then.
function platform() {
  const p = window()?.platform;
  if (p) return p;
  const h = home();
  if (h.includes("\\")) return "windows";
  return h.startsWith("/Users/") ? "macos" : "linux";
}

const OS = {
  windows: {
    sep: "\\",
    hint: "Win+Shift+S or PrtScn",
    defaults: async (h) => [[h, "Pictures", "Screenshots"]],
    // fs.readFile/writeFile drop binary content (0-byte copies), so the OS copies.
    copy: (src, dst) => exec("cmd", ["/c", "copy", "/y", src, dst]),
    clip: (file) => exec("powershell", ["-NoProfile", "-NonInteractive", "-Command", `Set-Clipboard -LiteralPath '${file.replace(/'/g, "''")}'`]),
  },
  macos: {
    sep: "/",
    hint: "Cmd+Shift+3 or Cmd+Shift+4",
    // The folder set in the Screenshot app, else the Desktop.
    defaults: async (h) => {
      const r = await exec("defaults", ["read", "com.apple.screencapture", "location"]).catch(() => null);
      const custom = r?.code === 0 ? r.stdout.trim().replace(/^~(?=\/|$)/, h) : "";
      return [...(custom ? [[custom]] : []), [h, "Desktop"]];
    },
    copy: (src, dst) => exec("cp", [src, dst]),
    clip: (file) => exec("osascript", ["-e", "on run argv", "-e", "set the clipboard to (POSIX file (item 1 of argv))", "-e", "end run", file]),
  },
  linux: {
    sep: "/",
    hint: "PrtScn",
    // GNOME saves to Pictures/Screenshots, KDE Spectacle to Pictures.
    defaults: async (h) => [[h, "Pictures", "Screenshots"], [h, "Pictures"]],
    copy: (src, dst) => exec("cp", [src, dst]),
    // Both tools stay in the background as clipboard owner; silencing their
    // output lets exec return.
    clip: (file) => exec("sh", ["-c", [
      'u="file://$1"',
      'if [ -n "$WAYLAND_DISPLAY" ] && command -v wl-copy >/dev/null; then printf %s "$u" | wl-copy --type text/uri-list >/dev/null 2>&1',
      'elif command -v xclip >/dev/null; then printf %s "$u" | xclip -selection clipboard -t text/uri-list >/dev/null 2>&1',
      'else echo "Install wl-clipboard (Wayland) or xclip (X11), or drag the tile instead." >&2; exit 127; fi',
    ].join("\n"), "sh", encodeURI(file)]),
  },
};

function stored() {
  try { return localStorage.getItem(FOLDER_KEY) || null; } catch { return null; }
}

function store(folder) {
  try { localStorage.setItem(FOLDER_KEY, folder); } catch { /* per-viewer convenience only */ }
}

export default class Screenshots extends View {
  init(_props, cx) {
    this.os = OS[platform()] ?? OS.linux;
    this.dir = null;
    this.target = focused()?.terminal ?? null;
    this.items = [];
    this.at = 0;
    this.error = null;
    this.handle = cx.focus_handle();
    this.handle.focus();
    cx.timer.after(300, () => this.handle.focus());
    if (checking()) return;
    cx.spawn(async (cx) => {
      this.dir = stored() ?? (await this.defaultFolder());
      await this.follow(cx);
    });
  }

  close() {
    this.watch?.cancel();
  }

  join(...parts) {
    return parts.join(this.os.sep);
  }

  // The folder for display, home shortened to "~".
  shortDir() {
    const h = home();
    if (!this.dir) return "";
    return this.dir.startsWith(h) ? `~${this.dir.slice(h.length)}` : this.dir;
  }

  async defaultFolder() {
    const candidates = (await this.os.defaults(home())).map((p) => this.join(...p));
    for (const c of candidates) if (await fs.exists(c)) return c;
    return candidates[0];
  }

  // Loads the folder, then reloads on every change until the folder changes.
  async follow(cx) {
    const dir = this.dir;
    await this.load();
    cx.notify();
    while (dir === this.dir) {
      this.watch = watchFolder(dir);
      const changed = await this.watch.catch(() => []);
      if (changed.length === 0 || dir !== this.dir) return;
      await this.load();
      cx.notify();
    }
  }

  async load() {
    try {
      const names = (await fs.readdir(this.dir)).filter((n) => IMAGE.test(n)).sort().reverse().slice(0, LIMIT);
      const cacheAbs = this.join(appHome(), ...CACHE_REL.split("/"));
      await fs.mkdir(cacheAbs, { recursive: true });
      const keep = new Set(names.map(cacheName));
      for (const c of await fs.readdir(cacheAbs)) if (!keep.has(c)) await fs.unlink(this.join(cacheAbs, c));
      for (const n of names) {
        const c = this.join(cacheAbs, cacheName(n));
        if (!(await fs.exists(c))) await this.os.copy(this.join(this.dir, n), c);
      }
      this.items = names.map((n) => ({ name: n, path: this.join(this.dir, n), thumb: `${CACHE_REL}/${cacheName(n)}` }));
      this.at = Math.min(this.at, Math.max(0, this.items.length - 1));
      this.error = null;
    } catch (e) {
      this.items = [];
      this.error = `${this.dir}: ${e?.message ?? e}`;
    }
  }

  chooseFolder(cx) {
    cx.spawn(async (cx) => {
      const folder = await pickFolder({ prompt: "Screenshot folder" }).catch(() => null);
      this.handle.focus();
      if (!folder || folder === this.dir) return;
      store(folder);
      this.watch?.cancel();
      this.dir = folder;
      this.at = 0;
      await this.follow(cx);
    });
  }

  // `hc send` always presses Enter and no command types text without it, so the
  // file goes onto the clipboard as a file and `terminal.paste` drops it like a
  // drag: a local terminal gets the quoted path, a remote one gets a copy.
  insert(item, cx) {
    if (!item) return;
    const target = this.target;
    if (!target) {
      closeOverlay(props().overlay);
      notify({ title: "No terminal focused", body: "Focus a terminal, then open the picker again.", level: "warning" });
      return;
    }
    cx.spawn(async () => {
      const r = await this.os.clip(item.path).catch((e) => ({ code: -1, stderr: String(e?.message ?? e), stdout: "" }));
      closeOverlay(props().overlay);
      if (r.code !== 0) {
        notify({ title: "Insert failed", body: (r.stderr || r.stdout).trim(), level: "error" });
        return;
      }
      run("pane.focus", { terminal: target });
      run("terminal.paste", {});
    });
  }

  key(e, cx) {
    const n = this.items.length;
    if (e.key === "enter") this.insert(this.items[this.at], cx);
    else if (e.key === "escape") closeOverlay(props().overlay);
    else if (e.key === "right" && n) this.at = (this.at + 1) % n;
    else if (e.key === "left" && n) this.at = (this.at - 1 + n) % n;
    else if (e.key === "down" && n) this.at = Math.min(n - 1, this.at + COLS);
    else if (e.key === "up" && n) this.at = Math.max(0, this.at - COLS);
    else if (/^[1-9]$/.test(e.key) && Number(e.key) <= n) this.insert(this.items[Number(e.key) - 1], cx);
    else return;
    cx.stop_propagation();
    cx.notify();
  }

  tile(t, item, i) {
    const sel = i === this.at;
    return v_flex()
      .id(`shot-${i}`)
      .w(200)
      .gap(4)
      .p(4)
      .rounded(6)
      .border_1()
      .border_color(sel ? t.accent : t.border)
      .bg(sel ? t.selected : t.surface)
      .cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .drag_paths([item.path])
      .on_click((_e, cx) => this.insert(item, cx))
      .child(div().w(190).h(107).rounded(4).overflow_hidden().child(image(item.thumb).w(190).h(107)))
      .child(
        h_flex().gap(6).text_size(11)
          .child(div().text_color(t.dim).child(i < 9 ? String(i + 1) : ""))
          .child(div().flex_1().truncate().text_color(sel ? t.foreground : t.muted).child(item.name.replace(IMAGE, ""))));
  }

  render(_cx) {
    const t = theme();
    const body = this.error
      ? div().text_color(t.blocked).child(this.error)
      : this.items.length === 0
        ? div().text_color(t.muted).child(this.dir ? `No screenshots yet. ${this.os.hint} saves them here.` : "Looking for screenshots…")
        : h_flex().flex_wrap().gap(8).children(this.items.map((item, i) => this.tile(t, item, i)));
    return v_flex()
      .id("screenshots")
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.key(e, cx))
      .size_full()
      .min_h(0)
      .p(14)
      .gap(10)
      .bg(t.popover)
      .text_size(13)
      .child(
        h_flex().items_center().gap(8)
          .child(div().flex_1().text_size(15).font_semibold().text_color(t.foreground).child("Screenshots"))
          .child(div().text_size(11).text_color(t.dim).child("Enter insert · 1-9 pick · click or drag · Esc")))
      // The popup sizes to its content, so a flex_1 body would collapse to zero.
      .child(div().id("shots-body").h(BODY_HEIGHT).overflow_y_scrollbar().child(body))
      .child(
        h_flex().items_center().gap(8).text_size(11)
          .child(div().flex_1().truncate().text_color(t.dim).child(this.shortDir()))
          .child(
            div().id("change-folder").px(8).py(2).rounded(4).border_1().border_color(t.border)
              .text_color(t.muted).cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground))
              .on_click((_e, cx) => this.chooseFolder(cx))
              .child("Change folder…")));
  }
}
