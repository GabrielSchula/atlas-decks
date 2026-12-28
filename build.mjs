// Junta src/ e os baralhos de decks/ em main.js (o Obsidian carrega só o main.js). Sem dependências: `node build.mjs`.
// Joins src/ and the decks in decks/ into main.js (Obsidian only loads main.js). No dependencies.
import { readFileSync, writeFileSync } from 'node:fs';
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n').trimEnd();
const deck = (name) => JSON.parse(read(`./decks/${name}.json`));
const sets = {
  en: [deck('critical-hits.en'), deck('critical-fumbles.en')],
  pt: [deck('critical-hits.pt'), deck('critical-fumbles.pt')],
};
const defaults = `/* Baralhos padrão (decks/*.json, CC0), um conjunto por idioma. */\nconst DEFAULT_DECK_SETS = ${JSON.stringify(sets)};`;
const parts = [read('./src/engine.js'), defaults, ...['i18n.js', 'rules.js', 'ui.js', 'editor.js', 'plugin.js'].map((f) => read(`./src/${f}`))];
const out = parts.join('\n') + '\n';
writeFileSync(new URL('./main.js', import.meta.url), out);
console.log(`main.js: ${out.length} caracteres; baralhos: ${Object.values(sets).flat().map((d) => `${d.id} (${d.cards.length})`).join(', ')}`);
