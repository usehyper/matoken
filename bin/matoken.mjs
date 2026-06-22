#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs'
import { convert } from '../src/convert.mjs'

const args = process.argv.slice(2)
const inputs = []
let out = 'tokens.json'

for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (a === '-o' || a === '--out') out = args[++i]
  else if (a === '-h' || a === '--help') { help(); process.exit(0) }
  else if (a === '-v' || a === '--version') { console.log('matoken 0.1.0'); process.exit(0) }
  else inputs.push(a)
}

if (!inputs.length) { help(); process.exit(1) }

try {
  const css = inputs.map((f) => readFileSync(f, 'utf8')).join('\n')
  const { tokens, stats } = convert(css)
  writeFileSync(out, JSON.stringify(tokens, null, 2))
  console.log(`✓ ${out} — ${stats.count} tokens · ${stats.sets.length} sets (${stats.sets.join(', ')})`)
} catch (e) {
  console.error('matoken: ' + e.message)
  process.exit(1)
}

function help() {
  console.log(`matoken — convert CSS custom properties into Figma design tokens

Turns your CSS variables (incl. [data-theme] sets) into a Tokens Studio JSON
you can import with the "Tokens Studio for Figma" plugin.

Usage
  matoken <input.css> [more.css ...] [-o tokens.json]

Options
  -o, --out <file>   output file (default: tokens.json)
  -v, --version
  -h, --help

Example
  npx matoken src/index.css -o tokens/design.tokens.json
`)
}
