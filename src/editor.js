/* Atlas Decks — editor de baralhos (0.3). Edita uma cópia; Salvar valida e grava. */
const THEMES = ['gold', 'red', 'blue', 'violet'];

function slugify(text, fallback) {
  const base = String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return base || fallback;
}

function uniqueId(base, taken) {
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}

function blankDeck(taken) {
  const id = uniqueId('novo-baralho', taken);
  return {
    schemaVersion: 1, id, name: t('newDeckName'), subtitle: '', theme: 'gold',
    categories: [{ id: 'geral', name: t('general') }],
    cards: [{ id: 'carta-1', effects: { geral: { title: t('newCard'), text: t('newCardText') } } }],
  };
}

/**
 * O editor: à esquerda, os baralhos (novo, duplicar, apagar, importar); à direita, o baralho escolhido — nome,
 * subtítulo, tema, os tipos de efeito (cada carta tem um efeito por tipo) e as cartas, cada uma com título e texto
 * por tipo. Nada muda na mesa até Salvar; um baralho com cartas mudadas é reembaralhado.
 */
function mountDeckEditor(container, host) {
  const doc = container.ownerDocument;
  const el = (tag, cls, text, parent) => {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    if (parent) parent.append(node);
    return node;
  };
  const button = (parent, cls, label, run, title) => {
    const b = el('button', cls, label, parent);
    b.type = 'button';
    if (title) { b.title = title; b.setAttribute('aria-label', title); }
    b.addEventListener('click', (event) => { event.preventDefault(); run(); });
    return b;
  };
  const field = (parent, label, value, onInput, { multiline = false, max = 100, placeholder = '' } = {}) => {
    const wrap = el('label', 'ade-field', null, parent);
    if (label) el('span', 'ade-label', label, wrap);
    const input = el(multiline ? 'textarea' : 'input', 'ade-input', null, wrap);
    if (!multiline) input.type = 'text';
    input.value = value ?? '';
    input.maxLength = max;
    if (placeholder) input.placeholder = placeholder;
    if (multiline) input.rows = 2;
    input.addEventListener('input', () => { onInput(input.value); dirty = true; });
    return input;
  };

  // Rascunho: cópia dos baralhos, editada à vontade.
  let drafts = JSON.parse(JSON.stringify(host.data.decks));
  let current = drafts.find((d) => d.id === host.data.active)?.id ?? drafts[0]?.id;
  let dirty = false;
  let openCard = null;
  let query = '';

  container.replaceChildren();
  const root = doc.createElement('div');
  root.className = 'ade-root';
  container.append(root);
  const side = el('aside', 'ade-side', null, root);
  const main = el('section', 'ade-main', null, root);
  const foot = el('footer', 'ade-foot', null, root);
  const status = el('div', 'ade-status', '', foot);
  status.setAttribute('role', 'status');
  const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('is-bad', bad); };

  const deckOf = () => drafts.find((d) => d.id === current);

  const renderSide = () => {
    side.replaceChildren();
    el('div', 'ade-side-title', t('decks'), side);
    const list = el('div', 'ade-deck-list', null, side);
    for (const deck of drafts) {
      const b = button(list, `ade-deck-item ad-theme-${deck.theme}${deck.id === current ? ' is-current' : ''}`, null, () => { current = deck.id; openCard = null; render(); });
      el('span', 'ade-deck-dot', null, b);
      const text = el('span', 'ade-deck-text', null, b);
      el('strong', '', deck.name || t('noName'), text);
      el('small', '', t('cardsTypes', { cards: deck.cards.length, types: deck.categories.length }), text);
    }
    const tools = el('div', 'ade-side-tools', null, side);
    const taken = () => new Set(drafts.map((d) => d.id));
    button(tools, 'ade-btn', t('newDeck'), () => { const d = blankDeck(taken()); drafts.push(d); current = d.id; openCard = 0; dirty = true; render(); });
    button(tools, 'ade-btn', t('duplicate'), () => {
      const src = deckOf();
      if (!src) return;
      const copy = JSON.parse(JSON.stringify(src));
      copy.id = uniqueId(`${src.id}-copia`, taken());
      copy.name = `${src.name} ${t('copy')}`.slice(0, 100);
      drafts.push(copy);
      current = copy.id;
      dirty = true;
      render();
    });
    button(tools, 'ade-btn ade-danger', t('remove'), () => {
      const src = deckOf();
      if (!src) return;
      if (drafts.length === 1) return say(t('keepOne'), true);
      if (!host.confirm(t('removeAsk', { name: src.name }))) return;
      drafts = drafts.filter((d) => d !== src);
      current = drafts[0].id;
      dirty = true;
      render();
    });
    const input = el('input', '', null, side);
    input.type = 'file';
    input.accept = '.json,application/json';
    input.hidden = true;
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        if (file.size > 5 * 1024 * 1024) throw new Error(t('tooBig'));
        const deck = DeckEngine.validate(JSON.parse(await file.text()));
        deck.id = uniqueId(deck.id, taken());
        drafts.push(deck);
        current = deck.id;
        dirty = true;
        render();
        say(t('imported', { name: deck.name }));
      } catch (error) {
        say(t('importError', { msg: error.message }), true);
      } finally {
        input.value = '';
      }
    };
    button(tools, 'ade-btn', t('importJson'), () => input.click());
    button(tools, 'ade-btn', t('exportJson'), () => { const d = deckOf(); if (d) host.exportDeck(d); });
  };

  const renderMain = () => {
    main.replaceChildren();
    const deck = deckOf();
    if (!deck) return;
    // Dados do baralho.
    const head = el('div', 'ade-card-block', null, main);
    el('h3', 'ade-h', t('deck'), head);
    const row = el('div', 'ade-row', null, head);
    field(row, t('name'), deck.name, (v) => { deck.name = v; renderSide(); });
    const themeWrap = el('label', 'ade-field ade-field-small', null, row);
    el('span', 'ade-label', t('theme'), themeWrap);
    const theme = el('select', 'ade-input', null, themeWrap);
    for (const value of THEMES) { const o = el('option', '', t('themes')[value], theme); o.value = value; }
    theme.value = deck.theme;
    theme.addEventListener('change', () => { deck.theme = theme.value; dirty = true; renderSide(); });
    field(head, t('subtitle'), deck.subtitle, (v) => { deck.subtitle = v; }, { max: 180, placeholder: t('optional') });
    el('p', 'ade-help', t('themeHelp'), head);

    // Tipos de efeito.
    const cats = el('div', 'ade-card-block', null, main);
    el('h3', 'ade-h', t('types', { n: deck.categories.length }), cats);
    el('p', 'ade-help', t('typesHelp'), cats);
    const catList = el('div', 'ade-cat-list', null, cats);
    deck.categories.forEach((cat, index) => {
      const r = el('div', 'ade-cat', null, catList);
      field(r, null, cat.name, (v) => { cat.name = v; }, { max: 80, placeholder: t('typeName') });
      const del = button(r, 'ade-icon ade-danger', '×', () => {
        if (deck.categories.length === 1) return say(t('keepType'), true);
        if (!host.confirm(t('removeTypeAsk', { name: cat.name }))) return;
        deck.categories.splice(index, 1);
        for (const card of deck.cards) delete card.effects[cat.id];
        dirty = true;
        render();
      }, t('removeType', { name: cat.name }));
      del.disabled = deck.categories.length === 1;
    });
    button(cats, 'ade-btn', t('addType'), () => {
      if (deck.categories.length >= 20) return say(t('maxTypes'), true);
      const id = uniqueId('tipo', new Set(deck.categories.map((c) => c.id)));
      deck.categories.push({ id, name: t('newType') });
      for (const card of deck.cards) card.effects[id] = { title: '', text: '' };
      dirty = true;
      render();
    });

    // Cartas.
    const cards = el('div', 'ade-card-block', null, main);
    const ch = el('div', 'ade-cards-head', null, cards);
    el('h3', 'ade-h', t('cards', { n: deck.cards.length }), ch);
    const search = el('input', 'ade-input ade-search', null, ch);
    search.type = 'search';
    search.placeholder = t('searchCards');
    search.value = query;
    search.addEventListener('input', () => { query = search.value; renderCards(); search.focus(); });
    const list = el('div', 'ade-card-list', null, cards);
    const renderCards = () => {
      list.replaceChildren();
      const norm = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const q = norm(query);
      deck.cards.forEach((card, index) => {
        const first = card.effects[deck.categories[0].id] ?? { title: '' };
        if (q && !Object.values(card.effects).some((e) => norm(`${e.title} ${e.text}`).includes(q))) return;
        const item = el('div', `ade-card${openCard === index ? ' is-open' : ''}`, null, list);
        const bar = el('div', 'ade-card-bar', null, item);
        button(bar, 'ade-card-toggle', null, () => { openCard = openCard === index ? null : index; renderCards(); });
        const toggle = bar.lastChild;
        el('span', 'ade-card-num', String(index + 1), toggle);
        el('strong', 'ade-card-name', first.title || t('untitled'), toggle);
        el('small', 'ade-card-more', deck.categories.slice(1).map((c) => card.effects[c.id]?.title).filter(Boolean).join(' · '), toggle);
        const move = el('div', 'ade-card-tools', null, bar);
        button(move, 'ade-icon', '↑', () => { if (index > 0) { [deck.cards[index - 1], deck.cards[index]] = [deck.cards[index], deck.cards[index - 1]]; if (openCard === index) openCard--; dirty = true; renderCards(); } }, t('up'));
        button(move, 'ade-icon', '↓', () => { if (index < deck.cards.length - 1) { [deck.cards[index + 1], deck.cards[index]] = [deck.cards[index], deck.cards[index + 1]]; if (openCard === index) openCard++; dirty = true; renderCards(); } }, t('down'));
        button(move, 'ade-icon', '⧉', () => {
          const copy = JSON.parse(JSON.stringify(card));
          copy.id = uniqueId(`${card.id}-copia`, new Set(deck.cards.map((c) => c.id)));
          deck.cards.splice(index + 1, 0, copy);
          openCard = index + 1;
          dirty = true;
          renderCards();
        }, t('duplicateCard'));
        button(move, 'ade-icon ade-danger', '×', () => {
          if (deck.cards.length === 1) return say(t('keepCard'), true);
          deck.cards.splice(index, 1);
          openCard = null;
          dirty = true;
          render();
        }, t('removeCard'));
        if (openCard !== index) return;
        const body = el('div', 'ade-card-body', null, item);
        for (const cat of deck.categories) {
          const effect = card.effects[cat.id] ?? (card.effects[cat.id] = { title: '', text: '' });
          const box = el('div', 'ade-effect', null, body);
          el('div', 'ade-effect-cat', cat.name, box);
          field(box, t('title'), effect.title, (v) => { effect.title = v; if (cat === deck.categories[0]) toggle.querySelector('.ade-card-name').textContent = v || t('untitled'); }, { max: 100 });
          field(box, t('effect'), effect.text, (v) => { effect.text = v; }, { multiline: true, max: 2000 });
        }
      });
    };
    renderCards();
    button(cards, 'ade-btn', t('addCard'), () => {
      if (deck.cards.length >= 1000) return say(t('maxCards'), true);
      const id = uniqueId(`carta-${deck.cards.length + 1}`, new Set(deck.cards.map((c) => c.id)));
      const effects = {};
      for (const cat of deck.categories) effects[cat.id] = { title: '', text: '' };
      deck.cards.push({ id, effects });
      openCard = deck.cards.length - 1;
      query = '';
      dirty = true;
      render();
    });
  };

  const save = () => {
    // Os ids dos tipos novos seguem o nome; os ids das cartas ficam.
    const checked = [];
    for (const deck of drafts) {
      const fixed = JSON.parse(JSON.stringify(deck));
      const taken = new Set();
      for (const cat of fixed.categories) {
        if (/^tipo(-\d+)?$/.test(cat.id)) {
          const id = uniqueId(slugify(cat.name, 'tipo'), taken);
          for (const card of fixed.cards) { card.effects[id] = card.effects[cat.id]; if (id !== cat.id) delete card.effects[cat.id]; }
          cat.id = id;
        }
        taken.add(cat.id);
      }
      for (const card of fixed.cards) for (const cat of fixed.categories) {
        const e = card.effects[cat.id];
        if (!e.title.trim()) e.title = '—';
        if (!e.text.trim()) e.text = '—';
      }
      try {
        checked.push(DeckEngine.validate(fixed));
      } catch (error) {
        current = deck.id;
        render();
        return say(`${deck.name || t('deckWord')}: ${error.message}`, true);
      }
    }
    host.save(checked);
    drafts = JSON.parse(JSON.stringify(checked));
    dirty = false;
    render();
    say(t('saved'));
    return true;
  };

  const actions = el('div', 'ade-actions', null, foot);
  button(actions, 'ade-btn', t('close'), () => { if (dirty && !host.confirm(t('closeAsk'))) return; host.close(); });
  button(actions, 'ade-btn ade-primary', t('save'), save);

  const render = () => { renderSide(); renderMain(); };
  render();
  return { isDirty: () => dirty, save };
}
