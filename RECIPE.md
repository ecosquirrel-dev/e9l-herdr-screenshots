# Screenshots

A popup that shows your newest screenshots as thumbnails and drops the one you
pick into the focused terminal, the way dragging the file there would. Built for
handing screenshots to Claude Code and other agents without leaving Herdr.

![Screenshots](preview.png)

## What you see

- A popup at the top of the window, 660 px wide, opened with `ctrl-shift-s` or
  the palette entry "Insert screenshot".
- Header row: "Screenshots" in 15 px semibold `foreground`, and on the right a
  11 px `dim` hint "Enter insert · 1-9 pick · click or drag · Esc".
- Below it, a scrollable area 450 px high with up to 12 tiles in rows of three,
  newest first. Each tile is 200 px wide: a 190 × 107 px thumbnail with 4 px
  rounded corners, then an 11 px label with its number (1 to 9, `dim`) and the
  file name without extension (`muted`, `foreground` when selected).
- Tiles have a 1 px `border` border on `surface`; the selected tile has an
  `accent` border on `selected`, hovered tiles turn `hover`. The popup uses
  `popover` as background, so it follows the theme.
- With no screenshots: "No screenshots yet. Win+Shift+S or PrtScn saves them
  here." in `muted`. When the folder cannot be read, the error in `blocked`.

## How it behaves

- The newest screenshot is selected when the popup opens.
- Enter inserts the selected one, 1 to 9 insert that tile, a click inserts the
  clicked tile. Arrow keys move the selection (left/right wrap, up/down move by
  a row). Esc closes.
- Inserting closes the popup, focuses the terminal that was focused when the
  popup opened and pastes the file as a dropped file: a local terminal gets the
  quoted path without Enter, a terminal on another machine gets a copy of the
  file and its path there.
- Dragging a tile onto any terminal works too, including remote ones.
- A screenshot taken while the popup is open appears at once.
- With no terminal focused, a warning toast says so.
- Agent status plays no part.

## Built from

- One mod, `mods/screenshots/`, `place: "none"`, opened as a popup through its
  `mod.json` overlay (`kind: "popup"`, `at: "top"`, `offset: 40`, 660 × 520) and
  bound in `keys.json` as `"ctrl-shift-s": "mod.open:screenshots"`. `mod.json`
  also adds the palette entry.
- Folder: `home()` + `Pictures\Screenshots`, listed with `fs.readdir`, filtered
  to png, jpg, gif, webp and bmp, sorted by name descending (Windows names
  screenshots `Screenshot YYYY-MM-DD HHMMSS.png`, so name order is time order).
- Thumbnails: `image()` only loads from the Herdr home, so the newest 12 are
  copied to `data/screenshots-thumbs/` (spaces replaced by `_`) with
  `exec("cmd", ["/c", "copy", "/y", src, dst])`; older copies are deleted.
- Live refresh: `watchFolder` on the screenshot folder, cancelled in `close()`.
- Insert: `exec("powershell", [..., "Set-Clipboard -LiteralPath '<file>'"])`
  puts the file on the clipboard as a file, then `run("pane.focus", {terminal})`
  and `run("terminal.paste", {})`.
- Drag: `.drag_paths([path])` on each tile.
- Keyboard: `cx.focus_handle()`, `track_focus`, `on_key_down`.

## Watch out

- `hc send` always presses Enter, and no command or `hc` method types text
  without it. Sending the path would submit the agent's prompt at once; hence
  the clipboard and `terminal.paste` route. It replaces the clipboard content.
- `fs.readFile` plus `fs.writeFile` produced 0-byte copies of PNGs, so copying
  goes through `cmd`.
- `image()` with an absolute path outside the Herdr home shows nothing.
- The popup sizes to its content: a `flex_1` body collapses to zero height, so
  the tile area has a fixed `h(450)`.
- Thumbnail copies must live outside `mods/`, or every copy hot-reloads the mod.
- Mods can only read inside the home folder; a screenshot folder on another
  drive fails with "outside every granted read root".
- Windows only (`cmd`, `powershell`, the Windows screenshot folder). A OneDrive
  redirected Pictures folder needs the path in `init` changed.

## Done when

- `herdr-app check mods/screenshots` passes.
- `ctrl-shift-s` opens the popup with the newest screenshots as thumbnails,
  newest first and selected.
- Enter in a shell or Claude Code pane inserts the quoted path without
  submitting.
- Taking a screenshot with the popup open adds it at the top.
- Dragging a tile onto a terminal on another machine copies the file there.
