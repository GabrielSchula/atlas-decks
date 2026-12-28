/* Atlas Decks 0.2 — a carta aparece sobre o mapa do Atlas, com animação de jogo de cartas. Sem aba lateral. */
const ICONS = { hit: '✦', fumble: '✖' };
const CATEGORY_GLYPHS = {
  bludgeoning: '⬢', piercing: '➶', slashing: '⚔', magic: '✺', melee: '⚔', ranged: '➶', unarmed: '✊',
};

function deckKind(deck) {
  const key = `${deck.id} ${deck.name}`.toLowerCase();
  if (/fumble|falha/.test(key)) return 'fumble';
  if (/hit|acerto/.test(key)) return 'hit';
  return deck.theme === 'red' ? 'fumble' : 'hit';
}

/** Cartas com texto longo: diminui a letra em passos até os quatro efeitos caberem sem rolar. */
function fitFront(list) {
  const card = list.parentElement;
  const win = list.ownerDocument.defaultView;
  const tooTall = () => {
    const gap = parseFloat(win.getComputedStyle(list).rowGap) || 0;
    const rows = [...list.children];
    const need = rows.reduce((sum, row) => sum + row.scrollHeight + 2, 0) + gap * Math.max(0, rows.length - 1);
    return need > list.clientHeight;
  };
  card.classList.add('ad-measuring');
  card.removeAttribute('data-dense');
  for (const level of ['1', '2', '3', '4']) {
    if (!tooTall()) break;
    card.setAttribute('data-dense', level);
  }
  card.classList.remove('ad-measuring');
}

function prefersLessMotion(win) {
  return !!win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * O menu da bandeja: Acerto crítico / Falha crítica (e os outros baralhos importados) e, depois, o tipo de efeito.
 * Embaixo: quantas cartas restam, Reembaralhar, Descarte, Importar e Exportar.
 */
function openDeckPicker(anchor, host) {
  const doc = anchor.ownerDocument;
  const win = doc.defaultView;
  closeDeckPicker(doc);
  const el = (tag, cls, text, parent) => {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    if (parent) parent.append(node);
    return node;
  };
  const menu = el('div', 'ad-picker');
  menu.setAttribute('role', 'dialog');
  menu.setAttribute('aria-label', t('deckTitle'));
  doc.body.append(menu);
  const place = () => {
    const box = anchor.getBoundingClientRect();
    const width = menu.offsetWidth || 300;
    const left = Math.min(Math.max(8, box.left + box.width / 2 - width / 2), win.innerWidth - width - 8);
    menu.style.left = `${left}px`;
    menu.style.bottom = `${Math.max(8, win.innerHeight - box.top + 10)}px`;
  };
  const off = new AbortController();
  const close = () => { off.abort(); menu.remove(); };
  menu.adClose = close;
  doc.addEventListener('pointerdown', (event) => { if (!menu.contains(event.target) && !anchor.contains(event.target)) close(); }, { capture: true, signal: off.signal });
  doc.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.stopPropagation(); close(); } }, { capture: true, signal: off.signal });

  const button = (parent, cls, label, run) => {
    const b = el('button', cls, null, parent);
    b.type = 'button';
    if (typeof label === 'string') b.textContent = label; else b.append(...label);
    b.addEventListener('click', (event) => { event.stopPropagation(); run(); });
    return b;
  };

  const showDecks = () => {
    menu.replaceChildren();
    const titleRow = el('div', 'ad-picker-head', null, menu);
    el('div', 'ad-picker-title', t('deckTitle'), titleRow);
    if (host.settings) button(titleRow, 'ad-picker-gear', '⚙', () => { close(); host.settings(); }).setAttribute('aria-label', t('settingsButton'));
    const grid = el('div', 'ad-picker-decks', null, menu);
    for (const deck of host.data.decks) {
      const kind = deckKind(deck);
      const state = host.data.states[deck.id];
      const left = state.remaining.length;
      const label = [el('span', 'ad-picker-glyph', ICONS[kind]), el('span', 'ad-picker-name', deck.name), el('span', 'ad-picker-left', `${left}/${deck.cards.length}`)];
      const b = button(grid, `ad-picker-deck ad-theme-${deck.theme}`, label, () => {
        host.data.active = deck.id;
        host.changed();
        close();
        host.stage(deck);
      });
      if (!left) {
        b.disabled = true;
        b.title = t('emptyDeck');
      }
      // Ferramentas do baralho: reembaralhar, descarte, exportar.
      const tools = el('div', 'ad-picker-tools ad-picker-deck-tools', null, grid);
      button(tools, 'ad-picker-tool', t('reshuffle'), () => {
        if (state.discard.length && !host.confirm(t('reshuffleAsk', { name: deck.name }))) return;
        host.data.states[deck.id] = DeckEngine.fresh(deck);
        host.changed();
        host.notice(t('reshuffled', { name: deck.name }));
        showDecks();
      });
      const history = button(tools, 'ad-picker-tool', t('discardCount', { n: state.discard.length }), () => showHistory(deck));
      history.disabled = !state.discard.length;
    }
    place();
  };

  const showHistory = (deck) => {
    const state = host.data.states[deck.id];
    menu.replaceChildren();
    const head = el('div', 'ad-picker-head', null, menu);
    button(head, 'ad-picker-back', '‹', showDecks).setAttribute('aria-label', t('back'));
    el('div', 'ad-picker-title', t('discardOf', { name: deck.name }), head);
    const list = el('div', 'ad-picker-history', null, menu);
    for (const entry of [...state.discard].reverse()) {
      const effect = DeckEngine.effect(deck, entry);
      const row = button(list, 'ad-picker-row', [el('strong', '', effect.title), el('small', '', deck.categories.map((c) => deck.cards.find((card) => card.id === entry.cardId)?.effects[c.id]?.title).filter(Boolean).slice(1).join(' · '))], () => { close(); host.stage(deck, { replay: entry }); });
      row.title = t('showAgain');
    }
    place();
  };

  showDecks();
  return menu;
}

