// Screenshots picker: a popup with the newest screenshots from the Windows
// screenshot folder. Enter, 1-9 or a click drops the file into the terminal
// that was focused when the popup opened, like dragging it there (Claude Code
// attaches the path as an image; remote terminals get a copy). Dragging a tile
// works too. Arrows move the selection, Esc closes.

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { home, appHome, focused, exec, run, notify, theme, props, closeOverlay, checking, watchFolder } from "herdr";
import * as fs from "fs/promises";

// Tiles shown: three rows of three fit the popup without scrolling much.
const LIMIT = 12;
const COLS = 3;
// Room for three tile rows (107px thumbnail plus label and padding each).
const BODY_HEIGHT = 450;
const IMAGE = /\.(png|jpe?g|gif|webp|bmp)$/i;
// image() only loads from the app home, so thumbnails are copied there.
// Outside mods/ so the copies never hot-reload the mod; names without spaces.
const CACHE_REL = "data/screenshots-thumbs";
const cacheName = (n) => n.replace(/[^\w.-]/g, "_");

const join = (...parts) => parts.join("\\");

export default class Screenshots extends View {
  init(_props, cx) {
    this.dir = join(home(), "Pictures", "Screenshots");
    this.target = focused()?.terminal ?? null;
    this.items = [];
    this.at = 0;
    this.error = null;
    this.handle = cx.focus_handle();
    this.handle.focus();
    cx.timer.after(300, () => this.handle.focus());
    if (checking()) return;
    cx.spawn(async (cx) => {
      await this.load();
      cx.notify();
      for (;;) {
        this.watch = watchFolder(this.dir);
        const changed = await this.watch;
        if (changed.length === 0) return;
        await this.load();
        cx.notify();
      }
    });
  }

  close() {
    this.watch?.cancel();
  }

  async load() {
    try {
      const names = (await fs.readdir(this.dir)).filter((n) => IMAGE.test(n)).sort().reverse().slice(0, LIMIT);
      const cacheAbs = join(appHome(), ...CACHE_REL.split("/"));
      await fs.mkdir(cacheAbs, { recursive: true });
      const keep = new Set(names.map(cacheName));
      for (const c of await fs.readdir(cacheAbs)) if (!keep.has(c)) await fs.unlink(join(cacheAbs, c));
      for (const n of names) {
        const c = join(cacheAbs, cacheName(n));
        // fs.readFile/writeFile drop binary content here (0-byte copies), so the OS copies.
        if (!(await fs.exists(c))) await exec("cmd", ["/c", "copy", "/y", join(this.dir, n), c]);
      }
      this.items = names.map((n) => ({ name: n, path: join(this.dir, n), thumb: `${CACHE_REL}/${cacheName(n)}` }));
      this.at = Math.min(this.at, Math.max(0, this.items.length - 1));
      this.error = null;
    } catch (e) {
      this.error = `${this.dir}: ${e?.message ?? e}`;
    }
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
      const literal = item.path.replace(/'/g, "''");
      const r = await exec("powershell", ["-NoProfile", "-NonInteractive", "-Command", `Set-Clipboard -LiteralPath '${literal}'`]);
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
        ? div().text_color(t.muted).child("No screenshots yet. Win+Shift+S or PrtScn saves them here.")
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
      .child(div().id("shots-body").h(BODY_HEIGHT).overflow_y_scrollbar().child(body));
  }
}
