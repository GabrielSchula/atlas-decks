// Junta os arquivos de src/ em main.js (o Obsidian carrega só o main.js). Sem dependências: `node build.mjs`.
import { readFileSync, writeFileSync } from 'node:fs';
const order = ['engine.js', 'defaults.js', 'i18n.js', 'rules.js', 'ui.js', 'editor.js', 'plugin.js'];
const out = order.map((f) => readFileSync(new URL(`./src/${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n').trimEnd()).join('\n');
writeFileSync(new URL('./main.js', import.meta.url), out + '\n');
console.log(`main.js: ${order.length} arquivos, ${out.length} caracteres`);
