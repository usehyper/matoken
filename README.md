# matoken

**Convert any CSS design system into Figma design tokens.**

`matoken` reads your CSS custom properties — including multiple themes via
`[data-theme="…"]` — and emits a [Tokens Studio](https://tokens.studio) JSON you can
import straight into Figma. Zero dependencies.

```bash
npx matoken src/index.css -o tokens.json
```

## What it does

- `:root { … }` declarations → the **`core`** token set (palette, type, radius, spacing…).
- `[data-theme="x"] { … }` (incl. combined `:root, [data-theme="x"]`) → a **`theme/x`** set.
- `var(--name)` values are resolved into Tokens Studio **references** (`{name}`).
- Values are classified into Tokens Studio types: `color`, `borderRadius`,
  `fontFamilies`, `fontWeights`, `spacing`/`sizing`, and multi-layer `boxShadow`
  (parsed into structured `{x,y,blur,spread,color}` layers).
- Emits `$themes` + `$metadata.tokenSetOrder` so the plugin can switch themes.

## Install

```bash
npm i -g matoken      # or just use npx
```

## Usage

```bash
matoken <input.css> [more.css ...] [-o tokens.json]

  -o, --out <file>   output file (default: tokens.json)
  -v, --version
  -h, --help
```

Multiple inputs are concatenated, so you can point it at several stylesheets.

### As a library

```js
import { convert } from 'matoken'
const { tokens, stats } = convert(cssString)
```

## Import into Figma

1. Install the **Tokens Studio for Figma** plugin.
2. Open it → **Tokens** → import the generated JSON (paste or load the file).
3. Your `core` set is the source; each `theme/*` set is a switchable theme under
   **Themes**. Apply, then create Variables/Styles from the tokens.

Re-run `matoken` whenever your CSS changes and re-import to stay in sync.

## Example

Input:

```css
:root { --c-blue: #00F0FF; --c-green: #00FF81; }
[data-theme="light"] { --bg: #ffffff; --accent: var(--c-blue); --radius: 14px; }
[data-theme="dark"]  { --bg: #06080b; --accent: var(--c-green); }
```

Output (excerpt):

```json
{
  "core": { "c-blue": { "value": "#00F0FF", "type": "color" } },
  "theme/light": {
    "bg": { "value": "#ffffff", "type": "color" },
    "accent": { "value": "{c-blue}", "type": "color" },
    "radius": { "value": "14", "type": "borderRadius" }
  },
  "$themes": [ { "id": "light", "name": "Light", "selectedTokenSets": { "core": "source", "theme/light": "enabled" } } ]
}
```

## License

MIT
