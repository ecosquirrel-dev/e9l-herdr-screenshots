# e9l Screenshots

A popup that shows your newest screenshots as thumbnails and drops the one you
pick into the focused terminal, the way dragging the file there would. Built for
handing screenshots to Claude Code and other agents without leaving Herdr.

![Screenshots](preview.png)

## What you see

- A popup at the top of the window, 660 px wide, opened with `ctrl-shift-s` or
  the palette entry "Insert screenshot".
- Header row: "Screenshots" in 15 px semibold `foreground`, and on the right a
  11 px `dim` hint "Enter insert · 1-9 pick · click or drag · Esc".
- Below it, an area 458 px high with up to 9 tiles in three rows of three,
  newest first. Each tile is 200 px wide: a 190 × 107 px thumbnail with 4 px
  rounded corners, then an 11 px label with its number (1 to 9, `dim`) and the
  file name without extension (`muted`, `foreground` when selected).
- Tiles have a 1 px `border` border on `surface`; the selected tile has an
  `accent` border on `selected`, hovered tiles turn `hover`. The popup uses
  `popover` as background, so it follows the theme.
- With no screenshots: "No screenshots yet. <shortcut> saves them here." in
  `muted`, the shortcut per platform (`Win+Shift+S or PrtScn`,
  `Cmd+Shift+3 or Cmd+Shift+4`, `PrtScn`). When the folder cannot be read, the
  error in `blocked`.
- Footer row, 11 px: the active folder path in `dim` (home shortened to `~`), truncated, and on the
  right a "Change folder…" button (1 px `border` border, 4 px radius, `muted`
  text, `hover` background on hover).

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
- "Change folder…" opens the system folder picker; the chosen folder loads at
  once and is remembered for the next opening.
- A failed clipboard command shows an error toast with its output.
- Agent status plays no part.

## Built from

- One mod, `mods/screenshots/`, `place: "none"`, opened as a popup through its
  `mod.json` overlay (`kind: "popup"`, `at: "top"`, `offset: 40`, 660 × 520) and
  bound in `keys.json` as `"ctrl-shift-s": "mod.open:screenshots"`. `mod.json`
  also adds the palette entry.
- Platform: `window().platform`; during `herdr-app check` `window()` is null,
  so the shape of `home()` decides (a backslash is Windows, `/Users/` macOS).
  One table holds per platform the path separator, the empty-state shortcut,
  the default folders, the copy command and the clipboard command.
- Folder: the one stored in `localStorage` (`"folder"`), else the first
  existing default. Windows `~\Pictures\Screenshots`; macOS the output of
  `defaults read com.apple.screencapture location` (with `~` expanded), else
  `~/Desktop`; Linux `~/Pictures/Screenshots`, else `~/Pictures`.
  `pickFolder({prompt})` changes and stores it.
- Listing: `fs.readdir`, filtered to png, jpg, gif, webp and bmp, sorted by name
  descending (the default names on Windows, macOS and GNOME carry date and
  time, so name order is time order).
- Thumbnails: `image()` only loads from the Herdr home, so the newest 9 are
  copied to `data/screenshots-thumbs/` (non-word characters replaced by `_`)
  with `cmd /c copy /y` on Windows and `cp` elsewhere; older copies are deleted.
- Live refresh: `watchFolder` on the folder, restarted when the folder changes
  and cancelled in `close()`.
- Insert puts the file on the clipboard as a file, then runs
  `run("pane.focus", {terminal})` and `run("terminal.paste", {})`:
  - Windows: `powershell -Command "Set-Clipboard -LiteralPath '<file>'"`.
  - macOS: `osascript` with `set the clipboard to (POSIX file (item 1 of argv))`.
  - Linux: `sh -c` piping `file://<encoded path>` as `text/uri-list` into
    `wl-copy` when `WAYLAND_DISPLAY` is set, else `xclip -selection clipboard`,
    output silenced so `exec` returns while the tool keeps owning the clipboard.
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
  the tile area has a fixed `h(458)`, exactly three tile rows.
- Thumbnail copies must live outside `mods/`, or every copy hot-reloads the mod.
- Mods can only read inside the home folder; a screenshot folder on another
  drive fails with "outside every granted read root".
- Only Windows is tested. On macOS and Linux it is unproven that
  `terminal.paste` treats the `osascript` file reference or the `text/uri-list`
  clipboard as a dropped file.
- Linux needs `wl-clipboard` or `xclip` for click and Enter; drag works without.
- Single backslashes in a JS string literal are escapes (`"D:\vscode"` holds a
  vertical tab); build Windows paths with `join`.
- Whether the popup survives the system folder picker taking focus is untested.

## Done when

- `herdr-app check mods/screenshots` passes.
- `ctrl-shift-s` opens the popup with the newest screenshots as thumbnails,
  newest first and selected.
- Enter in a shell or Claude Code pane inserts the quoted path without
  submitting.
- Taking a screenshot with the popup open adds it at the top.
- Dragging a tile onto a terminal on another machine copies the file there.
- "Change folder…" switches the tiles to the picked folder, and reopening the
  popup shows that folder again.
- On macOS and Linux, the default folder appears in the footer and Enter
  inserts the path.
