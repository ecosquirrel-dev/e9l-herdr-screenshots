<div align="center">

# e9l-herdr-screenshots

**Your newest screenshots, one key away from your coding agent.**

A [Herdr](https://herdr.dev) mod: press `ctrl-shift-s`, pick a screenshot,
and it lands in the focused terminal, ready for Claude Code, Codex or any
other agent.

![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Herdr mod](https://img.shields.io/badge/herdr-mod-7c3aed)
![Windows](https://img.shields.io/badge/Windows-tested-2ea043)
![macOS](https://img.shields.io/badge/macOS-untested-d29922)
![Linux](https://img.shields.io/badge/Linux-untested-d29922)

<img src="preview.png" alt="The Screenshots popup: nine thumbnails in a three by three grid, the newest selected, the folder path and a Change folder button below" width="100%">

</div>

---

## Contents

- [Why](#why)
- [Features](#features)
- [Quick start](#quick-start)
- [Keyboard and mouse](#keyboard-and-mouse)
- [How it works](#how-it-works)
- [Platforms](#platforms)
- [Configuration](#configuration)
- [Troubleshooting](#troubleshooting)
- [Privacy and safety](#privacy-and-safety)
- [Uninstall](#uninstall)
- [Contributing](#contributing)
- [License](#license)

## Why

You take a screenshot of a bug, a design or an error message and want your
agent to look at it. The usual way: open the file manager, find the screenshot
folder, find the right file, drag it into the terminal. With several agents in
Herdr spaces and tabs, that detour happens many times a day.

This mod keeps the detour inside Herdr. The screenshot you just took is
selected when the popup opens, so the common case is two keys:
`ctrl-shift-s`, `Enter`.

## Features

| | |
|---|---|
| **Instant** | The 9 newest screenshots as thumbnails, newest selected |
| **Keyboard first** | `Enter` for the newest, `1` to `9` for any tile, arrows to move |
| **Safe insert** | Pastes like a file drop: the quoted path, **without pressing Enter**, so your prompt is not sent early |
| **Remote ready** | In a terminal on another machine, Herdr copies the file there first |
| **Drag and drop** | Drag any tile onto any terminal as an alternative |
| **Live** | A screenshot taken while the popup is open appears at once |
| **Any folder** | `Change folder…` picks another folder and remembers it |
| **Theme aware** | Uses your Herdr theme colors, light and dark |

## Quick start

### Install with your agent

Inside Herdr, ask your agent:

```text
Add this mod: herdr.dev/mods/ecosquirrel-dev/e9l-herdr-screenshots
```

### Install by hand

1. Copy `mods/screenshots/` to `~/.config/herdr-app/mods/screenshots/`.
2. Merge `keys.json` into `~/.config/herdr-app/keys.json`. It adds one line to
   the `global` section:

   ```json
   "ctrl-shift-s": "mod.open:screenshots"
   ```

3. Check the mod:

   ```sh
   herdr-app check ~/.config/herdr-app/mods/screenshots
   ```

### Use it

1. Take a screenshot (`Win+Shift+S`, `Cmd+Shift+4`, `PrtScn`, ...).
2. Focus the terminal that should get it and press `ctrl-shift-s`, or run
   **Insert screenshot** from the command palette.
3. Press `Enter`, type a number, or click a tile.
4. Type your question around the inserted path and send it yourself.

## Keyboard and mouse

| Input | Action |
|---|---|
| `ctrl-shift-s` | Open the popup |
| `Enter` | Insert the selected screenshot (the newest when the popup opens) |
| `1` to `9` | Insert that tile directly |
| `←` `→` | Move the selection, wrapping around |
| `↑` `↓` | Move the selection by one row |
| Click a tile | Insert it |
| Drag a tile | Drop it onto any terminal, local or remote |
| `Change folder…` | Pick another screenshot folder |
| `Esc` | Close |

## How it works

```mermaid
flowchart LR
    A[ctrl-shift-s] --> B[Popup lists the screenshot folder]
    B --> C[Newest 9 copied as thumbnails<br/>into the Herdr data folder]
    B --> D{You pick a tile}
    D -->|Enter, 1-9, click| E[File placed on the clipboard<br/>as a file]
    E --> F[Herdr terminal.paste<br/>into the original terminal]
    F --> G[Local: quoted path<br/>Remote: copy plus path]
    D -->|drag| G
```

**Why the clipboard?** Herdr can send text to a terminal only together with
an `Enter` keypress, which would submit your agent prompt before you typed
your question. A file on the clipboard, pasted with Herdr's own
`terminal.paste`, behaves exactly like dragging the file in: the path appears,
nothing is sent, and terminals on other machines get a copy of the file.

**Why thumbnail copies?** Herdr mods can only show images from the Herdr home
folder. The mod copies the 9 newest screenshots to
`~/.config/herdr-app/data/screenshots-thumbs/` and deletes older copies.

## Platforms

| Platform | Status | Default folder | Programs used |
|---|---|---|---|
| Windows | tested | `~\Pictures\Screenshots` | `cmd`, `powershell` |
| macOS | **untested** | folder set in the Screenshot app, else `~/Desktop` | `cp`, `defaults`, `osascript` |
| Linux | **untested** | `~/Pictures/Screenshots` (GNOME), else `~/Pictures` (KDE) | `cp`, `sh`, `wl-copy` or `xclip` |

On Linux, install **`wl-clipboard`** (Wayland) or **`xclip`** (X11) so that
click and `Enter` work. Dragging a tile works without them.

macOS and Linux follow the same design as Windows but have not been run yet.
If you try them, please [open an issue](../../issues) with what happened.

## Configuration

| What | How |
|---|---|
| Screenshot folder | `Change folder…` in the popup; remembered per machine |
| Shortcut | Change `ctrl-shift-s` in `~/.config/herdr-app/keys.json` |
| Number of tiles | `LIMIT` in `mods/screenshots/main.js` (9 matches the number keys) |
| Popup size | `overlay` in `mods/screenshots/mod.json` |

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| "No screenshots yet" | The folder is empty or not the one your OS uses. Click `Change folder…`. |
| "… is outside every granted read root" | Herdr mods may only read inside your home folder. Move the screenshot folder there, for example out of a second drive. |
| Wrong order | Files are sorted by name. Default screenshot names start with date and time; custom naming schemes may sort differently. |
| "Insert failed" on Linux | Neither `wl-copy` nor `xclip` is installed. Install one, or drag the tile. |
| "No terminal focused" | Click into a terminal first, then press `ctrl-shift-s`. |
| Path appears but the agent ignores the image | Claude Code attaches image paths from a drop. Other agents may need the path in their own syntax, e.g. `@path`. |

## Privacy and safety

- The mod reads only the chosen screenshot folder and writes only its
  thumbnail copies.
- It makes **no network requests**.
- It runs the local programs listed under [Platforms](#platforms) and nothing
  else.
- **Inserting replaces your clipboard** with the screenshot file.

## Uninstall

1. Delete `~/.config/herdr-app/mods/screenshots/`.
2. Delete `~/.config/herdr-app/data/screenshots-thumbs/`.
3. Remove the `ctrl-shift-s` line from `~/.config/herdr-app/keys.json`.

## Contributing

Issues and pull requests are welcome, especially reports from macOS and Linux.
[RECIPE.md](RECIPE.md) describes every detail of the mod so that another agent
can rebuild it from scratch; keep it in sync with the code.

## License

[MIT](LICENSE)
