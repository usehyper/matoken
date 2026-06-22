// matoken — convert CSS custom properties (incl. multi-theme) into Figma design
// tokens in Tokens Studio format. Pure parsing, zero deps.

const isColor = (v) => /^#|^rgba?\(|^hsla?\(|^transparent$|^currentColor$/i.test(v.trim())
const strip = (v) => v.replace(/px$/, '')
const title = (s) => s.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

// split on top-level commas (ignore commas inside parens) — for multi-layer shadows
function splitTop(str) {
  const out = []; let depth = 0, cur = ''
  for (const ch of str) {
    if (ch === '(') depth++; else if (ch === ')') depth--
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = '' } else cur += ch
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

function parseShadow(value) {
  const layers = splitTop(value).map((layer) => {
    const inset = /\binset\b/.test(layer)
    const colorM = layer.match(/(rgba?\([^)]*\)|hsla?\([^)]*\)|#[0-9a-fA-F]+|\{[^}]+\})/)
    const color = colorM ? colorM[1] : '#000000'
    const nums = layer.replace(color, '').replace('inset', '').trim().split(/\s+/).filter(Boolean)
    const [x = '0', y = '0', blur = '0', spread = '0'] = nums.map(strip)
    return { x, y, blur, spread, color, type: inset ? 'innerShadow' : 'dropShadow' }
  })
  return { value: layers.length === 1 ? layers[0] : layers, type: 'boxShadow' }
}

/**
 * Convert CSS text into a Tokens Studio token document.
 * - `:root { … }` declarations become the `core` set.
 * - `[data-theme="x"] { … }` (incl. combined `:root, [data-theme="x"]`) become `theme/x` sets.
 * - `var(--name)` values are resolved into `{name}` references.
 */
export function convert(css) {
  const blocks = [...css.matchAll(/(:root[^{]*|\[data-theme="[^"]+"\][^{]*)\{([^}]*)\}/g)]
  const coreVars = {}
  const themeSets = {}

  for (const [, selector, body] of blocks) {
    const vars = {}
    for (const m of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) vars[m[1]] = m[2].trim()
    if (!Object.keys(vars).length) continue
    const tm = selector.match(/data-theme="([^"]+)"/)
    if (tm) themeSets[tm[1]] = { ...(themeSets[tm[1]] || {}), ...vars }
    else Object.assign(coreVars, vars)
  }

  const known = new Set([...Object.keys(coreVars), ...Object.values(themeSets).flatMap((o) => Object.keys(o))])
  const resolveRefs = (v) => v.replace(/var\(--([\w-]+)(?:,[^)]*)?\)/g, (m, n) => (known.has(n) ? `{${n}}` : m))

  const toToken = (name, rawVal) => {
    const value = resolveRefs(rawVal)
    const n = name.toLowerCase()
    if (n.includes('shadow') && /\dpx|\d\s/.test(rawVal)) return parseShadow(value)
    if (isColor(rawVal) || (value.startsWith('{') && /color|bg|border|accent|ink|paper|text|fill|stroke/.test(n))) return { value, type: 'color' }
    if (n.includes('radius')) return { value: strip(value), type: 'borderRadius' }
    if (n.includes('weight')) return { value: strip(value), type: 'fontWeights' }
    if (n.includes('font') || n.includes('sans') || n.includes('mono') || n.includes('display') || (/,/.test(value) && /serif|system|apple|mono|sans/i.test(value))) return { value, type: 'fontFamilies' }
    if (/^-?\d+(\.\d+)?px$/.test(value)) return { value: strip(value), type: /space|gap|margin|pad/.test(n) ? 'spacing' : 'sizing' }
    if (/^-?\d+(\.\d+)?$/.test(value)) return { value, type: /weight/.test(n) ? 'fontWeights' : 'sizing' }
    return { value, type: 'other' }
  }

  const build = (vars) => {
    const o = {}
    for (const [name, raw] of Object.entries(vars)) {
      if (name === 'color-scheme') continue
      o[name] = toToken(name, raw)
    }
    return o
  }

  const out = { core: build(coreVars) }
  const order = ['core']
  const $themes = []
  for (const [id, vars] of Object.entries(themeSets)) {
    const set = `theme/${id}`
    out[set] = build(vars)
    order.push(set)
    $themes.push({ id, name: title(id), selectedTokenSets: { core: 'source', [set]: 'enabled' } })
  }
  out.$themes = $themes
  out.$metadata = { tokenSetOrder: order }

  return { tokens: out, stats: { count: countTokens(out), themes: $themes.length, sets: order } }
}

function countTokens(o) {
  let n = 0
  for (const [k, v] of Object.entries(o)) {
    if (k.startsWith('$')) continue
    if (v && v.type) n++
    else if (v && typeof v === 'object') n += countTokens(v)
  }
  return n
}
