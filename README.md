# e9l-herdr-screenshots

A [Herdr](https://herdr.dev) mod that puts your newest screenshots one key away.
Press `ctrl-shift-s`, pick a screenshot, and it lands in the focused terminal,
ready for Claude Code or any other agent. Windows, macOS and Linux.

![Screenshots popup](preview.png)

## Why

Your OS saves screenshots to a folder. Getting one into an agent session means
opening a file manager, finding the file and dragging it over. This mod shows
the latest ones as thumbnails inside Herdr and inserts them with a key.

## Features

- Popup with the 12 newest screenshots as thumbnails, newest first
- `Enter` inserts the newest, `1` to `9` pick directly, arrows move, `Esc` closes
- Inserts like a file drop: the quoted path, **without pressing Enter**
- Works with remote terminals too: Herdr copies the file to that machine
- Drag a tile onto any terminal as an alternative
- Updates live when you take a new screenshot
- **Change folder…** picks any folder and remembers it
- Follows your Herdr theme

## Platforms

| Platform | Status | Default folder | Uses |
|---|---|---|---|
| Windows | tested | `~\Pictures\Screenshots` | `cmd`, `powershell` |
| macOS | **untested** | the folder set in the Screenshot app, else `~/Desktop` | `cp`, `defaults`, `osascript` |
| Linux | **untested** | `~/Pictures/Screenshots` (GNOME), else `~/Pictures` (KDE) | `cp`, `sh`, `wl-copy` (Wayland) or `xclip` (X11) |

On Linux, install `wl-clipboard` or `xclip` for click and Enter to work;
dragging a tile works without them. Reports from macOS and Linux users are
welcome as issues.

## Install

Ask your agent inside Herdr:

> Add this mod: herdr.dev/mods/ecosquirrel-dev/e9l-herdr-screenshots

Or by hand:

1. Copy `mods/screenshots/` to `~/.config/herdr-app/mods/screenshots/`.
2. Merge `keys.json` into `~/.config/herdr-app/keys.json` (adds `ctrl-shift-s`
   to the `global` section).
3. Run `herdr-app check ~/.config/herdr-app/mods/screenshots`.

## Usage

1. Take a screenshot (`Win+Shift+S`, `Cmd+Shift+4`, `PrtScn`, ...).
2. Focus the terminal you want it in and press `ctrl-shift-s`
   (or "Insert screenshot" in the command palette).
3. Press `Enter`, a number, or click a tile.

If the popup shows the wrong folder, click **Change folder…** at the bottom.

## Good to know

- **Inserting replaces your clipboard** with the screenshot file. Herdr has no
  way to type text without Enter, so the mod pastes the file like a drop.
- Herdr mods can only read inside your home folder. A screenshot folder on
  another drive shows an "outside every granted read root" error.
- Screenshots are sorted by file name. The default names of Windows, macOS and
  GNOME contain date and time, so this is time order; custom naming schemes
  may sort differently.
- Thumbnails are copies in `~/.config/herdr-app/data/screenshots-thumbs/`; the
  mod keeps at most 12 and deletes older ones.
- The mod runs the programs listed under Platforms. It reads only the
  screenshot folder and makes no network requests.

## How it is built

See [RECIPE.md](RECIPE.md): the brief another agent can rebuild this mod from.

## License

[MIT](LICENSE)
