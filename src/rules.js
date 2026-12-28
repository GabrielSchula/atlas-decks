/* Atlas Decks — quando uma rolagem do Atlas abre o baralho sozinho (0.4). */
const NOT_ATTACKS = /^(fortitude|reflexos|reflex|vontade|will|percep[cç][aã]o|perception|iniciativa|initiative|acrobatismo|acrobatics|arcanismo|arcana|atletismo|athletics|manufatura|crafting|dissimula[cç][aã]o|deception|diplomacia|diplomacy|intimida[cç][aã]o|intimidation|medicina|medicine|natureza|nature|ocultismo|occultism|performance|religi[aã]o|religion|sociedade|society|furtividade|stealth|sobreviv[eê]ncia|survival|ladroagem|thievery|saber|lore)\b/i;

/** Grau de sucesso do PF2e: ±10 da CD e o 20/1 natural sobem/descem um grau. */
function degreeOf(total, dc, natural) {
  let d = total >= dc + 10 ? 3 : total >= dc ? 2 : total <= dc - 10 ? 0 : 1;
  if (natural === 20) d = Math.min(3, d + 1);
  else if (natural === 1) d = Math.max(0, d - 1);
  return d;
}

/**
 * 'hit', 'fumble' ou null: se esta rolagem (evento "dice-rolled" do Atlas) é um ataque contra uma CA marcada que
 * deu crítico, pelas regras escolhidas. 'natural': só o 20 natural (acertos) e o 1 natural (falhas) do d20. Ataque = d20 com alvo (Connect, PF2e: Ataque com alvo, Tabletop QoL) que
 * não é salvamento, perícia, iniciativa nem dano.
 */
function criticalOf(v, settings, tokenOf) {
  if (!v || typeof v !== 'object' || settings.rules === 'manual' || typeof v.total !== 'number') return null;
  const src = v.source && typeof v.source === 'object' ? v.source : {};
  const mark = v.tabletopQol && typeof v.tabletopQol.target === 'number' ? v.tabletopQol : src.tabletopQol && typeof src.tabletopQol.target === 'number' ? src.tabletopQol : null;
  if (!mark || mark.under === true) return null;
  const d20 = (Array.isArray(v.rolls) ? v.rolls : []).filter((d) => d && /^d20$/i.test(String(d.die)) && !d.dropped);
  if (d20.length !== 1) return null;
  const name = String(mark.name || src.abilityName || '').trim();
  if (NOT_ATTACKS.test(name) || /: ?(dano|damage|cura|healing)\b/i.test(name)) return null;
  const natural = d20[0].value === 20 ? 20 : d20[0].value === 1 ? 1 : 0;
  if (settings.rules === 'natural' || settings.rules === 'paizo') return natural === 20 ? 'hit' : natural === 1 ? 'fumble' : null;
  const degree = degreeOf(v.total, mark.target, natural);
  const kind = degree === 3 ? 'hit' : degree === 0 ? 'fumble' : null;
  if (!kind) return null;
  const c = settings.custom ?? {};
  if (kind === 'hit' && c.hits === false) return null;
  if (kind === 'fumble' && c.fumbles === false) return null;
  if (c.natural && natural !== (kind === 'hit' ? 20 : 1)) return null;
  if (c.who && c.who !== 'all') {
    const token = src.tokenId ? tokenOf?.(src.tokenId) : null;
    const path = String(token?.statblockPath ?? src.statblockPath ?? '');
    const pc = token?.kind === 'character' || /\/(characters|players)\//i.test(path);
    if (c.who === 'players' && !pc) return null;
    if (c.who === 'enemies' && pc) return null;
  }
  return kind;
}
if (typeof module !== 'undefined' && module.exports && typeof DeckEngine === 'undefined') module.exports = { criticalOf, degreeOf };
