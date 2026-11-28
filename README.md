# herdr-screenshots

A [Herdr](https://herdr.dev) mod that puts your newest screenshots one key away.
Press `ctrl-shift-s`, pick a screenshot, and it lands in the focused terminal,
ready for Claude Code or any other agent.

![Screenshots popup](preview.png)

## Why

Windows saves screenshots to `Pictures\Screenshots`. Getting one into an agent
session means opening Explorer, finding the file and dragging it over. This mod
shows the latest ones as thumbnails inside Herdr and inserts them with a key.

## Features

- Popup with the 12 newest screenshots as thumbnails, newest first
- `Enter` inserts the newest, `1` to `9` pick directly, arrows move, `Esc` closes
- Inserts like a file drop: the quoted path, **without pressing Enter**
- Works with remote terminals too: Herdr copies the file to that machine
- Drag a tile onto any terminal as an alternative
- Updates live when you take a new screenshot
- Follows your Herdr theme

## Requirements

- Herdr app on **Windows** (uses `cmd` and `powershell`)
- Screenshots in `%USERPROFILE%\Pictures\Screenshots` (the Windows default)

## Install

Ask your agent inside Herdr:

> Add this mod: herdr.dev/mods/ecosquirrel-dev/herdr-screenshots

Or by hand:

1. Copy `mods/screenshots/` to `~/.config/herdr-app/mods/screenshots/`.
2. Merge `keys.json` into `~/.config/herdr-app/keys.json` (adds `ctrl-shift-s`
   to the `global` section).
3. Run `herdr-app check ~/.config/herdr-app/mods/screenshots`.

## Usage

1. Take a screenshot with `Win+Shift+S` or `PrtScn`.
2. Focus the terminal you want it in and press `ctrl-shift-s`
   (or "Insert screenshot" in the command palette).
3. Press `Enter`, a number, or click a tile.

## Good to know

- **Inserting replaces your clipboard** with the screenshot file. Herdr has no
  way to type text without Enter, so the mod pastes the file like a drop.
- Thumbnails are copies in `~/.config/herdr-app/data/screenshots-thumbs/`; the
  mod keeps at most 12 and deletes older ones.
- The mod runs `cmd` (copying thumbnails) and `powershell` (clipboard). It reads
  only the screenshot folder and makes no network requests.
- A Pictures folder redirected to OneDrive needs the path in `init()` changed.

## How it is built

See [RECIPE.md](RECIPE.md): the brief another agent can rebuild this mod from.

## License

[MIT](LICENSE)
