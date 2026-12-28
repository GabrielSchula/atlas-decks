/* Atlas Decks — motor independente de sistema. Sem dependências. */
const DeckEngine = (() => {
  const clean = (v, label, max=180) => {
    if(typeof v !== 'string' || !v.trim() || v.length > max) throw new Error(`${label}: texto obrigatório (até ${max} caracteres).`);
    return v.trim();
  };
  const id = (v, label) => {v=clean(v,label,80); if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(v) || ['constructor','prototype','__proto__'].includes(v)) throw new Error(`${label}: ID inválido.`); return v;};
  function unique(items, label) {if(new Set(items.map(x=>x.id)).size!==items.length) throw new Error(`${label}: IDs repetidos.`);}
  function validate(raw) {
    if(!raw || typeof raw!=='object' || raw.schemaVersion!==1) throw new Error('Formato incompatível: schemaVersion deve ser 1.');
    if(!Array.isArray(raw.categories) || raw.categories.length<1 || raw.categories.length>20) throw new Error('Informe de 1 a 20 categorias.');
    const categories=raw.categories.map(c=>({id:id(c.id,'Categoria'),name:clean(c.name,'Nome da categoria',80)})); unique(categories,'Categorias');
    if(!Array.isArray(raw.cards) || !raw.cards.length || raw.cards.length>1000) throw new Error('Informe de 1 a 1000 cartas.');
    const cards=raw.cards.map(c=>{
      if(!c.effects || typeof c.effects!=='object') throw new Error('Carta sem efeitos.');
      const effects={};
      for(const k of categories) {const e=c.effects[k.id]; if(!Object.prototype.hasOwnProperty.call(c.effects,k.id)||!e||typeof e!=='object') throw new Error(`Carta ${c.id}: falta efeito ${k.id}.`); effects[k.id]={title:clean(e.title,'Título',100),text:clean(e.text,'Efeito',2000)};}
      return {id:id(c.id,'Carta'),effects};
    }); unique(cards,'Cartas');
    return {schemaVersion:1,id:id(raw.id,'Baralho'),name:clean(raw.name,'Nome do baralho',100),subtitle:typeof raw.subtitle==='string'?raw.subtitle.slice(0,180):'',theme:['gold','red','blue','violet'].includes(raw.theme)?raw.theme:'blue',categories,cards};
  }
  function shuffle(items,random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function fresh(deck,random){return {remaining:shuffle(deck.cards.map(c=>c.id),random),discard:[],category:deck.categories[0].id};}
  function restore(deck,s){
    if(!s || !Array.isArray(s.remaining)||!Array.isArray(s.discard))return fresh(deck);
    const all=[...s.remaining,...s.discard.map(d=>d&&d.cardId)];
    if(all.length!==deck.cards.length || new Set(all).size!==all.length || all.some(x=>!deck.cards.some(c=>c.id===x)) || s.discard.some(d=>!d||!deck.categories.some(c=>c.id===d.category)))return fresh(deck);
    return {remaining:[...s.remaining],discard:s.discard.map(d=>({cardId:d.cardId,category:d.category})),category:deck.categories.some(c=>c.id===s.category)?s.category:deck.categories[0].id};
  }
  function draw(deck,s){if(!s.remaining.length)return null;const cardId=s.remaining.pop();const entry={cardId,category:s.category};s.discard.push(entry);return entry;}
  function effect(deck,entry){return deck.cards.find(c=>c.id===entry.cardId).effects[entry.category];}
  function create(defaults,saved){
    const data={version:1,decks:[],states:{},active:null};
    for(const raw of (saved&&Array.isArray(saved.decks)?saved.decks:defaults)){try{const d=validate(raw);if(!data.decks.some(x=>x.id===d.id))data.decks.push(d);}catch(e){/* skip invalid saved deck */}}
    if(!data.decks.length)data.decks=defaults.map(validate);
    for(const d of data.decks)data.states[d.id]=restore(d,saved&&saved.states&&saved.states[d.id]);
    data.active=data.decks.some(d=>d.id===saved?.active)?saved.active:data.decks[0].id;
    return data;
  }
  function add(data,raw){const deck=validate(raw);if(data.decks.some(d=>d.id===deck.id))throw new Error('Já existe um baralho com este ID. Altere o campo id no JSON.');data.decks.push(deck);data.states[deck.id]=fresh(deck);data.active=deck.id;return deck;}
  return {validate,shuffle,fresh,restore,draw,effect,create,add};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=DeckEngine;
const DEFAULT_DECKS = [
  {
    "schemaVersion": 1,
    "id": "pf2e-hit-demo",
    "name": "Acertos críticos",
    "subtitle": "PF2e • Efeitos caseiros de demonstração",
    "theme": "gold",
    "categories": [
      {
        "id": "bludgeoning",
        "name": "Contundente"
      },
      {
        "id": "piercing",
        "name": "Perfurante"
      },
      {
        "id": "slashing",
        "name": "Cortante"
      },
      {
        "id": "magic",
        "name": "Bomba ou magia"
      }
    ],
    "cards": [
      {
        "id": "pf2e-hit-demo-01",
        "effects": {
          "bludgeoning": {
            "title": "Impacto brutal",
            "text": "O alvo fica caído."
          },
          "piercing": {
            "title": "Perfuração profunda",
            "text": "O alvo sofre 1d6 de dano persistente de sangramento."
          },
          "slashing": {
            "title": "Corte profundo",
            "text": "O alvo sofre 1d6 de dano persistente de sangramento."
          },
          "magic": {
            "title": "Sobrecarga",
            "text": "O alvo fica atordoado 1."
          }
        }
      },
      {
        "id": "pf2e-hit-demo-02",
        "effects": {
          "bludgeoning": {
            "title": "Guarda rompida",
            "text": "O alvo fica desprevenido até o fim do próximo turno dele."
          },
          "piercing": {
            "title": "Ponto exposto",
            "text": "O alvo fica desprevenido até o fim do próximo turno dele."
          },
          "slashing": {
            "title": "Abertura na defesa",
            "text": "O alvo fica desprevenido até o fim do próximo turno dele."
          },
          "magic": {
            "title": "Ruptura arcana",
            "text": "O alvo fica desprevenido até o fim do próximo turno dele."
          }
        }
      },
      {
        "id": "pf2e-hit-demo-03",
        "effects": {
          "bludgeoning": {
            "title": "Pancada atordoante",
            "text": "O alvo fica atordoado 1."
          },
          "piercing": {
            "title": "Ferimento na perna",
            "text": "O alvo sofre –10 ft de penalidade de circunstância no deslocamento até o fim do próximo turno dele."
          },
          "slashing": {
            "title": "Corte incapacitante",
            "text": "O alvo fica enfraquecido 1 até o fim do próximo turno dele."
          },
          "magic": {
            "title": "Energia residual",
            "text": "O alvo sofre 1d4 de dano adicional do tipo original, sem dobrar."
          }
        }
      },
      {
        "id": "pf2e-hit-demo-04",
        "effects": {
          "bludgeoning": {
            "title": "Golpe de pressão",
            "text": "O alvo fica enfraquecido 1 até o fim do próximo turno dele."
          },
          "piercing": {
            "title": "Mira certeira",
            "text": "O alvo sofre 1d4 de dano adicional do tipo original, sem dobrar."
          },
          "slashing": {
            "title": "Golpe desequilibrante",
            "text": "O alvo fica caído."
          },
          "magic": {
            "title": "Desorientação",
            "text": "O alvo fica estupefato 1 até o fim do próximo turno dele."
          }
        }
      },
      {
        "id": "pf2e-hit-demo-05",
        "effects": {
          "bludgeoning": {
            "title": "Choque muscular",
            "text": "O alvo fica desajeitado 1 até o fim do próximo turno dele."
          },
          "piercing": {
            "title": "Furo na guarda",
            "text": "O alvo fica desajeitado 1 até o fim do próximo turno dele."
          },
          "slashing": {
            "title": "Lâmina precisa",
            "text": "O alvo sofre 1d4 de dano adicional do tipo original, sem dobrar."
          },
          "magic": {
            "title": "Impulso arcano",
            "text": "O alvo fica desajeitado 1 até o fim do próximo turno dele."
          }
        }
      },
      {
        "id": "pf2e-hit-demo-06",
        "effects": {
          "bludgeoning": {
            "title": "Força extra",
            "text": "O alvo sofre 1d4 de dano adicional do tipo original, sem dobrar."
          },
          "piercing": {
            "title": "Choque preciso",
            "text": "O alvo fica atordoado 1."
          },
          "slashing": {
            "title": "Corte de pressão",
            "text": "O alvo fica desajeitado 1 até o fim do próximo turno dele."
          },
          "magic": {
            "title": "Eco ameaçador",
            "text": "O alvo fica amedrontado 1."
          }
        }
      }
    ]
  },
  {
    "schemaVersion": 1,
    "id": "pf2e-fumble-demo",
    "name": "Falhas críticas",
    "subtitle": "PF2e • Efeitos caseiros de demonstração",
    "theme": "red",
    "categories": [
      {
        "id": "melee",
        "name": "Corpo a corpo"
      },
      {
        "id": "ranged",
        "name": "À distância"
      },
      {
        "id": "unarmed",
        "name": "Desarmado"
      },
      {
        "id": "magic",
        "name": "Magia"
      }
    ],
    "cards": [
      {
        "id": "pf2e-fumble-demo-01",
        "effects": {
          "melee": {
            "title": "Arma solta",
            "text": "Você deixa cair a arma usada no ataque no seu espaço."
          },
          "ranged": {
            "title": "Mira perdida",
            "text": "Você sofre –2 de circunstância no próximo ataque à distância neste turno."
          },
          "unarmed": {
            "title": "Tropeço",
            "text": "Você fica caído."
          },
          "magic": {
            "title": "Instabilidade",
            "text": "Você fica estupefato 1 até o fim do próximo turno."
          }
        }
      },
      {
        "id": "pf2e-fumble-demo-02",
        "effects": {
          "melee": {
            "title": "Guarda aberta",
            "text": "Você fica desprevenido até o início do próximo turno."
          },
          "ranged": {
            "title": "Posição exposta",
            "text": "Você fica desprevenido até o início do próximo turno."
          },
          "unarmed": {
            "title": "Postura aberta",
            "text": "Você fica desprevenido até o início do próximo turno."
          },
          "magic": {
            "title": "Guarda arcana aberta",
            "text": "Você fica desprevenido até o início do próximo turno."
          }
        }
      },
      {
        "id": "pf2e-fumble-demo-03",
        "effects": {
          "melee": {
            "title": "Desequilíbrio",
            "text": "Você fica caído."
          },
          "ranged": {
            "title": "Passo em falso",
            "text": "Você fica caído."
          },
          "unarmed": {
            "title": "Excesso de força",
            "text": "Você sofre 1d4 de dano contundente."
          },
          "magic": {
            "title": "Refluxo",
            "text": "Você sofre 1d4 de dano de força."
          }
        }
      },
      {
        "id": "pf2e-fumble-demo-04",
        "effects": {
          "melee": {
            "title": "Braço cansado",
            "text": "Você fica enfraquecido 1 até o fim do próximo turno."
          },
          "ranged": {
            "title": "Disparo apressado",
            "text": "Você fica desajeitado 1 até o fim do próximo turno."
          },
          "unarmed": {
            "title": "Golpe mal calculado",
            "text": "Você fica enfraquecido 1 até o fim do próximo turno."
          },
          "magic": {
            "title": "Concentração rompida",
            "text": "Você fica atordoado 1."
          }
        }
      },
      {
        "id": "pf2e-fumble-demo-05",
        "effects": {
          "melee": {
            "title": "Hesitação",
            "text": "Você fica amedrontado 1."
          },
          "ranged": {
            "title": "Distração",
            "text": "Você fica amedrontado 1."
          },
          "unarmed": {
            "title": "Pé mal apoiado",
            "text": "Você fica desajeitado 1 até o fim do próximo turno."
          },
          "magic": {
            "title": "Eco inquietante",
            "text": "Você fica amedrontado 1."
          }
        }
      },
      {
        "id": "pf2e-fumble-demo-06",
        "effects": {
          "melee": {
            "title": "Recuperação lenta",
            "text": "Você sofre –1 de circunstância no próximo ataque neste turno."
          },
          "ranged": {
            "title": "Recuo brusco",
            "text": "Você sofre 1d4 de dano contundente."
          },
          "unarmed": {
            "title": "Guarda comprometida",
            "text": "Você sofre –1 de circunstância no próximo ataque neste turno."
          },
          "magic": {
            "title": "Foco disperso",
            "text": "Você sofre –1 de circunstância na próxima jogada de ataque mágico neste turno."
          }
        }
      }
    ]
  }
];
/* Atlas Decks — textos em português e inglês (0.4). */
let AD_LANG = 'pt';
const AD_TEXT = {
  pt: {
    deckTitle: 'Baralho de críticos', settingsButton: 'Configurações',
    emptyDeck: 'Baralho vazio: reembaralhe', reshuffle: 'Reembaralhar', discardCount: 'Descarte ({n})',
    reshuffleAsk: 'Reunir as cartas de “{name}” e embaralhar de novo?', reshuffled: '{name}: baralho embaralhado.',
    back: 'Voltar', discardOf: 'Descarte · {name}', showAgain: 'Mostrar a carta de novo',
    backFumble: 'FALHA', backHit: 'CRÍTICO', kindFumble: 'Falha crítica', kindHit: 'Acerto crítico',
    drawFrom: 'Puxar uma carta de {name}', countOf: '{left} de {total} cartas', countEndless: '{total} cartas · repetem',
    clickDeck: 'Clique no baralho para puxar uma carta', emptyHint: 'Baralho vazio: reembaralhe no menu',
    // editor
    editorTitle: 'Editor de baralhos', decks: 'Baralhos', cardsTypes: '{cards} cartas · {types} tipos', noName: '(sem nome)',
    newDeck: '+ Novo baralho', duplicate: 'Duplicar', remove: 'Apagar', importJson: 'Importar JSON', exportJson: 'Exportar JSON',
    keepOne: 'Precisa sobrar pelo menos um baralho.', removeAsk: 'Apagar o baralho “{name}”? Só vale depois de Salvar.',
    tooBig: 'arquivo maior que 5 MB.', imported: 'Importado: {name}. Salve para usar na mesa.', importError: 'Importação: {msg}',
    deck: 'Baralho', name: 'Nome', theme: 'Tema', subtitle: 'Subtítulo', optional: 'Opcional',
    themeHelp: 'Um baralho com “falha” no nome (ou tema vermelho) usa o verso de falha; os outros, o de acerto.',
    themes: { gold: 'Dourado (acerto)', red: 'Vermelho (falha)', blue: 'Azul', violet: 'Violeta' },
    types: 'Tipos de efeito ({n})', typesHelp: 'Cada carta tem um efeito para cada tipo (ex.: contundente, perfurante, cortante, magia).',
    typeName: 'Nome do tipo', removeType: 'Tirar o tipo {name}', keepType: 'O baralho precisa de pelo menos um tipo.',
    removeTypeAsk: 'Tirar o tipo “{name}” e o efeito dele em todas as cartas?', addType: '+ Tipo', maxTypes: 'No máximo 20 tipos.', newType: 'Novo tipo',
    cards: 'Cartas ({n})', searchCards: 'Procurar nas cartas…', untitled: '(sem título)', up: 'Subir', down: 'Descer',
    duplicateCard: 'Duplicar carta', removeCard: 'Apagar carta', keepCard: 'O baralho precisa de pelo menos uma carta.',
    title: 'Título', effect: 'Efeito', addCard: '+ Carta', maxCards: 'No máximo 1000 cartas.',
    saved: 'Salvo. Baralhos com cartas mudadas foram reembaralhados.', close: 'Fechar', save: 'Salvar',
    closeAsk: 'Fechar sem salvar as mudanças?', unsaved: 'Editor de baralhos: mudanças não salvas foram descartadas.',
    newDeckName: 'Novo baralho', general: 'Geral', newCard: 'Nova carta', newCardText: 'Efeito da carta.', copy: '(cópia)', deckWord: 'Baralho',
    // configurações
    language: 'Idioma', languageDesc: 'Idioma do menu, da mesa, do editor e destas configurações.',
    repeat: 'Repetir cartas', repeatDesc: 'A carta retirada volta para o baralho, então ele nunca acaba; quando todas já saíram, ele embaralha de novo para não repetir a mesma sequência.',
    rules: 'Regras para ativar o baralho', rulesDesc: 'Quando o baralho aparece sozinho na tela depois de uma rolagem.',
    ruleNatural: 'Crítico natural', ruleCustom: 'Regras customizadas', ruleManual: 'Sem automação (ativar manualmente)',
    ruleNaturalHelp: 'Só vale quando o d20 do ataque (Golpe ou ataque de magia) cai em 20 natural ou 1 natural. 20 natural abre o baralho de acertos; 1 natural abre o de falhas. Críticos por passar a CA por 10 ou mais não contam, nem salvamentos e perícias.',
    ruleManualHelp: 'O baralho só abre pelo botão da bandeja ou pelo comando.',
    customHits: 'Abrir nos acertos críticos', customFumbles: 'Abrir nas falhas críticas',
    customNatural: 'Só com 20 ou 1 natural', customNaturalDesc: 'Ignora críticos que vieram só de passar a CA por 10 ou mais.',
    customWho: 'De quem', customWhoDesc: 'Quais rolagens abrem o baralho.',
    whoAll: 'Todos', whoPlayers: 'Só personagens dos jogadores', whoEnemies: 'Só inimigos e PdMs',
    hitDeck: 'Baralho dos acertos', fumbleDeck: 'Baralho das falhas', none: '(nenhum)',
    showLog: 'Mostrar no log', showLogDesc: 'Registra cada carta puxada no log do Atlas (o da mesa online, que os jogadores também veem) e no Log da Mesa, se estiver instalado.', logNoTable: 'Atlas Decks: o log do Atlas só funciona com a mesa online aberta. A carta não foi registrada lá.',
    editDecks: 'Alterar baralhos', editDecksDesc: 'Criar, editar, importar e exportar baralhos e cartas.', openEditor: 'Abrir o editor',
    cmdDraw: 'Puxar carta (acerto ou falha crítica)', cmdEditor: 'Abrir o editor de baralhos', openMap: 'Atlas Decks: abra um mapa do Atlas.',
    autoOpened: '{who}: {kind}', saveFailed: 'Atlas Decks: não foi possível salvar o estado.',
  },
  en: {
    deckTitle: 'Critical decks', settingsButton: 'Settings',
    emptyDeck: 'Deck empty: reshuffle', reshuffle: 'Reshuffle', discardCount: 'Discard ({n})',
    reshuffleAsk: 'Gather the cards of “{name}” and shuffle again?', reshuffled: '{name}: deck shuffled.',
    back: 'Back', discardOf: 'Discard · {name}', showAgain: 'Show the card again',
    backFumble: 'FUMBLE', backHit: 'CRITICAL', kindFumble: 'Critical fumble', kindHit: 'Critical hit',
    drawFrom: 'Draw a card from {name}', countOf: '{left} of {total} cards', countEndless: '{total} cards · repeating',
    clickDeck: 'Click the deck to draw a card', emptyHint: 'Deck empty: reshuffle in the menu',
    editorTitle: 'Deck editor', decks: 'Decks', cardsTypes: '{cards} cards · {types} types', noName: '(no name)',
    newDeck: '+ New deck', duplicate: 'Duplicate', remove: 'Delete', importJson: 'Import JSON', exportJson: 'Export JSON',
    keepOne: 'At least one deck must remain.', removeAsk: 'Delete the deck “{name}”? It only takes effect after Save.',
    tooBig: 'file larger than 5 MB.', imported: 'Imported: {name}. Save to use it at the table.', importError: 'Import: {msg}',
    deck: 'Deck', name: 'Name', theme: 'Theme', subtitle: 'Subtitle', optional: 'Optional',
    themeHelp: 'A deck with “fumble” in its name (or the red theme) uses the fumble back; the others, the critical hit back.',
    themes: { gold: 'Gold (hit)', red: 'Red (fumble)', blue: 'Blue', violet: 'Violet' },
    types: 'Effect types ({n})', typesHelp: 'Each card has one effect per type (e.g. bludgeoning, piercing, slashing, magic).',
    typeName: 'Type name', removeType: 'Remove the type {name}', keepType: 'The deck needs at least one type.',
    removeTypeAsk: 'Remove the type “{name}” and its effect from every card?', addType: '+ Type', maxTypes: 'At most 20 types.', newType: 'New type',
    cards: 'Cards ({n})', searchCards: 'Search the cards…', untitled: '(untitled)', up: 'Move up', down: 'Move down',
    duplicateCard: 'Duplicate card', removeCard: 'Delete card', keepCard: 'The deck needs at least one card.',
    title: 'Title', effect: 'Effect', addCard: '+ Card', maxCards: 'At most 1000 cards.',
    saved: 'Saved. Decks whose cards changed were reshuffled.', close: 'Close', save: 'Save',
    closeAsk: 'Close without saving the changes?', unsaved: 'Deck editor: unsaved changes were discarded.',
    newDeckName: 'New deck', general: 'General', newCard: 'New card', newCardText: 'Card effect.', copy: '(copy)', deckWord: 'Deck',
    language: 'Language', languageDesc: 'Language of the menu, the table, the editor and these settings.',
    repeat: 'Repeat cards', repeatDesc: 'A drawn card goes back into the deck, so it never runs out; once every card has come up, it shuffles again so the order does not repeat.',
    rules: 'Rules to bring up the deck', rulesDesc: 'When the deck appears on its own after a roll.',
    ruleNatural: 'Natural critical', ruleCustom: 'Custom rules', ruleManual: 'No automation (manual)',
    ruleNaturalHelp: 'Only counts when the attack d20 (Strike or spell attack) lands on a natural 20 or a natural 1. A natural 20 brings up the hit deck; a natural 1 brings up the fumble deck. Criticals from beating the AC by 10 or more do not count, nor do saves and skill checks.',
    ruleManualHelp: 'The deck only opens from the tray button or the command.',
    customHits: 'Open on critical hits', customFumbles: 'Open on critical fumbles',
    customNatural: 'Only on a natural 20 or 1', customNaturalDesc: 'Ignores criticals that come only from beating the AC by 10 or more.',
    customWho: 'Whose rolls', customWhoDesc: 'Which rolls bring up the deck.',
    whoAll: 'Everyone', whoPlayers: 'Player characters only', whoEnemies: 'Enemies and NPCs only',
    hitDeck: 'Hit deck', fumbleDeck: 'Fumble deck', none: '(none)',
    showLog: 'Show in the log', showLogDesc: 'Records each drawn card in the Atlas log (the online table log, which players also see) and in Log da Mesa, if installed.', logNoTable: 'Atlas Decks: the Atlas log only works while the online table is open. The card was not recorded there.',
    editDecks: 'Change decks', editDecksDesc: 'Create, edit, import and export decks and cards.', openEditor: 'Open the editor',
    cmdDraw: 'Draw a card (critical hit or fumble)', cmdEditor: 'Open the deck editor', openMap: 'Atlas Decks: open an Atlas map.',
    autoOpened: '{who}: {kind}', saveFailed: 'Atlas Decks: could not save the state.',
  },
};
function t(key, vars) {
  let text = (AD_TEXT[AD_LANG] ?? AD_TEXT.pt)[key] ?? AD_TEXT.pt[key] ?? key;
  if (vars && typeof text === 'string') for (const [k, v] of Object.entries(vars)) text = text.split(`{${k}}`).join(String(v));
  return text;
}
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
    later(900, () => stage.classList.add('ad-flipped'));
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
const obsidian=require('obsidian');
const {Plugin, Modal, Notice, PluginSettingTab, Setting, setIcon}=obsidian;
/** O idioma do Obsidian: português se ele estiver em português; inglês nos outros. */
function obsidianLanguage(){
  let lang='';
  try{lang=typeof obsidian.getLanguage==='function'?obsidian.getLanguage():'';}catch(e){lang='';}
  if(!lang){try{lang=window.localStorage.getItem('language')||'';}catch(e){lang='';}}
  if(!lang){try{lang=window.moment?.locale?.()||'';}catch(e){lang='';}}
  return /^pt/i.test(lang)?'pt':'en';
}
const ATLAS_VIEW='atlas-vtt';
const SETTINGS_DEFAULTS={repeat:false,rules:'natural',custom:{hits:true,fumbles:true,natural:false,who:'all'},hitDeck:'',fumbleDeck:'',log:true};

/** O editor de baralhos numa janela do Obsidian. */
class DeckEditorModal extends Modal {
  constructor(plugin){super(plugin.app);this.plugin=plugin;}
  onOpen(){
    this.modalEl.addClass('ade-modal');
    this.titleEl.setText(t('editorTitle'));
    this.editor=mountDeckEditor(this.contentEl,{data:this.plugin.data,save:(decks)=>this.plugin.saveDecks(decks),confirm:(m)=>this.contentEl.ownerDocument.defaultView.confirm(m),exportDeck:(deck)=>downloadDeck(this.contentEl.ownerDocument,deck),close:()=>this.close()});
  }
  onClose(){if(this.editor?.isDirty())new Notice(t('unsaved'));this.contentEl.empty();this.plugin.settingTab?.display();}
}

/** Configurações: idioma, repetir cartas, regras para ativar, mostrar no log e alterar baralhos. */
class DecksSettingTab extends PluginSettingTab {
  constructor(app,plugin){super(app,plugin);this.plugin=plugin;}
  display(){
    const {containerEl:el}=this;const p=this.plugin;const s=p.settings;
    el.empty();
    el.createEl('h2',{text:'Atlas Decks'});
    new Setting(el).setName(t('repeat')).setDesc(t('repeatDesc')).addToggle(x=>x.setValue(s.repeat).onChange(v=>{s.repeat=v;p.changed();}));
    new Setting(el).setName(t('rules')).setDesc(t('rulesDesc')).addDropdown(d=>d.addOption('natural',t('ruleNatural')).addOption('custom',t('ruleCustom')).addOption('manual',t('ruleManual')).setValue(s.rules).onChange(v=>{s.rules=v;p.changed();this.display();}));
    if(s.rules==='natural')el.createEl('p',{cls:'ad-setting-help',text:t('ruleNaturalHelp')});
    if(s.rules==='manual')el.createEl('p',{cls:'ad-setting-help',text:t('ruleManualHelp')});
    if(s.rules==='custom'){
      const box=el.createDiv({cls:'ad-setting-custom'});
      new Setting(box).setName(t('customHits')).addToggle(x=>x.setValue(s.custom.hits).onChange(v=>{s.custom.hits=v;p.changed();}));
      new Setting(box).setName(t('customFumbles')).addToggle(x=>x.setValue(s.custom.fumbles).onChange(v=>{s.custom.fumbles=v;p.changed();}));
      new Setting(box).setName(t('customNatural')).setDesc(t('customNaturalDesc')).addToggle(x=>x.setValue(s.custom.natural).onChange(v=>{s.custom.natural=v;p.changed();}));
      new Setting(box).setName(t('customWho')).setDesc(t('customWhoDesc')).addDropdown(d=>d.addOption('all',t('whoAll')).addOption('players',t('whoPlayers')).addOption('enemies',t('whoEnemies')).setValue(s.custom.who).onChange(v=>{s.custom.who=v;p.changed();}));
    }
    if(s.rules!=='manual'){
      const deckChoice=(name,key,kind)=>new Setting(el).setName(name).addDropdown(d=>{d.addOption('',t('none'));for(const deck of p.data.decks)d.addOption(deck.id,deck.name);d.setValue(p.autoDeck(kind)?.id??'');d.onChange(v=>{s[key]=v;p.changed();});});
      deckChoice(t('hitDeck'),'hitDeck','hit');
      deckChoice(t('fumbleDeck'),'fumbleDeck','fumble');
    }
    new Setting(el).setName(t('showLog')).setDesc(t('showLogDesc')).addToggle(x=>x.setValue(s.log).onChange(v=>{s.log=v;p.changed();}));
    new Setting(el).setName(t('editDecks')).setDesc(t('editDecksDesc')).addButton(b=>b.setButtonText(t('openEditor')).setCta().onClick(()=>p.openEditor()));
  }
}

/** 0.4: botão na bandeja, mesa sobre o mapa, editor, configurações e abertura automática pelas rolagens. */
class AtlasDecksPlugin extends Plugin {
  async onload(){
    const saved=await this.loadData();
    this.data=DeckEngine.create(DEFAULT_DECKS,saved);
    this.settings={...SETTINGS_DEFAULTS,...(saved?.settings??{}),custom:{...SETTINGS_DEFAULTS.custom,...(saved?.settings?.custom??{})}};
    delete this.settings.lang;
    if(this.settings.rules==='paizo')this.settings.rules='natural';
    AD_LANG=obsidianLanguage();
    this.queue=Promise.resolve();
    this.atlasButtons=new Map();
    this.buses=new Map();
    this.settingTab=new DecksSettingTab(this.app,this);
    this.addSettingTab(this.settingTab);
    this.addCommand({id:'open-decks',name:t('cmdDraw'),callback:()=>this.openFromCommand()});
    this.addCommand({id:'edit-decks',name:t('cmdEditor'),callback:()=>this.openEditor()});
    this.app.workspace.onLayoutReady(()=>{
      for(const leaf of this.app.workspace.getLeavesOfType('atlas-decks-view'))leaf.detach();
      this.syncAtlas();
      this.registerEvent(this.app.workspace.on('layout-change',()=>this.syncAtlas()));
    });
  }
  host(map){
    return {
      data:this.data,
      changed:()=>this.changed(),
      notice:(m)=>new Notice(m),
      confirm:(m)=>map.ownerDocument.defaultView.confirm(m),
      exportDeck:(deck)=>downloadDeck(map.ownerDocument,deck),
      stage:(deck,opts={})=>openDeckStage(map,deck,this.host(map),opts),
      draw:(deck)=>this.draw(deck),
      repeat:()=>this.settings.repeat,
      drawn:(deck,entry)=>this.log(deck,entry),
      settings:()=>this.openSettings(),
    };
  }
  /** Puxa uma carta. Com "Repetir cartas", o baralho nunca acaba: quando todas saíram, embaralha de novo. */
  draw(deck){
    if(this.settings.repeat&&!this.data.states[deck.id].remaining.length)this.data.states[deck.id]=DeckEngine.fresh(deck);
    const state=this.data.states[deck.id];
    const entry=DeckEngine.draw(deck,state);
    if(entry&&this.settings.repeat&&!state.remaining.length){
      // As cartas que saíram ficam no descarte para serem revistas; a pilha volta inteira, embaralhada.
      const fresh=DeckEngine.fresh(deck);
      state.remaining=fresh.remaining;
      state.discard=[];
    }
    return entry;
  }
  openSettings(){
    const setting=this.app.setting;
    if(!setting)return;
    setting.open();
    setting.openTabById?.(this.manifest.id);
  }
  openEditor(){new DeckEditorModal(this).open();}
  /** Grava os baralhos do editor: quem teve cartas mudadas é reembaralhado (o motor recusa um estado que não bate). */
  saveDecks(decks){
    const old=this.data.states;
    this.data.decks=decks;
    this.data.states={};
    for(const d of decks)this.data.states[d.id]=DeckEngine.restore(d,old[d.id]);
    if(!decks.some(d=>d.id===this.data.active))this.data.active=decks[0].id;
    this.changed();
  }
  /** Escreve a carta no log do Atlas (o da mesa online) e, se estiver instalado, no Log da Mesa. */
  log(deck,entry){
    if(!this.settings.log)return;
    let card;
    try{card=deck.cards.find(c=>c.id===entry.cardId);}catch(e){card=null;}
    if(!card)return;
    const clean=s=>String(s??'').replace(/\[\[|\]\]/g,'').trim();
    const lines=deck.categories.map(c=>`${clean(c.name)}: ${clean(card.effects[c.id]?.title)} — ${clean(card.effects[c.id]?.text)}`);
    const atlas=`🃏 ${clean(deck.name)}\n${lines.join('\n')}`.slice(0,1990);
    try{
      const chat=this.app.plugins?.plugins?.['atlas-vtt']?.tableChat;
      if(chat&&typeof chat.post==='function'){
        Promise.resolve(chat.post({text:atlas})).then(r=>{
          if(r&&r.ok===false&&r.reason==='no-table'&&!this.warnedNoTable){this.warnedNoTable=true;new Notice(t('logNoTable'));}
          else if(r&&r.ok===false)console.warn('Atlas Decks: o log do Atlas recusou a carta:',r.reason);
        }).catch(e=>console.error('Atlas Decks: log do Atlas',e));
      }
    }catch(e){console.error('Atlas Decks: log do Atlas',e);}
    try{this.app.plugins?.plugins?.['log-da-mesa']?.api?.add({kind:'action',who:deck.name,text:lines.join(' | ')});}catch(e){console.error('Atlas Decks: Log da Mesa',e);}
  }
  /** O baralho de acertos ou de falhas: o escolhido nas configurações, ou o primeiro desse tipo. */
  autoDeck(kind){
    const chosen=this.data.decks.find(d=>d.id===(kind==='hit'?this.settings.hitDeck:this.settings.fumbleDeck));
    return chosen??this.data.decks.find(d=>deckKind(d)===kind)??null;
  }
  openFromCommand(){
    const all=[...this.atlasButtons.entries()];
    const found=all.find(([map])=>map.offsetParent!==null)??all[0];
    if(!found)return void new Notice(t('openMap'));
    const [map,tool]=found;
    openDeckPicker(tool.button,this.host(map));
  }
  syncAtlas(){
    const visible=new Set();
    const liveBuses=new Set();
    for(const leaf of this.app.workspace.getLeavesOfType(ATLAS_VIEW)){
      const view=leaf.view;
      const map=view?.containerEl;
      if(!map)continue;
      visible.add(map);
      // As rolagens do mapa: para abrir o baralho sozinho nos críticos.
      const bus=typeof view?.serviceManager?.getEventBus==='function'?view.serviceManager.getEventBus():null;
      if(bus&&typeof bus.on==='function'&&typeof bus.off==='function'){
        liveBuses.add(bus);
        if(!this.buses.has(bus)){
          const heard=(value)=>{try{this.onRoll(value,view,map);}catch(e){console.error('Atlas Decks: rolagem',e);}};
          bus.on('dice-rolled',heard);
          this.buses.set(bus,()=>bus.off('dice-rolled',heard));
        }
      }
      if(this.atlasButtons.has(map))continue;
      const doc=map.ownerDocument;
      const item=doc.createElement('div');
      item.className='atlas-tool-button ad-atlas-tool';
      const button=doc.createElement('button');
      button.type='button';
      button.className='btn btn--toolbar btn--icon clickable-icon';
      button.setAttribute('aria-label',t('deckTitle'));
      button.setAttribute('title',t('deckTitle'));
      setIcon(button,'layers');
      button.addEventListener('click',(event)=>{
        event.stopPropagation();
        if(doc.querySelector('.ad-picker'))return void closeDeckPicker(doc);
        openDeckPicker(button,this.host(map));
      });
      item.append(button);
      const place=()=>{
        const end=map.querySelector('.atlas-main-toolbar > .atlas-toolbar-end');
        if(end&&item.parentElement!==end)end.prepend(item);
      };
      const Observer=doc.defaultView?.MutationObserver??MutationObserver;
      const observer=new Observer(place);
      observer.observe(map,{childList:true,subtree:true});
      this.atlasButtons.set(map,{item,button,observer});
      place();
    }
    for(const [map,tool] of this.atlasButtons){
      if(visible.has(map))continue;
      tool.observer.disconnect();
      tool.item.remove();
      this.atlasButtons.delete(map);
    }
    for(const [bus,off] of this.buses)if(!liveBuses.has(bus)){off();this.buses.delete(bus);}
  }
  /** Uma rolagem do mapa: se foi um ataque com crítico (pelas regras escolhidas), o baralho abre sobre o mapa. */
  onRoll(value,view,map){
    const kind=criticalOf(value,this.settings,(id)=>view?.atlasStore?.getState?.()?.objects?.tokens?.[id]);
    if(!kind)return;
    const deck=this.autoDeck(kind);
    if(!deck)return;
    // Espera os dados assentarem na tela antes de cobrir o mapa.
    map.ownerDocument.defaultView.setTimeout(()=>openDeckStage(map,deck,this.host(map)),1200);
  }
  stopAtlas(){
    for(const [map,tool] of this.atlasButtons){
      tool.observer.disconnect();
      tool.item.remove();
      for(const stage of map.querySelectorAll('.ad-stage'))stage.remove();
      closeDeckPicker(map.ownerDocument);
    }
    this.atlasButtons.clear();
    for(const off of this.buses.values())off();
    this.buses.clear();
  }
  changed(){const snapshot=JSON.parse(JSON.stringify({...this.data,settings:this.settings}));this.queue=this.queue.catch(()=>{}).then(()=>this.saveData(snapshot)).catch(e=>{console.error('Atlas Decks: falha ao salvar',e);new Notice(t('saveFailed'));});}
  onunload(){this.stopAtlas();}
}
module.exports=AtlasDecksPlugin;
