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