function closeDeckPicker(doc) {
  for (const old of doc.querySelectorAll('.ad-picker')) (old.adClose ?? (() => old.remove()))();
}

/**
 * A mesa sobre o mapa, como comprar uma carta num jogo de cartas: o baralho fica no centro, com a carta do topo
 * "chamando" (um reflexo dela sobe e some, em pulsos). Só quando o jogador clica no baralho a carta sai de verdade:
 * sobe da pilha de costas, cresce até a frente e vira, mostrando os efeitos. Descartar, clicar fora ou Esc fecha.
 * Com `replay`, mostra direto uma carta do descarte.
 */
function openDeckStage(container, deck, host, options = {}) {
  const doc = container.ownerDocument;
  const win = doc.defaultView;
  for (const old of container.querySelectorAll('.ad-stage')) old.remove();
  const el = (tag, cls, text, parent) => {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    if (parent) parent.append(node);
    return node;
  };
  const kind = deckKind(deck);
  const state = host.data.states[deck.id];
  const calm = prefersLessMotion(win);
  const stage = el('div', `ad-stage ad-theme-${deck.theme} ad-kind-${kind}${calm ? ' ad-calm' : ''}`, null, container);
  stage.setAttribute('role', 'dialog');
  stage.setAttribute('aria-label', deck.name);
  el('div', 'ad-stage-backdrop', null, stage);
  el('div', 'ad-stage-rays', null, stage);
  const backOf = (parent) => {
    const back = el('div', 'ad-face ad-face-back', null, parent);
    el('div', 'ad-back-frame', null, back);
    el('div', 'ad-back-emblem', ICONS[kind], back);
    el('div', 'ad-back-name', kind === 'fumble' ? t('backFumble') : t('backHit'), back);
    return back;
  };

  // O baralho no centro, com espessura, e a carta do topo chamando.
  const table = el('div', 'ad-table', null, stage);
  el('div', 'ad-table-title', deck.name, table);
  const pile = el('button', 'ad-deck', null, table);
  pile.type = 'button';
  pile.setAttribute('aria-label', t('drawFrom', { name: deck.name }));
  // Uma pilha alta, deitada em ângulo, com espessura (o número de folhas é só visual).
  const LAYERS = 28;
  pile.style.setProperty('--n', String(LAYERS));
  for (let i = 0; i < LAYERS; i++) {
    const layer = el('div', 'ad-deck-layer', null, pile);
    layer.style.setProperty('--i', String(i));
  }
  const topCard = el('div', 'ad-deck-top', null, pile);
  backOf(topCard);
  const ghost = el('div', 'ad-deck-ghost', null, pile);
  backOf(ghost);
  const countText = () => (host.repeat?.() ? t('countEndless', { total: deck.cards.length }) : t('countOf', { left: state.remaining.length, total: deck.cards.length }));
  const count = el('div', 'ad-table-count', countText(), table);
  const hint = el('div', 'ad-table-hint', state.remaining.length ? t('clickDeck') : t('emptyHint'), table);
  if (!state.remaining.length) pile.disabled = true;

  // A carta que sai: verso e frente.
  const flight = el('div', 'ad-flight', null, stage);
  const card = el('div', 'ad-card3d', null, flight);
  backOf(card);
  const front = el('div', 'ad-face ad-face-front', null, card);
  const sparks = el('div', 'ad-sparks', null, stage);
  for (let i = 0; i < 22; i++) {
    const spark = el('span', 'ad-spark', null, sparks);
    spark.style.setProperty('--a', `${(360 / 22) * i + Math.random() * 10}deg`);
    spark.style.setProperty('--d', `${140 + Math.random() * 160}px`);
    spark.style.setProperty('--t', `${0.55 + Math.random() * 0.5}s`);
  }

  let frontList = null;
  const fillFront = (entry) => {
    front.replaceChildren();
    el('div', 'ad-front-shine', null, front);
    const top = el('div', 'ad-front-top', null, front);
    el('span', 'ad-front-kind', kind === 'fumble' ? t('kindFumble') : t('kindHit'), top);
    el('span', 'ad-front-glyph-small', ICONS[kind], top);
    const drawn = deck.cards.find((c) => c.id === entry.cardId);
    const list = el('div', 'ad-front-effects', null, front);
    for (const cat of deck.categories) {
      const e = drawn.effects[cat.id];
      const row = el('div', 'ad-front-effect', null, list);
      const head = el('div', 'ad-front-effect-head', null, row);
      el('span', 'ad-front-effect-glyph', CATEGORY_GLYPHS[cat.id] ?? '◆', head);
      el('span', 'ad-front-effect-cat', cat.name, head);
      el('strong', 'ad-front-effect-title', e.title, row);
      el('p', 'ad-front-effect-text', e.text, row);
    }
    el('div', 'ad-front-foot', deck.name, front);
    frontList = list;
    fitFront(list);
  };

  let phase = 'ready';
  let closing = false;
  const off = new AbortController();
  const timers = [];
  const later = (ms, run) => timers.push(win.setTimeout(run, calm ? 0 : ms));
  const finish = () => {
    if (closing) return;
    closing = true;
    off.abort();
    for (const t of timers) win.clearTimeout(t);
    stage.classList.add('ad-leaving');
    win.setTimeout(() => stage.remove(), calm ? 150 : 650);
  };
  const pull = (entry, fresh) => {
    phase = 'pulling';
    fillFront(entry);
    stage.setAttribute('aria-label', `${deck.name}: ${DeckEngine.effect(deck, entry).title}`);
    stage.classList.add('ad-pulling');
    if (fresh) count.textContent = countText();
    later(900, () => { if (frontList) fitFront(frontList); stage.classList.add('ad-flipped'); });
    later(1500, () => { stage.classList.add('ad-shown'); phase = 'shown'; });
  };
  pile.addEventListener('click', (event) => {
    event.stopPropagation();
    if (phase !== 'ready' || closing) return;
    const entry = host.draw ? host.draw(deck) : DeckEngine.draw(deck, state);
    if (!entry) return;
    host.changed();
    host.drawn?.(deck, entry);
    pull(entry, true);
  }, { signal: off.signal });
  stage.addEventListener('click', (event) => {
    if (phase === 'pulling') return;
    // Clicar fora fecha (e manda a carta para o descarte); a carta mostrada também fecha com um clique.
    if (phase === 'shown' || (!flight.contains(event.target) && !pile.contains(event.target))) finish();
  }, { signal: off.signal });
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.stopPropagation(); finish(); }
    else if ((event.key === 'Enter' || event.key === ' ') && phase === 'ready' && doc.activeElement === pile) { /* o botão já trata */ }
  }, { capture: true, signal: off.signal });
  flight.addEventListener('pointermove', (event) => {
    if (phase !== 'shown') return;
    const box = flight.getBoundingClientRect();
    flight.style.setProperty('--tx', `${(-((event.clientY - box.top) / box.height - 0.5) * 10).toFixed(2)}deg`);
    flight.style.setProperty('--ty', `${(((event.clientX - box.left) / box.width - 0.5) * 14).toFixed(2)}deg`);
  }, { signal: off.signal });
  flight.addEventListener('pointerleave', () => { flight.style.setProperty('--tx', '0deg'); flight.style.setProperty('--ty', '0deg'); }, { signal: off.signal });

  win.requestAnimationFrame(() => {
    stage.classList.add('ad-in');
    if (options.replay) later(200, () => pull(options.replay, false));
    else pile.focus({ preventScroll: true });
  });
  return { close: finish, element: stage };
}

function downloadDeck(doc, deck) {
  const w = doc.defaultView;
  const url = w.URL.createObjectURL(new w.Blob([JSON.stringify(deck, null, 2) + '\n'], { type: 'application/json' }));
  const a = doc.createElement('a');
  a.href = url;
  a.download = deck.id + '.json';
  doc.body.append(a);
  a.click();
  a.remove();
  w.setTimeout(() => w.URL.revokeObjectURL(url), 1500);
}
