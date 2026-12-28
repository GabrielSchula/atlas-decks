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
/* Baralhos padrão (decks/*.json, CC0), um conjunto por idioma. */
const DEFAULT_DECK_SETS = {"en":[{"schemaVersion":1,"id":"critical-hits-en","name":"Critical Hits","subtitle":"Open critical hit deck for PF2e (CC0)","theme":"gold","categories":[{"id":"bludgeoning","name":"Bludgeoning"},{"id":"piercing","name":"Piercing"},{"id":"slashing","name":"Slashing"},{"id":"magic","name":"Bomb or Spell"}],"cards":[{"id":"h01","effects":{"bludgeoning":{"title":"Ringing Blow","text":"The target is stunned 1."},"piercing":{"title":"Pinned Nerve","text":"The target is clumsy 1 until the end of its next turn."},"slashing":{"title":"Shallow Gash","text":"The target takes 1d6 persistent bleed damage."},"magic":{"title":"Arcane Static","text":"The target is stupefied 1 until the end of its next turn."}}},{"id":"h02","effects":{"bludgeoning":{"title":"Knocked Flat","text":"The target is knocked prone."},"piercing":{"title":"Through the Gap","text":"The target is off-guard until the end of its next turn."},"slashing":{"title":"Hamstrung","text":"The target takes a –10-foot status penalty to its Speeds for 1 minute."},"magic":{"title":"Blinding Flash","text":"The target is dazzled until the end of its next turn."}}},{"id":"h03","effects":{"bludgeoning":{"title":"Rib Cracker","text":"The target is enfeebled 1 for 1 minute."},"piercing":{"title":"Lodged Point","text":"The target takes 1d6 persistent bleed damage. It can't end it while the weapon or ammunition stays lodged; removing it takes an Interact action."},"slashing":{"title":"Open Wound","text":"The target takes 1 persistent bleed damage per weapon damage die."},"magic":{"title":"Lingering Energy","text":"The target takes 1d6 persistent damage of the attack's damage type."}}},{"id":"h04","effects":{"bludgeoning":{"title":"Thrown Back","text":"The target is pushed 10 feet directly away from you."},"piercing":{"title":"Pinned in Place","text":"The target is immobilized until the end of its next turn."},"slashing":{"title":"Sword Arm","text":"The target drops one held item of your choice in its space."},"magic":{"title":"Ears Ringing","text":"The target is deafened for 1 minute."}}},{"id":"h05","effects":{"bludgeoning":{"title":"Wind Knocked Out","text":"The target is slowed 1 until the end of its next turn."},"piercing":{"title":"Punctured Lung","text":"The target is sickened 1 and can't speak above a whisper until it is no longer sickened."},"slashing":{"title":"Crimson Spray","text":"The target takes 1d8 persistent bleed damage."},"magic":{"title":"Mind Shock","text":"The target is stupefied 2 until the end of its next turn."}}},{"id":"h06","effects":{"bludgeoning":{"title":"Dented Armor","text":"The target takes a –1 circumstance penalty to AC until it spends 1 minute fixing its armor."},"piercing":{"title":"Joint Shot","text":"The target is clumsy 2 until the end of its next turn."},"slashing":{"title":"Strap Cut","text":"The target's armor slips: it is off-guard until it spends an Interact action to fix it."},"magic":{"title":"Seared Flesh","text":"The target can't regain Hit Points until the end of its next turn."}}},{"id":"h07","effects":{"bludgeoning":{"title":"Skull Rattler","text":"The target must succeed at a Fortitude save (your class or spell DC) or be stunned 2 (stunned 1 on a success)."},"piercing":{"title":"Eye Shot","text":"The target must succeed at a Reflex save (your class or spell DC) or be blinded until the end of its next turn (dazzled on a success)."},"slashing":{"title":"Brow Cut","text":"Blood runs into the target's eyes: it is dazzled until it spends an Interact action to wipe them."},"magic":{"title":"Overwhelmed Senses","text":"The target is dazzled and deafened until the end of its next turn."}}},{"id":"h08","effects":{"bludgeoning":{"title":"Bell Rung","text":"The target is off-guard and can't use reactions until the start of its next turn."},"piercing":{"title":"Deep Puncture","text":"The attack deals 1 extra weapon damage die."},"slashing":{"title":"Clean Slice","text":"The attack deals 1 extra weapon damage die."},"magic":{"title":"Surging Power","text":"The attack deals 1 extra damage die of the same type."}}},{"id":"h09","effects":{"bludgeoning":{"title":"Broken Fingers","text":"The target is enfeebled 1 and takes a –2 circumstance penalty to attack rolls with its hands for 1 minute."},"piercing":{"title":"Through the Hand","text":"The target drops one held item of your choice and is enfeebled 1 until the end of its next turn."},"slashing":{"title":"Severed Tendon","text":"The target is clumsy 1 for 1 minute."},"magic":{"title":"Numbing Charge","text":"The target is clumsy 1 and enfeebled 1 until the end of its next turn."}}},{"id":"h10","effects":{"bludgeoning":{"title":"Spun Around","text":"The target is off-guard until the end of its next turn."},"piercing":{"title":"Nicked Artery","text":"The target takes 2d6 persistent bleed damage."},"slashing":{"title":"Off Balance","text":"The target is off-guard until the end of its next turn."},"magic":{"title":"Disrupted Focus","text":"Until the end of its next turn, the target must succeed at a DC 5 flat check to Cast a Spell or the spell is lost."}}},{"id":"h11","effects":{"bludgeoning":{"title":"Shattered Shield","text":"If the target is holding a shield, the shield takes your attack's damage (Hardness applies). Otherwise, it's off-guard until the end of its next turn."},"piercing":{"title":"Pinned to the Ground","text":"If the target is prone, it is immobilized until it Escapes (your class or spell DC). Otherwise, it is knocked prone."},"slashing":{"title":"Cleaving Follow-Through","text":"Make a Strike with the same weapon against another enemy adjacent to the target, if any. This doesn't count toward your multiple attack penalty."},"magic":{"title":"Arc of Power","text":"Another creature of your choice within 10 feet of the target takes damage equal to half the attack's damage."}}},{"id":"h12","effects":{"bludgeoning":{"title":"Teeth Loosened","text":"The target is sickened 1 and can't speak clearly until the end of its next turn, so it can't use auditory or linguistic actions."},"piercing":{"title":"Pierced Throat","text":"Until the end of its next turn, the target must succeed at a DC 5 flat check to use a linguistic action or to Cast a Spell with verbal components."},"slashing":{"title":"Throat Nick","text":"The target takes 1d6 persistent bleed damage and can only whisper while it bleeds."},"magic":{"title":"Silenced","text":"The target can't speak until the end of its next turn."}}},{"id":"h13","effects":{"bludgeoning":{"title":"Concussion","text":"The target is stupefied 1 for 1 minute."},"piercing":{"title":"Gut Shot","text":"The target is sickened 2."},"slashing":{"title":"Gutted","text":"The target takes 1d6 persistent bleed damage and is sickened 1."},"magic":{"title":"Nauseating Burst","text":"The target is sickened 1 and slowed 1 until the end of its next turn."}}},{"id":"h14","effects":{"bludgeoning":{"title":"Sent Sprawling","text":"The target is pushed 5 feet away from you and knocked prone."},"piercing":{"title":"Kneecapped","text":"The target is knocked prone and takes a –5-foot circumstance penalty to its Speeds for 1 minute."},"slashing":{"title":"Leg Wound","text":"The target takes a –10-foot circumstance penalty to its Speeds until it receives healing."},"magic":{"title":"Knocked Down","text":"The target is knocked prone."}}},{"id":"h15","effects":{"bludgeoning":{"title":"Crushing Impact","text":"Triple the weapon's damage dice instead of doubling them."},"piercing":{"title":"Vital Point","text":"Triple the weapon's damage dice instead of doubling them."},"slashing":{"title":"Mortal Cut","text":"Triple the weapon's damage dice instead of doubling them."},"magic":{"title":"Overcharged","text":"Triple the spell's or bomb's damage dice instead of doubling them."}}},{"id":"h16","effects":{"bludgeoning":{"title":"Reeling","text":"The target is slowed 1 until the end of its next turn."},"piercing":{"title":"Shoulder Shot","text":"The target takes a –2 circumstance penalty to attack rolls until the end of its next turn."},"slashing":{"title":"Arm Slash","text":"The target is enfeebled 1 until the end of its next turn."},"magic":{"title":"Shaken Resolve","text":"The target is frightened 1."}}},{"id":"h17","effects":{"bludgeoning":{"title":"Bone Bruise","text":"The target is drained 1."},"piercing":{"title":"Bleeding Out","text":"The target takes 1d6 persistent bleed damage. The DC to end it is 20 instead of 15."},"slashing":{"title":"Lost Blood","text":"The target is drained 1."},"magic":{"title":"Life Leech","text":"The target is drained 1, and you gain temporary Hit Points equal to your level for 1 minute."}}},{"id":"h18","effects":{"bludgeoning":{"title":"Guard Smashed","text":"The target is off-guard to your next attack before the end of your next turn."},"piercing":{"title":"Exposed Weakness","text":"Your allies' next attack against the target before the end of your next turn gains a +2 circumstance bonus."},"slashing":{"title":"Opening Made","text":"The target is off-guard to your allies until the start of your next turn."},"magic":{"title":"Marked by Magic","text":"The target glows: it can't be concealed or invisible and gains no benefit from those until the end of its next turn."}}},{"id":"h19","effects":{"bludgeoning":{"title":"Staggered","text":"The target loses 1 action on its next turn (it is stunned 1)."},"piercing":{"title":"Pain Lance","text":"The target is frightened 1 and can't reduce its frightened value below 1 until the end of its next turn."},"slashing":{"title":"Fearsome Wound","text":"The target is frightened 2."},"magic":{"title":"Terrifying Display","text":"The target and each enemy within 10 feet of it that saw the attack are frightened 1."}}},{"id":"h20","effects":{"bludgeoning":{"title":"Ground Into the Dirt","text":"The target is knocked prone and can't Stand until the end of its next turn unless it succeeds at an Athletics check (your class or spell DC)."},"piercing":{"title":"Nailed to the Wall","text":"If the target is adjacent to a wall or large object, it is immobilized until it Escapes (your class or spell DC). Otherwise, it is off-guard until the end of its next turn."},"slashing":{"title":"Back Cut","text":"The target is off-guard and takes 1d4 persistent bleed damage."},"magic":{"title":"Gravity Surge","text":"The target is knocked prone and pushed 5 feet away from you."}}},{"id":"h21","effects":{"bludgeoning":{"title":"Dazed","text":"The target is stupefied 1 and off-guard until the end of its next turn."},"piercing":{"title":"Quivering Shaft","text":"The target takes 1d4 persistent bleed damage and is clumsy 1 while the bleeding lasts."},"slashing":{"title":"Finger Off","text":"The target is clumsy 1 until it receives healing and takes a –1 circumstance penalty to Thievery checks."},"magic":{"title":"Jinxed","text":"The target takes a –1 status penalty to saving throws for 1 minute."}}},{"id":"h22","effects":{"bludgeoning":{"title":"Battered","text":"The target is fatigued until it rests for 10 minutes."},"piercing":{"title":"Lingering Ache","text":"The target is enfeebled 1 until it receives healing."},"slashing":{"title":"Exhausting Wound","text":"The target is fatigued until it receives healing."},"magic":{"title":"Draining Touch","text":"The target is enfeebled 1 and drained 1."}}},{"id":"h23","effects":{"bludgeoning":{"title":"Weapon Knocked Away","text":"The target drops one held weapon, which lands 10 feet away in a direction you choose."},"piercing":{"title":"Wrist Shot","text":"The target drops one held item of your choice."},"slashing":{"title":"Disarming Cut","text":"The target drops one held weapon, and takes 1d4 persistent bleed damage."},"magic":{"title":"Hot Metal","text":"The target drops one held metal item unless it takes 1d6 fire damage to keep holding it."}}},{"id":"h24","effects":{"bludgeoning":{"title":"Heavy Hand","text":"The target is slowed 1 for 1 round and enfeebled 1 until the end of its next turn."},"piercing":{"title":"Skewered","text":"The target is immobilized and off-guard until the end of its next turn, as long as you keep holding the weapon. If you let go, the effect ends."},"slashing":{"title":"Ragged Wound","text":"The target takes 1d6 persistent bleed damage and is off-guard until the end of its next turn."},"magic":{"title":"Clinging Flames","text":"The target takes 2d6 persistent fire damage, or persistent damage of the attack's type if it isn't fire."}}},{"id":"h25","effects":{"bludgeoning":{"title":"Crushed Throat","text":"The target is sickened 1 and must succeed at a Fortitude save (your class or spell DC) or be unable to breathe or speak until the end of its next turn."},"piercing":{"title":"Heart Strike","text":"If this attack doesn't reduce the target to 0 Hit Points, it takes 2d6 persistent bleed damage. A creature without a heart takes 1d6 extra damage instead."},"slashing":{"title":"Deep Laceration","text":"The target takes 2d6 persistent bleed damage."},"magic":{"title":"Soul Scorch","text":"The target is drained 1 and stupefied 1 for 1 minute."}}},{"id":"h26","effects":{"bludgeoning":{"title":"Thunderclap","text":"The target and each creature adjacent to it are deafened until the end of the target's next turn."},"piercing":{"title":"Ricochet","text":"Another creature of your choice within 15 feet of the target takes damage equal to the weapon's damage dice (not doubled)."},"slashing":{"title":"Whirling Edge","text":"Each enemy adjacent to you other than the target takes damage equal to your Strength modifier."},"magic":{"title":"Chain Reaction","text":"One other creature within 10 feet of the target takes damage equal to the spell's or bomb's damage dice (not doubled) of the same type."}}},{"id":"h27","effects":{"bludgeoning":{"title":"Jaw Breaker","text":"The target is stunned 1 and can't speak until it receives healing."},"piercing":{"title":"Cheek Pierced","text":"The target is sickened 1 and takes a –2 circumstance penalty to Deception, Diplomacy and Performance checks until it receives healing."},"slashing":{"title":"Ear Clipped","text":"The target takes 1d4 persistent bleed damage and a –2 status penalty to Perception checks based on hearing until it receives healing."},"magic":{"title":"Withering Bolt","text":"The target is enfeebled 2 until the end of its next turn."}}},{"id":"h28","effects":{"bludgeoning":{"title":"Off Its Feet","text":"The target is pushed 5 feet and knocked prone. If it hits a wall or creature, it takes 1d6 bludgeoning damage."},"piercing":{"title":"Foot Pinned","text":"The target is immobilized until it uses an Interact action to free itself."},"slashing":{"title":"Ankle Slash","text":"The target takes a –10-foot circumstance penalty to its Speeds until the end of its next turn and 1d4 persistent bleed damage."},"magic":{"title":"Frozen Limbs","text":"The target is slowed 1 until the end of its next turn and takes a –10-foot status penalty to its Speeds for 1 minute."}}},{"id":"h29","effects":{"bludgeoning":{"title":"Rattled","text":"The target takes a –2 status penalty to Will saves until the end of its next turn."},"piercing":{"title":"Distracting Pain","text":"The target takes a –2 status penalty to Perception and Will saves until the end of its next turn."},"slashing":{"title":"Stinging Cut","text":"The target takes a –2 circumstance penalty to its next attack roll before the end of its next turn."},"magic":{"title":"Mind Fog","text":"The target is confused until the end of its next turn unless it succeeds at a Will save (your class or spell DC)."}}},{"id":"h30","effects":{"bludgeoning":{"title":"Hammered Flat","text":"The target is knocked prone and stunned 1."},"piercing":{"title":"Two Holes","text":"The attack deals 1d6 extra precision damage, and the target takes 1d4 persistent bleed damage."},"slashing":{"title":"Flesh Wound","text":"The target takes 1d4 persistent bleed damage."},"magic":{"title":"Static Cling","text":"The target takes 1d6 persistent electricity damage and is clumsy 1 while it lasts."}}},{"id":"h31","effects":{"bludgeoning":{"title":"Bruised Ego","text":"The target is frightened 1 and takes a –1 circumstance penalty to attack rolls against you until the end of its next turn."},"piercing":{"title":"Taunting Wound","text":"On its next turn, the target takes a –2 circumstance penalty to attack rolls against creatures other than you."},"slashing":{"title":"Humiliating Slash","text":"The target is frightened 1, and you can attempt to Demoralize it as a free action."},"magic":{"title":"Sapping Hex","text":"The target is clumsy 1, enfeebled 1 and stupefied 1 until the end of its next turn."}}},{"id":"h32","effects":{"bludgeoning":{"title":"Knee Smash","text":"The target is knocked prone and takes a –10-foot circumstance penalty to its Speeds until it receives healing."},"piercing":{"title":"Pinned Foot","text":"The target takes a –15-foot circumstance penalty to its Speeds until the end of its next turn."},"slashing":{"title":"Crippling Cut","text":"The target is clumsy 1 and takes a –10-foot circumstance penalty to its Speeds for 1 minute."},"magic":{"title":"Rooted","text":"The target is immobilized until the end of its next turn."}}},{"id":"h33","effects":{"bludgeoning":{"title":"Knockout Blow","text":"The target must succeed at a Fortitude save (your class or spell DC) or fall unconscious for 1 round (it wakes if it takes damage). On a success, it is stunned 1."},"piercing":{"title":"Pierced Eye","text":"The target must succeed at a Fortitude save (your class or spell DC) or be blinded until it receives healing (dazzled for 1 minute on a success)."},"slashing":{"title":"Hand Off","text":"The target must succeed at a Fortitude save (your class or spell DC) or lose the use of one hand until it receives healing; it drops what that hand held. On a success, it drops one held item."},"magic":{"title":"Petrifying Touch","text":"The target is slowed 1 for 1 minute unless it succeeds at a Fortitude save (your class or spell DC) (slowed 1 until the end of its next turn on a success)."}}},{"id":"h34","effects":{"bludgeoning":{"title":"Tumbling Hit","text":"The target is pushed 10 feet away from you and knocked prone."},"piercing":{"title":"Spinning Shot","text":"The target is turned around: it is off-guard to all creatures until the start of its next turn."},"slashing":{"title":"Pommel Follow-Up","text":"Make a Strike against the target with the weapon's pommel or an unarmed attack, which doesn't count toward your multiple attack penalty."},"magic":{"title":"Repulsion","text":"The target is pushed 15 feet away from you."}}},{"id":"h35","effects":{"bludgeoning":{"title":"Breathless","text":"The target can't speak or hold its breath until the end of its next turn, and it is slowed 1 for 1 round."},"piercing":{"title":"Lung Shot","text":"The target is fatigued and can't hold its breath until it receives healing."},"slashing":{"title":"Chest Wound","text":"The target takes 1d8 persistent bleed damage and is fatigued while it lasts."},"magic":{"title":"Suffocating Smoke","text":"The target is sickened 1 and dazzled until the end of its next turn."}}},{"id":"h36","effects":{"bludgeoning":{"title":"Stunning Strike","text":"The target is stunned 2."},"piercing":{"title":"Paralyzing Nerve","text":"The target is slowed 1 for 1 minute."},"slashing":{"title":"Spinal Cut","text":"The target is slowed 1 until the end of its next turn and clumsy 1 for 1 minute."},"magic":{"title":"Time Hiccup","text":"The target is slowed 1 for 1 minute unless it succeeds at a Will save (your class or spell DC) (slowed 1 until the end of its next turn on a success)."}}},{"id":"h37","effects":{"bludgeoning":{"title":"Broken Nose","text":"The target is dazzled until the end of its next turn and sickened 1."},"piercing":{"title":"Grazing Shot","text":"The attack deals 1d6 extra precision damage."},"slashing":{"title":"Scalp Wound","text":"The target takes 1d6 persistent bleed damage and is dazzled while it lasts."},"magic":{"title":"Afterimage","text":"The target is dazzled for 1 minute."}}},{"id":"h38","effects":{"bludgeoning":{"title":"Pulped","text":"The target takes 1d6 extra bludgeoning damage and is off-guard until the end of its next turn."},"piercing":{"title":"Impaled","text":"The target takes 2d6 persistent bleed damage and is immobilized while you keep hold of the weapon."},"slashing":{"title":"Flayed","text":"The target takes 1d6 persistent bleed damage and is enfeebled 1 while it lasts."},"magic":{"title":"Corrosive Splash","text":"The target takes 1d6 persistent acid damage and a –1 circumstance penalty to AC until its armor is repaired."}}},{"id":"h39","effects":{"bludgeoning":{"title":"Shield Arm","text":"The target can't Raise a Shield until the end of its next turn and is enfeebled 1 for 1 round."},"piercing":{"title":"Gap in the Armor","text":"The target takes a –2 circumstance penalty to AC until the end of its next turn."},"slashing":{"title":"Sundered Gear","text":"One item the target wears or holds (your choice) takes damage equal to the attack's damage; Hardness applies."},"magic":{"title":"Rust and Rot","text":"The target's armor or a held metal item takes 2d6 damage, ignoring Hardness."}}},{"id":"h40","effects":{"bludgeoning":{"title":"Dizzying Blow","text":"The target is off-guard until the end of its next turn, and each time it Strides, it must succeed at a DC 5 flat check or fall prone."},"piercing":{"title":"Inner Ear","text":"The target is clumsy 1 and off-guard until the end of its next turn."},"slashing":{"title":"Lost Footing","text":"The target is knocked prone."},"magic":{"title":"Disorienting Burst","text":"The target is confused until the start of its next turn."}}},{"id":"h41","effects":{"bludgeoning":{"title":"Cracked Skull","text":"The target is stupefied 2 for 1 minute."},"piercing":{"title":"Brain Shot","text":"The target is stupefied 1 and stunned 1."},"slashing":{"title":"Head Wound","text":"The target takes 1d6 persistent bleed damage and is stupefied 1 while it lasts."},"magic":{"title":"Psychic Backlash","text":"The target takes 1d6 mental damage at the start of each of its turns for 1 minute; a successful Will save (your class or spell DC) at the end of its turn ends the effect."}}},{"id":"h42","effects":{"bludgeoning":{"title":"Momentum","text":"You can Stride or Step as a free action, as long as you end adjacent to the target."},"piercing":{"title":"Quick Reload","text":"You can Interact to reload or draw a weapon as a free action."},"slashing":{"title":"Flowing Strike","text":"Your next Strike this turn takes a multiple attack penalty one step lower."},"magic":{"title":"Arcane Echo","text":"You gain a +1 status bonus to your next spell attack roll or spell DC before the end of your next turn."}}},{"id":"h43","effects":{"bludgeoning":{"title":"Shatter Bones","text":"The target is enfeebled 2 until it receives healing."},"piercing":{"title":"Organ Hit","text":"The target is sickened 1 and takes 1d6 persistent bleed damage. It can't reduce sickened while bleeding."},"slashing":{"title":"Severed Muscle","text":"The target is enfeebled 1 and clumsy 1 until it receives healing."},"magic":{"title":"Withered Limb","text":"The target is enfeebled 2 for 1 minute."}}},{"id":"h44","effects":{"bludgeoning":{"title":"Flattened","text":"The target is knocked prone and off-guard, and it takes 1d6 extra bludgeoning damage if it is Small or smaller."},"piercing":{"title":"Pinning Shot","text":"The target can't move away from you on its next turn without first using an Interact action."},"slashing":{"title":"Cut Off","text":"The target can't use move actions to move away from you until the end of its next turn."},"magic":{"title":"Binding Light","text":"The target is grabbed by magical force until the end of its next turn (Escape DC: your class or spell DC)."}}},{"id":"h45","effects":{"bludgeoning":{"title":"Echoing Blow","text":"Until the end of its next turn, the target takes 1d6 bludgeoning damage each time it uses a manipulate action."},"piercing":{"title":"Splinter","text":"The target takes 1d4 persistent bleed damage that also deals 1d4 piercing damage whenever it Strides."},"slashing":{"title":"Bleeding Freely","text":"The target takes 1d6 persistent bleed damage, and healing it receives is reduced by 5 while the bleeding lasts."},"magic":{"title":"Mana Burn","text":"If the target can cast spells, it takes damage equal to twice the rank of its highest-rank spell slot or spell; otherwise, it's stupefied 1 until the end of its next turn."}}},{"id":"h46","effects":{"bludgeoning":{"title":"Unbalanced","text":"The target is off-guard and takes a –2 circumstance penalty to Reflex saves until the end of its next turn."},"piercing":{"title":"Pain Spike","text":"The target is stunned 1."},"slashing":{"title":"Twisting Blade","text":"The attack deals 1d6 extra damage, and the target is clumsy 1 until the end of its next turn."},"magic":{"title":"Dispelling Strike","text":"One spell effect on the target with a duration (your choice) ends unless its rank is higher than half your level rounded up."}}},{"id":"h47","effects":{"bludgeoning":{"title":"Wicked Wallop","text":"The attack deals 2d6 extra bludgeoning damage."},"piercing":{"title":"Perfect Shot","text":"The attack deals 2d6 extra precision damage."},"slashing":{"title":"Brutal Hew","text":"The attack deals 2d6 extra slashing damage."},"magic":{"title":"Amplified","text":"The attack deals 2d6 extra damage of the same type."}}},{"id":"h48","effects":{"bludgeoning":{"title":"Head Ringer","text":"The target is deafened and stupefied 1 until the end of its next turn."},"piercing":{"title":"Arrow in the Knee","text":"The target takes a –10-foot circumstance penalty to its Speeds until the weapon or ammunition is removed with an Interact action."},"slashing":{"title":"Hilt Deep","text":"The target is off-guard and takes 1d6 persistent bleed damage."},"magic":{"title":"Flashbang","text":"The target is blinded until the start of its next turn and deafened until the end of its next turn."}}},{"id":"h49","effects":{"bludgeoning":{"title":"Bone Crusher","text":"The target must succeed at a Fortitude save (your class or spell DC) or be enfeebled 2 and slowed 1 until it receives healing (enfeebled 1 for 1 minute on a success)."},"piercing":{"title":"Fatal Point","text":"If the target has 10 Hit Points or fewer per level after this attack, it must succeed at a Fortitude save (your class or spell DC) or die. On a success, it is stunned 1."},"slashing":{"title":"Beheading","text":"If the target has a head and 10 Hit Points or fewer per level after this attack, it must succeed at a Fortitude save (your class or spell DC) or die. On a success, it takes 2d6 persistent bleed damage."},"magic":{"title":"Disintegrating Strike","text":"If this attack reduces the target to 0 Hit Points, it is reduced to ash. Otherwise, it is drained 2."}}},{"id":"h50","effects":{"bludgeoning":{"title":"Earthshaker","text":"The target and each creature adjacent to it must succeed at a Reflex save (your class or spell DC) or fall prone."},"piercing":{"title":"Through and Through","text":"The attack also hits a creature directly behind the target in a line, which takes the weapon's damage dice (not doubled)."},"slashing":{"title":"Sweeping Cut","text":"Each enemy adjacent to the target takes damage equal to the weapon's damage dice (not doubled)."},"magic":{"title":"Spreading Energy","text":"Each creature adjacent to the target takes damage equal to the number of damage dice of the attack, of the same type."}}},{"id":"h51","effects":{"bludgeoning":{"title":"Unsteady","text":"The target is off-guard until the end of its next turn."},"piercing":{"title":"Sting","text":"The target takes 1d4 persistent bleed damage."},"slashing":{"title":"Nick","text":"The target takes 1d4 persistent bleed damage."},"magic":{"title":"Spark","text":"The target takes 1d4 persistent damage of the attack's type."}}},{"id":"h52","effects":{"bludgeoning":{"title":"Legendary Smash","text":"The target is stunned 1, knocked prone and pushed 10 feet away from you."},"piercing":{"title":"Legendary Shot","text":"Triple the weapon's damage dice instead of doubling them, and the target takes 1d6 persistent bleed damage."},"slashing":{"title":"Legendary Cut","text":"Triple the weapon's damage dice instead of doubling them, and the target is off-guard until the end of its next turn."},"magic":{"title":"Legendary Blast","text":"Triple the damage dice instead of doubling them, and the target is dazzled until the end of its next turn."}}}]},{"schemaVersion":1,"id":"critical-fumbles-en","name":"Critical Fumbles","subtitle":"Open critical fumble deck for PF2e (CC0)","theme":"red","categories":[{"id":"melee","name":"Melee"},{"id":"ranged","name":"Ranged"},{"id":"unarmed","name":"Unarmed"},{"id":"magic","name":"Spell"}],"cards":[{"id":"f01","effects":{"melee":{"title":"Butterfingers","text":"You drop the weapon you attacked with in your space."},"ranged":{"title":"Dropped Ammunition","text":"You drop your ammunition: your next reload with this weapon takes an extra Interact action."},"unarmed":{"title":"Stubbed Fingers","text":"You take 1d4 bludgeoning damage and are enfeebled 1 until the end of your next turn."},"magic":{"title":"Fizzle","text":"You are stupefied 1 until the end of your next turn."}}},{"id":"f02","effects":{"melee":{"title":"Overextended","text":"You are off-guard until the start of your next turn."},"ranged":{"title":"Awkward Stance","text":"You are off-guard until the start of your next turn."},"unarmed":{"title":"Wide Open","text":"You are off-guard until the start of your next turn."},"magic":{"title":"Distracted Casting","text":"You are off-guard until the start of your next turn."}}},{"id":"f03","effects":{"melee":{"title":"Slipped","text":"You fall prone."},"ranged":{"title":"Tripped Over Your Feet","text":"You fall prone."},"unarmed":{"title":"Lost Your Footing","text":"You fall prone."},"magic":{"title":"Recoil","text":"The magic kicks back: you are pushed 5 feet away from the target and fall prone."}}},{"id":"f04","effects":{"melee":{"title":"Hit an Ally","text":"Your attack hits an ally adjacent to you or the target (GM's choice), if any, dealing normal damage."},"ranged":{"title":"Friendly Fire","text":"Make the same attack against an ally within 10 feet of the target, if any. It deals normal damage on a hit."},"unarmed":{"title":"Elbowed an Ally","text":"An ally adjacent to you, if any, takes damage equal to your unarmed attack's damage die."},"magic":{"title":"Misdirected","text":"The spell hits an ally within 10 feet of the target (GM's choice), if any, as if you had hit it."}}},{"id":"f05","effects":{"melee":{"title":"Twisted Wrist","text":"You are enfeebled 1 until the end of your next turn."},"ranged":{"title":"Bowstring Snap","text":"You take 1d4 slashing damage and are clumsy 1 until the end of your next turn."},"unarmed":{"title":"Jammed Knuckles","text":"You are enfeebled 1 until the end of your next turn."},"magic":{"title":"Burned Hands","text":"You take 1d6 damage of the spell's type and are clumsy 1 until the end of your next turn."}}},{"id":"f06","effects":{"melee":{"title":"Stuck Weapon","text":"Your weapon gets stuck in the floor, a wall or the target's gear. You need an Interact action to free it before you can Strike with it again."},"ranged":{"title":"Jammed","text":"Your weapon jams. You need an Interact action to clear it before you can Strike with it again."},"unarmed":{"title":"Caught","text":"The target catches your limb: you are grabbed by the target until the end of your next turn or until you Escape."},"magic":{"title":"Tangled Threads","text":"Your next spell this turn costs 1 extra action to cast."}}},{"id":"f07","effects":{"melee":{"title":"Off Balance","text":"You are off-guard and can't use reactions until the start of your next turn."},"ranged":{"title":"Fumbled Draw","text":"You can't use reactions until the start of your next turn."},"unarmed":{"title":"Overcommitted","text":"You can't use reactions until the start of your next turn."},"magic":{"title":"Drained Focus","text":"You can't use reactions until the start of your next turn."}}},{"id":"f08","effects":{"melee":{"title":"Bad Angle","text":"You take a –2 circumstance penalty to your next attack roll this turn."},"ranged":{"title":"Lost Your Aim","text":"You take a –2 circumstance penalty to ranged attack rolls until the end of your next turn."},"unarmed":{"title":"Sloppy Form","text":"You take a –2 circumstance penalty to attack rolls until the end of your turn."},"magic":{"title":"Scrambled Formula","text":"You take a –2 circumstance penalty to spell attack rolls until the end of your next turn."}}},{"id":"f09","effects":{"melee":{"title":"Lost Grip","text":"Your weapon flies 10 feet away in a random direction."},"ranged":{"title":"Fumbled Quiver","text":"You spill your ammunition: 1d4 pieces are lost, and your next reload takes an extra Interact action."},"unarmed":{"title":"Overbalanced","text":"You stumble 5 feet in a random direction. This movement doesn't trigger reactions."},"magic":{"title":"Dropped Focus","text":"You drop your focus, scroll, wand or other held item used for the spell."}}},{"id":"f10","effects":{"melee":{"title":"Pulled Muscle","text":"You are clumsy 1 for 1 minute."},"ranged":{"title":"Strained Arm","text":"You are enfeebled 1 for 1 minute."},"unarmed":{"title":"Sprained Ankle","text":"You take a –10-foot circumstance penalty to your Speeds for 1 minute."},"magic":{"title":"Migraine","text":"You are stupefied 1 for 1 minute."}}},{"id":"f11","effects":{"melee":{"title":"Self-Inflicted Cut","text":"You hit yourself: roll the weapon's damage dice and take that damage."},"ranged":{"title":"Ricochet Back","text":"The shot ricochets: you take damage equal to the weapon's damage dice."},"unarmed":{"title":"Punched a Wall","text":"You take damage equal to your unarmed attack's damage die plus your Strength modifier."},"magic":{"title":"Backfire","text":"The spell targets you instead, but you take half damage and no other effects."}}},{"id":"f12","effects":{"melee":{"title":"Telegraphed","text":"The target gains a +2 circumstance bonus to AC against your attacks until the end of your next turn."},"ranged":{"title":"Revealed Position","text":"If you were hidden or undetected, you become observed. Otherwise, you are off-guard until the start of your next turn."},"unarmed":{"title":"Read Like a Book","text":"The target gains a +2 circumstance bonus to AC against your unarmed attacks until the end of your next turn."},"magic":{"title":"Glowing Hands","text":"You shed bright light in a 20-foot radius and can't be concealed or hidden until the end of your next turn."}}},{"id":"f13","effects":{"melee":{"title":"Spun Around","text":"You turn the wrong way: you are off-guard to all creatures until the start of your next turn."},"ranged":{"title":"Blinded by Glare","text":"You are dazzled until the end of your next turn."},"unarmed":{"title":"Dust in the Eyes","text":"You are dazzled until the end of your next turn."},"magic":{"title":"Flash in the Face","text":"You are blinded until the start of your next turn."}}},{"id":"f14","effects":{"melee":{"title":"Weapon Damaged","text":"Your weapon takes damage equal to its own damage dice (Hardness applies)."},"ranged":{"title":"Cracked Limb","text":"Your weapon takes 2d6 damage (Hardness applies)."},"unarmed":{"title":"Bruised Knuckles","text":"You take 1d6 bludgeoning damage."},"magic":{"title":"Focus Overload","text":"Your focus or wand takes 2d6 damage (Hardness applies). If you used none, you take 1d6 force damage."}}},{"id":"f15","effects":{"melee":{"title":"Exhausting Swing","text":"You are fatigued until you rest for 10 minutes."},"ranged":{"title":"Arm Cramp","text":"You are clumsy 1 until you rest for 10 minutes."},"unarmed":{"title":"Winded","text":"You are fatigued until you rest for 10 minutes."},"magic":{"title":"Arcane Exhaustion","text":"You are fatigued until you rest for 10 minutes."}}},{"id":"f16","effects":{"melee":{"title":"Wild Swing","text":"You Stride 5 feet toward the target or in the direction of your swing (GM's choice). This movement triggers reactions as normal."},"ranged":{"title":"Overdrawn","text":"You can't Strike with this weapon again until the start of your next turn."},"unarmed":{"title":"Tangled Limbs","text":"You are clumsy 1 and off-guard until the start of your next turn."},"magic":{"title":"Lingering Gesture","text":"You can't Cast a Spell again until the start of your next turn."}}},{"id":"f17","effects":{"melee":{"title":"Shaken Confidence","text":"You are frightened 1."},"ranged":{"title":"Doubt","text":"You are frightened 1."},"unarmed":{"title":"Humiliated","text":"You are frightened 1, and the target can attempt to Demoralize you as a free action."},"magic":{"title":"Glimpse Beyond","text":"You are frightened 2."}}},{"id":"f18","effects":{"melee":{"title":"Opening for the Enemy","text":"The target can make a Strike against you as a reaction."},"ranged":{"title":"Point-Blank Mistake","text":"If an enemy is adjacent to you, it can make a Strike against you as a reaction."},"unarmed":{"title":"Counterpunch","text":"The target can make a Strike against you as a reaction."},"magic":{"title":"Opened Guard","text":"An enemy within reach of you can make a Strike against you as a reaction."}}},{"id":"f19","effects":{"melee":{"title":"Armor Strap Broken","text":"Your armor slips: you are clumsy 1 until you spend an Interact action to fix it."},"ranged":{"title":"Snagged Cloak","text":"You are immobilized until you spend an Interact action to free yourself."},"unarmed":{"title":"Torn Wraps","text":"Your hand wrappings or gloves come loose: you take a –1 circumstance penalty to unarmed attacks until you spend an Interact action to fix them."},"magic":{"title":"Spilled Components","text":"You drop your material component pouch or another held item of the GM's choice."}}},{"id":"f20","effects":{"melee":{"title":"Wrenched Shoulder","text":"You are enfeebled 1 until you receive healing."},"ranged":{"title":"Bad Release","text":"You are clumsy 1 until the end of your next turn."},"unarmed":{"title":"Broken Finger","text":"You take a –2 circumstance penalty to unarmed attacks until you receive healing."},"magic":{"title":"Seared Mind","text":"You are stupefied 1 until you receive healing or rest for 10 minutes."}}},{"id":"f21","effects":{"melee":{"title":"Momentum Carries You","text":"You move 5 feet past the target into an open space, if possible. This movement triggers reactions as normal."},"ranged":{"title":"Stepped Back","text":"You Step back as you shoot and fall prone if the space behind you is difficult terrain."},"unarmed":{"title":"Overcommitted Charge","text":"You fall prone in a space adjacent to the target."},"magic":{"title":"Pulled by the Spell","text":"The magic tugs you 5 feet toward the target. This movement triggers reactions as normal."}}},{"id":"f22","effects":{"melee":{"title":"Dull Edge","text":"Your weapon deals 1 less damage per die until you spend 10 minutes caring for it."},"ranged":{"title":"Warped String","text":"You take a –1 circumstance penalty to attack rolls with this weapon until you spend 10 minutes fixing it."},"unarmed":{"title":"Sore Hands","text":"Your unarmed attacks deal 1 less damage per die until you rest for 10 minutes."},"magic":{"title":"Frayed Weave","text":"You take a –1 circumstance penalty to spell attack rolls until you rest for 10 minutes."}}},{"id":"f23","effects":{"melee":{"title":"Ringing Ears","text":"Your weapon clangs off armor: you are deafened until the end of your next turn."},"ranged":{"title":"Powder Flash","text":"You are dazzled and deafened until the end of your next turn."},"unarmed":{"title":"Headbutt Gone Wrong","text":"You are stupefied 1 and dazzled until the end of your next turn."},"magic":{"title":"Thunderous Misfire","text":"You and each creature adjacent to you are deafened until the end of your next turn."}}},{"id":"f24","effects":{"melee":{"title":"Dazed by the Miss","text":"You are stunned 1."},"ranged":{"title":"Hesitation","text":"You are slowed 1 until the end of your next turn."},"unarmed":{"title":"Knocked Silly","text":"You are stunned 1."},"magic":{"title":"Mind Blank","text":"You are stunned 1."}}},{"id":"f25","effects":{"melee":{"title":"Hit the Ground","text":"Your weapon strikes the ground. The square in front of you becomes difficult terrain from debris until cleared."},"ranged":{"title":"Ruined Ammunition","text":"Your next 1d4 pieces of ammunition are ruined."},"unarmed":{"title":"Kicked Up Dirt","text":"You and the target are dazzled until the end of your turn."},"magic":{"title":"Wild Surge","text":"A 5-foot burst centered on a random square within 10 feet of you fills with harmless sparks; creatures in it, including you, are dazzled until the end of your next turn."}}},{"id":"f26","effects":{"melee":{"title":"Tangled in Gear","text":"You are clumsy 1 until the end of your next turn."},"ranged":{"title":"Fingers Caught","text":"You take 1d4 slashing damage."},"unarmed":{"title":"Stumble","text":"You are off-guard until the end of your turn."},"magic":{"title":"Sputter","text":"You take 1d4 damage of the spell's type."}}},{"id":"f27","effects":{"melee":{"title":"Cut Yourself","text":"You take 1d4 persistent bleed damage."},"ranged":{"title":"String Slap","text":"You take 1d4 persistent bleed damage."},"unarmed":{"title":"Split Knuckle","text":"You take 1d4 persistent bleed damage."},"magic":{"title":"Burning Residue","text":"You take 1d4 persistent damage of the spell's type (fire if it has no type)."}}},{"id":"f28","effects":{"melee":{"title":"Overswing","text":"You are off-guard and take a –2 circumstance penalty to Reflex saves until the start of your next turn."},"ranged":{"title":"Unsteady Aim","text":"You are clumsy 1 until the end of your next turn."},"unarmed":{"title":"Off Your Feet","text":"You are off-guard until the start of your next turn and take a –5-foot circumstance penalty to your Speeds until the end of your next turn."},"magic":{"title":"Mental Static","text":"You take a –2 status penalty to Will saves until the end of your next turn."}}},{"id":"f29","effects":{"melee":{"title":"Disarmed","text":"The target can make a Disarm check against you as a free action, using its Athletics modifier."},"ranged":{"title":"Arrow Caught","text":"The target or an adjacent enemy can catch or deflect the ammunition. You can't reuse it."},"unarmed":{"title":"Thrown","text":"The target can attempt to Trip you as a free action."},"magic":{"title":"Spell Turned","text":"The target can make a Strike against you as a reaction; on a hit, it also deals 1d6 damage of your spell's type."}}},{"id":"f30","effects":{"melee":{"title":"Weapon Snapped","text":"Your weapon becomes broken unless it's magical or made of a precious material; in that case, it takes 2d6 damage (Hardness applies)."},"ranged":{"title":"Limb Cracked","text":"Your weapon becomes broken unless it's magical or made of a precious material; in that case, it takes 2d6 damage (Hardness applies)."},"unarmed":{"title":"Broken Hand","text":"You take a –2 circumstance penalty to unarmed attacks and are enfeebled 1 until you receive healing."},"magic":{"title":"Burned-Out Focus","text":"Your focus, wand or staff takes 3d6 damage (Hardness applies). If you used none, you are stupefied 2 until the end of your next turn."}}},{"id":"f31","effects":{"melee":{"title":"Shield Tangle","text":"If you hold a shield, you can't Raise a Shield until the start of your next turn. Otherwise, you are off-guard until then."},"ranged":{"title":"Fouled Line of Fire","text":"You take a –2 circumstance penalty to ranged attacks against targets other than this one until the end of your next turn."},"unarmed":{"title":"Locked Up","text":"The target grabs you as a free action unless you succeed at a Reflex save against its Athletics DC."},"magic":{"title":"Sealed Lips","text":"You can't Cast a Spell with verbal components until the end of your next turn."}}},{"id":"f32","effects":{"melee":{"title":"Clumsy Recovery","text":"You are clumsy 1 until the end of your next turn."},"ranged":{"title":"Lost Sight","text":"You lose track of the target: it is concealed from you until the end of your next turn."},"unarmed":{"title":"Rolled Ankle","text":"You take a –10-foot circumstance penalty to your Speeds until the end of your next turn."},"magic":{"title":"Clouded Sight","text":"You are dazzled for 1 minute."}}},{"id":"f33","effects":{"melee":{"title":"Hilt to the Face","text":"You take 1d6 bludgeoning damage and are dazzled until the end of your next turn."},"ranged":{"title":"Kickback","text":"You take 1d6 bludgeoning damage and fall prone."},"unarmed":{"title":"Bad Landing","text":"You take 1d6 bludgeoning damage and fall prone."},"magic":{"title":"Arcane Feedback","text":"You take 1d6 force damage per rank of the spell (maximum 5d6)."}}},{"id":"f34","effects":{"melee":{"title":"Distracted","text":"You take a –2 status penalty to Perception until the end of your next turn."},"ranged":{"title":"Looked Away","text":"You are off-guard to the target until the end of your next turn."},"unarmed":{"title":"Lost in the Brawl","text":"You are off-guard to creatures other than the target until the start of your next turn."},"magic":{"title":"Echoing Words","text":"You are fascinated by your own spell's echo until the end of your turn."}}},{"id":"f35","effects":{"melee":{"title":"Wrong End","text":"You hit yourself with the haft or the flat of the weapon: take bludgeoning damage equal to one weapon damage die."},"ranged":{"title":"Arrow Through the Hat","text":"Your shot goes up and comes down near you: you take 1d6 piercing damage."},"unarmed":{"title":"Bit Your Tongue","text":"You take 1d4 damage and can't speak until the end of your next turn."},"magic":{"title":"Mispronounced","text":"The spell creates a harmless, embarrassing effect, and you are frightened 1."}}},{"id":"f36","effects":{"melee":{"title":"Spent","text":"You are slowed 1 for 1 round."},"ranged":{"title":"Fumbling Reload","text":"Your next reload this turn or next takes 1 extra action."},"unarmed":{"title":"Gasping","text":"You are slowed 1 for 1 round."},"magic":{"title":"Mana Drain","text":"You are slowed 1 for 1 round."}}},{"id":"f37","effects":{"melee":{"title":"Weapon Flung","text":"Your weapon flies 2d4 × 5 feet away in a direction the GM chooses."},"ranged":{"title":"Ammunition Spill","text":"You drop all your loose ammunition in your space. Picking it up takes an Interact action."},"unarmed":{"title":"Lost Grip on Gear","text":"You drop one held item of the GM's choice."},"magic":{"title":"Scroll Smudged","text":"If you cast from a scroll, it's consumed with no effect. Otherwise, you drop one held item of the GM's choice."}}},{"id":"f38","effects":{"melee":{"title":"Ally in the Way","text":"An adjacent ally, if any, is off-guard until the start of your next turn."},"ranged":{"title":"Startled Ally","text":"An ally within 10 feet of the target, if any, is frightened 1."},"unarmed":{"title":"Tangled with an Ally","text":"You and an adjacent ally, if any, fall prone."},"magic":{"title":"Spell Splash","text":"Each ally adjacent to you, if any, takes 1d6 damage of the spell's type."}}},{"id":"f39","effects":{"melee":{"title":"Turned Ankle","text":"You fall prone and take a –5-foot circumstance penalty to your Speeds for 1 minute."},"ranged":{"title":"Tripped on Debris","text":"You fall prone."},"unarmed":{"title":"Pulled Groin","text":"You take a –10-foot circumstance penalty to your Speeds until you receive healing."},"magic":{"title":"Levitation Hiccup","text":"You float 5 feet up and drift down at the end of your turn, falling prone."}}},{"id":"f40","effects":{"melee":{"title":"Rattled","text":"You are frightened 1 and can't reduce it below 1 until the end of your next turn."},"ranged":{"title":"Lost Nerve","text":"You are frightened 1."},"unarmed":{"title":"Pain Shock","text":"You are sickened 1."},"magic":{"title":"Whispers","text":"You are frightened 1 and stupefied 1 until the end of your next turn."}}},{"id":"f41","effects":{"melee":{"title":"Nicked Yourself","text":"You take damage equal to the weapon's damage die."},"ranged":{"title":"Splinters","text":"You take 1d4 piercing damage."},"unarmed":{"title":"Scraped","text":"You take 1d4 slashing damage."},"magic":{"title":"Static Shock","text":"You take 1d4 electricity damage."}}},{"id":"f42","effects":{"melee":{"title":"Gear Spill","text":"Your belt pouch opens: one random consumable falls into your space."},"ranged":{"title":"Quiver Tipped","text":"Your quiver or ammunition pouch spills: 1d6 pieces of ammunition fall into your space."},"unarmed":{"title":"Loose Pack","text":"Your backpack strap breaks: the pack falls into your space."},"magic":{"title":"Spilled Reagents","text":"One random consumable you carry is ruined."}}},{"id":"f43","effects":{"melee":{"title":"Out of Reach","text":"Until the end of your next turn, you can't make melee Strikes against the target unless you first Step."},"ranged":{"title":"Shot Wide","text":"Your next ranged Strike this turn takes a –2 circumstance penalty."},"unarmed":{"title":"Overreached","text":"You are off-guard until the end of your turn."},"magic":{"title":"Dissipated","text":"Your next spell attack this turn takes a –2 circumstance penalty."}}},{"id":"f44","effects":{"melee":{"title":"Heavy Arms","text":"You are enfeebled 1 until the end of your next turn."},"ranged":{"title":"Shaking Hands","text":"You are clumsy 1 until the end of your next turn."},"unarmed":{"title":"Drained","text":"You are drained 1."},"magic":{"title":"Life Siphon Reversed","text":"You are drained 1."}}},{"id":"f45","effects":{"melee":{"title":"Kicked Your Own Shin","text":"You take 1d6 bludgeoning damage and are off-guard until the start of your next turn."},"ranged":{"title":"Smoke in the Eyes","text":"You are dazzled until the end of your next turn."},"unarmed":{"title":"Wrong Foot","text":"You fall prone."},"magic":{"title":"Smoldering Robes","text":"You take 1d6 persistent fire damage."}}},{"id":"f46","effects":{"melee":{"title":"Lost Rhythm","text":"You can't use actions with the press trait until the end of your next turn."},"ranged":{"title":"Wasted Shot","text":"This attack counts as two attacks for your multiple attack penalty."},"unarmed":{"title":"Gassed","text":"This attack counts as two attacks for your multiple attack penalty."},"magic":{"title":"Overspent","text":"This attack counts as two attacks for your multiple attack penalty."}}},{"id":"f47","effects":{"melee":{"title":"Flailing","text":"Each creature adjacent to you, ally or enemy, takes 1d4 damage of your weapon's type."},"ranged":{"title":"Stray Shot","text":"The shot hits a random creature within 30 feet of the target, other than the target, dealing normal damage."},"unarmed":{"title":"Whiff and Spin","text":"You spin around: each creature adjacent to you is off-guard to you, and you are off-guard to them, until the start of your next turn."},"magic":{"title":"Wild Magic","text":"The spell hits a random creature within 30 feet of the target (it could be you), dealing normal damage."}}},{"id":"f48","effects":{"melee":{"title":"Exposed Flank","text":"Enemies flanking you gain a +1 circumstance bonus to attack rolls against you until the start of your next turn."},"ranged":{"title":"Silhouetted","text":"Until the start of your next turn, ranged attacks against you gain a +1 circumstance bonus."},"unarmed":{"title":"Off the Line","text":"You are off-guard until the start of your next turn."},"magic":{"title":"Mark of Failure","text":"Until the start of your next turn, enemies gain a +1 circumstance bonus to attack rolls against you."}}},{"id":"f49","effects":{"melee":{"title":"Catastrophic Miss","text":"You fall prone, drop your weapon and are off-guard until the start of your next turn."},"ranged":{"title":"Weapon Explodes","text":"Your weapon takes 3d6 damage (Hardness applies), and you take 1d6 damage."},"unarmed":{"title":"Total Collapse","text":"You fall prone and are stunned 1."},"magic":{"title":"Magical Overload","text":"You take 2d6 force damage and are stunned 1."}}},{"id":"f50","effects":{"melee":{"title":"Clumsy Feint","text":"The target gains a +1 circumstance bonus to AC against you until the end of your next turn."},"ranged":{"title":"Predictable Pattern","text":"The target gains a +1 circumstance bonus to AC against your ranged attacks until the end of the encounter."},"unarmed":{"title":"Learned Your Style","text":"The target gains a +1 circumstance bonus to AC against your unarmed attacks until the end of the encounter."},"magic":{"title":"Ward Awakened","text":"The target gains a +1 status bonus to saves against your spells until the end of the encounter."}}},{"id":"f51","effects":{"melee":{"title":"Close Call","text":"No extra effect, but you are off-guard until the end of your turn."},"ranged":{"title":"Near Miss","text":"No extra effect, but you can't Strike with this weapon again this turn."},"unarmed":{"title":"Shake It Off","text":"No extra effect, but you can't use reactions until the start of your next turn."},"magic":{"title":"Fizzled Harmlessly","text":"No extra effect, but you are stupefied 1 until the end of your turn."}}},{"id":"f52","effects":{"melee":{"title":"Legendary Blunder","text":"You hit yourself with the weapon: take normal damage, fall prone and drop the weapon."},"ranged":{"title":"Legendary Misfire","text":"The shot hits you: take normal damage, and the weapon jams until you spend an Interact action to clear it."},"unarmed":{"title":"Legendary Pratfall","text":"You fall prone, are stunned 1 and take 1d6 bludgeoning damage."},"magic":{"title":"Legendary Backlash","text":"The spell affects you as if you were its target, with a basic save if it has one."}}}]}],"pt":[{"schemaVersion":1,"id":"critical-hits-pt","name":"Acertos Críticos","subtitle":"Baralho aberto de acertos críticos para PF2e (CC0)","theme":"gold","categories":[{"id":"bludgeoning","name":"Contundente"},{"id":"piercing","name":"Perfurante"},{"id":"slashing","name":"Cortante"},{"id":"magic","name":"Bomba ou magia"}],"cards":[{"id":"h01","effects":{"bludgeoning":{"title":"Golpe Retumbante","text":"O alvo fica atordoado 1."},"piercing":{"title":"Nervo Atingido","text":"O alvo fica desajeitado 1 até o fim do próximo turno dele."},"slashing":{"title":"Talho Raso","text":"O alvo sofre 1d6 de dano persistente de sangramento."},"magic":{"title":"Estática Arcana","text":"O alvo fica estupefato 1 até o fim do próximo turno dele."}}},{"id":"h02","effects":{"bludgeoning":{"title":"Derrubado","text":"O alvo fica prostrado."},"piercing":{"title":"Pela Brecha","text":"O alvo fica desprevenido até o fim do próximo turno dele."},"slashing":{"title":"Jarrete Cortado","text":"O alvo sofre –10 ft de penalidade de estado em todas as Velocidades por 1 minuto."},"magic":{"title":"Clarão Ofuscante","text":"O alvo fica ofuscado até o fim do próximo turno dele."}}},{"id":"h03","effects":{"bludgeoning":{"title":"Costela Trincada","text":"O alvo fica enfraquecido 1 por 1 minuto."},"piercing":{"title":"Ponta Cravada","text":"O alvo sofre 1d6 de dano persistente de sangramento, que não termina enquanto a arma ou munição continuar cravada; tirá-la leva uma ação de Interagir."},"slashing":{"title":"Ferida Aberta","text":"O alvo sofre 1 de dano persistente de sangramento por dado de dano da arma."},"magic":{"title":"Energia Residual","text":"O alvo sofre 1d6 de dano persistente do mesmo tipo do ataque."}}},{"id":"h04","effects":{"bludgeoning":{"title":"Arremessado","text":"O alvo é empurrado 10 ft diretamente para longe de você."},"piercing":{"title":"Preso no Lugar","text":"O alvo fica imobilizado até o fim do próximo turno dele."},"slashing":{"title":"Braço da Arma","text":"O alvo deixa cair um item que esteja segurando, à sua escolha, no espaço dele."},"magic":{"title":"Ouvidos Zunindo","text":"O alvo fica ensurdecido por 1 minuto."}}},{"id":"h05","effects":{"bludgeoning":{"title":"Sem Fôlego","text":"O alvo fica lento 1 até o fim do próximo turno dele."},"piercing":{"title":"Pulmão Perfurado","text":"O alvo fica enjoado 1 e não consegue falar mais alto que um sussurro até deixar de estar enjoado."},"slashing":{"title":"Jato Carmesim","text":"O alvo sofre 1d8 de dano persistente de sangramento."},"magic":{"title":"Choque Mental","text":"O alvo fica estupefato 2 até o fim do próximo turno dele."}}},{"id":"h06","effects":{"bludgeoning":{"title":"Armadura Amassada","text":"O alvo sofre –1 de penalidade de circunstância na CA até gastar 1 minuto ajeitando a armadura."},"piercing":{"title":"Na Articulação","text":"O alvo fica desajeitado 2 até o fim do próximo turno dele."},"slashing":{"title":"Correia Cortada","text":"A armadura do alvo escorrega: ele fica desprevenido até gastar uma ação de Interagir para ajeitá-la."},"magic":{"title":"Carne Queimada","text":"O alvo não pode recuperar Pontos de Vida até o fim do próximo turno dele."}}},{"id":"h07","effects":{"bludgeoning":{"title":"Crânio Abalado","text":"O alvo precisa passar num salvamento de Fortitude (sua CD de classe ou de magia), ou fica atordoado 2 (atordoado 1 num sucesso)."},"piercing":{"title":"No Olho","text":"O alvo precisa passar num salvamento de Reflexos (sua CD de classe ou de magia), ou fica cegado até o fim do próximo turno dele (ofuscado num sucesso)."},"slashing":{"title":"Corte na Testa","text":"O sangue escorre nos olhos do alvo: ele fica ofuscado até gastar uma ação de Interagir para limpá-los."},"magic":{"title":"Sentidos Sobrecarregados","text":"O alvo fica ofuscado e ensurdecido até o fim do próximo turno dele."}}},{"id":"h08","effects":{"bludgeoning":{"title":"Sino Tocado","text":"O alvo fica desprevenido e não pode usar reações até o início do próximo turno dele."},"piercing":{"title":"Perfuração Funda","text":"O ataque causa 1 dado de dano adicional da arma."},"slashing":{"title":"Corte Limpo","text":"O ataque causa 1 dado de dano adicional da arma."},"magic":{"title":"Poder Crescente","text":"O ataque causa 1 dado de dano adicional do mesmo tipo."}}},{"id":"h09","effects":{"bludgeoning":{"title":"Dedos Quebrados","text":"O alvo fica enfraquecido 1 e sofre –2 de penalidade de circunstância em ataques com as mãos por 1 minuto."},"piercing":{"title":"Atravessou a Mão","text":"O alvo deixa cair um item que esteja segurando, à sua escolha, e fica enfraquecido 1 até o fim do próximo turno dele."},"slashing":{"title":"Tendão Rompido","text":"O alvo fica desajeitado 1 por 1 minuto."},"magic":{"title":"Descarga Entorpecente","text":"O alvo fica desajeitado 1 e enfraquecido 1 até o fim do próximo turno dele."}}},{"id":"h10","effects":{"bludgeoning":{"title":"Gira no Lugar","text":"O alvo fica desprevenido até o fim do próximo turno dele."},"piercing":{"title":"Artéria Atingida","text":"O alvo sofre 2d6 de dano persistente de sangramento."},"slashing":{"title":"Desequilibrado","text":"O alvo fica desprevenido até o fim do próximo turno dele."},"magic":{"title":"Foco Rompido","text":"Até o fim do próximo turno dele, o alvo precisa ser bem-sucedido num teste simples CD 5 para Conjurar uma Magia, ou a magia se perde."}}},{"id":"h11","effects":{"bludgeoning":{"title":"Escudo Estilhaçado","text":"Se o alvo estiver com um escudo, o escudo sofre o dano do seu ataque (a Dureza se aplica). Senão, ele fica desprevenido até o fim do próximo turno dele."},"piercing":{"title":"Pregado no Chão","text":"Se o alvo estiver prostrado, fica imobilizado até Escapar (sua CD de classe ou de magia). Senão, fica prostrado."},"slashing":{"title":"Golpe Que Segue","text":"Faça um Golpe com a mesma arma contra outro inimigo adjacente ao alvo, se houver. Ele não conta para a sua penalidade por ataques múltiplos."},"magic":{"title":"Arco de Poder","text":"Outra criatura à sua escolha a até 10 ft do alvo sofre dano igual à metade do dano do ataque."}}},{"id":"h12","effects":{"bludgeoning":{"title":"Dentes Soltos","text":"O alvo fica enjoado 1 e não consegue falar direito até o fim do próximo turno dele: não pode usar ações auditivas nem linguísticas."},"piercing":{"title":"Garganta Perfurada","text":"Até o fim do próximo turno dele, o alvo precisa ser bem-sucedido num teste simples CD 5 para usar uma ação linguística ou Conjurar uma Magia que exija fala."},"slashing":{"title":"Corte no Pescoço","text":"O alvo sofre 1d6 de dano persistente de sangramento e só consegue sussurrar enquanto sangra."},"magic":{"title":"Silenciado","text":"O alvo não consegue falar até o fim do próximo turno dele."}}},{"id":"h13","effects":{"bludgeoning":{"title":"Concussão","text":"O alvo fica estupefato 1 por 1 minuto."},"piercing":{"title":"Na Barriga","text":"O alvo fica enjoado 2."},"slashing":{"title":"Estripado","text":"O alvo sofre 1d6 de dano persistente de sangramento e fica enjoado 1."},"magic":{"title":"Explosão Nauseante","text":"O alvo fica enjoado 1 e lento 1 até o fim do próximo turno dele."}}},{"id":"h14","effects":{"bludgeoning":{"title":"Esparramado","text":"O alvo é empurrado 5 ft para longe de você e fica prostrado."},"piercing":{"title":"Joelho Atingido","text":"O alvo fica prostrado e sofre –5 ft de penalidade de circunstância em todas as Velocidades por 1 minuto."},"slashing":{"title":"Ferida na Perna","text":"O alvo sofre –10 ft de penalidade de circunstância em todas as Velocidades até receber cura."},"magic":{"title":"Jogado ao Chão","text":"O alvo fica prostrado."}}},{"id":"h15","effects":{"bludgeoning":{"title":"Impacto Esmagador","text":"Triplique os dados de dano da arma em vez de dobrá-los."},"piercing":{"title":"Ponto Vital","text":"Triplique os dados de dano da arma em vez de dobrá-los."},"slashing":{"title":"Corte Mortal","text":"Triplique os dados de dano da arma em vez de dobrá-los."},"magic":{"title":"Sobrecarga","text":"Triplique os dados de dano da magia ou bomba em vez de dobrá-los."}}},{"id":"h16","effects":{"bludgeoning":{"title":"Cambaleante","text":"O alvo fica lento 1 até o fim do próximo turno dele."},"piercing":{"title":"No Ombro","text":"O alvo sofre –2 de penalidade de circunstância nas jogadas de ataque até o fim do próximo turno dele."},"slashing":{"title":"Corte no Braço","text":"O alvo fica enfraquecido 1 até o fim do próximo turno dele."},"magic":{"title":"Determinação Abalada","text":"O alvo fica assustado 1."}}},{"id":"h17","effects":{"bludgeoning":{"title":"Osso Machucado","text":"O alvo fica drenado 1."},"piercing":{"title":"Sangria","text":"O alvo sofre 1d6 de dano persistente de sangramento. A CD para encerrá-lo é 20 em vez de 15."},"slashing":{"title":"Sangue Perdido","text":"O alvo fica drenado 1."},"magic":{"title":"Sanguessuga","text":"O alvo fica drenado 1, e você recebe Pontos de Vida temporários iguais ao seu nível por 1 minuto."}}},{"id":"h18","effects":{"bludgeoning":{"title":"Guarda Quebrada","text":"O alvo fica desprevenido contra o seu próximo ataque antes do fim do seu próximo turno."},"piercing":{"title":"Fraqueza Exposta","text":"O próximo ataque de um aliado seu contra o alvo antes do fim do seu próximo turno recebe +2 de bônus de circunstância."},"slashing":{"title":"Abertura Criada","text":"O alvo fica desprevenido contra os seus aliados até o início do seu próximo turno."},"magic":{"title":"Marcado pela Magia","text":"O alvo brilha: não pode ficar oculto nem invisível, nem se beneficiar disso, até o fim do próximo turno dele."}}},{"id":"h19","effects":{"bludgeoning":{"title":"Vacilante","text":"O alvo perde 1 ação no próximo turno dele (fica atordoado 1)."},"piercing":{"title":"Lança de Dor","text":"O alvo fica assustado 1 e não pode reduzir o valor de assustado para menos de 1 até o fim do próximo turno dele."},"slashing":{"title":"Ferida Assustadora","text":"O alvo fica assustado 2."},"magic":{"title":"Demonstração Aterradora","text":"O alvo e cada inimigo a até 10 ft dele que viu o ataque ficam assustados 1."}}},{"id":"h20","effects":{"bludgeoning":{"title":"Esmagado no Chão","text":"O alvo fica prostrado e não pode Levantar-se até o fim do próximo turno dele, a menos que passe num teste de Atletismo (sua CD de classe ou de magia)."},"piercing":{"title":"Pregado na Parede","text":"Se o alvo estiver junto de uma parede ou objeto grande, fica imobilizado até Escapar (sua CD de classe ou de magia). Senão, fica desprevenido até o fim do próximo turno dele."},"slashing":{"title":"Corte nas Costas","text":"O alvo fica desprevenido e sofre 1d4 de dano persistente de sangramento."},"magic":{"title":"Onda de Gravidade","text":"O alvo fica prostrado e é empurrado 5 ft para longe de você."}}},{"id":"h21","effects":{"bludgeoning":{"title":"Zonzo","text":"O alvo fica estupefato 1 e desprevenido até o fim do próximo turno dele."},"piercing":{"title":"Haste Tremendo","text":"O alvo sofre 1d4 de dano persistente de sangramento e fica desajeitado 1 enquanto sangrar."},"slashing":{"title":"Dedo Arrancado","text":"O alvo fica desajeitado 1 até receber cura e sofre –1 de penalidade de circunstância em testes de Ladroagem."},"magic":{"title":"Azarado","text":"O alvo sofre –1 de penalidade de estado nos salvamentos por 1 minuto."}}},{"id":"h22","effects":{"bludgeoning":{"title":"Surrado","text":"O alvo fica fatigado até descansar por 10 minutos."},"piercing":{"title":"Dor Que Fica","text":"O alvo fica enfraquecido 1 até receber cura."},"slashing":{"title":"Ferida Exaustiva","text":"O alvo fica fatigado até receber cura."},"magic":{"title":"Toque Drenante","text":"O alvo fica enfraquecido 1 e drenado 1."}}},{"id":"h23","effects":{"bludgeoning":{"title":"Arma Arremessada","text":"O alvo deixa cair uma arma que esteja segurando; ela cai a 10 ft dali, na direção que você escolher."},"piercing":{"title":"No Pulso","text":"O alvo deixa cair um item que esteja segurando, à sua escolha."},"slashing":{"title":"Corte Desarmante","text":"O alvo deixa cair uma arma que esteja segurando e sofre 1d4 de dano persistente de sangramento."},"magic":{"title":"Metal Quente","text":"O alvo deixa cair um item de metal que esteja segurando, a menos que aceite sofrer 1d6 de dano de fogo para continuar com ele."}}},{"id":"h24","effects":{"bludgeoning":{"title":"Mão Pesada","text":"O alvo fica lento 1 por 1 rodada e enfraquecido 1 até o fim do próximo turno dele."},"piercing":{"title":"Espetado","text":"O alvo fica imobilizado e desprevenido até o fim do próximo turno dele, enquanto você continuar segurando a arma. Se soltar, o efeito termina."},"slashing":{"title":"Ferida Irregular","text":"O alvo sofre 1d6 de dano persistente de sangramento e fica desprevenido até o fim do próximo turno dele."},"magic":{"title":"Chamas Pegajosas","text":"O alvo sofre 2d6 de dano persistente de fogo, ou do tipo do ataque se não for fogo."}}},{"id":"h25","effects":{"bludgeoning":{"title":"Garganta Esmagada","text":"O alvo fica enjoado 1 e precisa passar num salvamento de Fortitude (sua CD de classe ou de magia), ou não consegue respirar nem falar até o fim do próximo turno dele."},"piercing":{"title":"No Coração","text":"Se este ataque não deixar o alvo com 0 Pontos de Vida, ele sofre 2d6 de dano persistente de sangramento. Uma criatura sem coração sofre 1d6 de dano adicional em vez disso."},"slashing":{"title":"Laceração Profunda","text":"O alvo sofre 2d6 de dano persistente de sangramento."},"magic":{"title":"Alma Chamuscada","text":"O alvo fica drenado 1 e estupefato 1 por 1 minuto."}}},{"id":"h26","effects":{"bludgeoning":{"title":"Trovoada","text":"O alvo e cada criatura adjacente a ele ficam ensurdecidos até o fim do próximo turno do alvo."},"piercing":{"title":"Ricochete","text":"Outra criatura à sua escolha a até 15 ft do alvo sofre dano igual aos dados de dano da arma (sem dobrar)."},"slashing":{"title":"Lâmina Giratória","text":"Cada inimigo adjacente a você, além do alvo, sofre dano igual ao seu modificador de Força."},"magic":{"title":"Reação em Cadeia","text":"Outra criatura a até 10 ft do alvo sofre dano igual aos dados de dano da magia ou bomba (sem dobrar), do mesmo tipo."}}},{"id":"h27","effects":{"bludgeoning":{"title":"Queixo Quebrado","text":"O alvo fica atordoado 1 e não consegue falar até receber cura."},"piercing":{"title":"Bochecha Perfurada","text":"O alvo fica enjoado 1 e sofre –2 de penalidade de circunstância em Dissimulação, Diplomacia e Performance até receber cura."},"slashing":{"title":"Orelha Cortada","text":"O alvo sofre 1d4 de dano persistente de sangramento e –2 de penalidade de estado em testes de Percepção baseados em audição até receber cura."},"magic":{"title":"Raio Definhante","text":"O alvo fica enfraquecido 2 até o fim do próximo turno dele."}}},{"id":"h28","effects":{"bludgeoning":{"title":"Sem Chão","text":"O alvo é empurrado 5 ft e fica prostrado. Se bater numa parede ou criatura, sofre 1d6 de dano contundente."},"piercing":{"title":"Pé Pregado","text":"O alvo fica imobilizado até usar uma ação de Interagir para se soltar."},"slashing":{"title":"Corte no Tornozelo","text":"O alvo sofre –10 ft de penalidade de circunstância em todas as Velocidades até o fim do próximo turno dele e 1d4 de dano persistente de sangramento."},"magic":{"title":"Membros Congelados","text":"O alvo fica lento 1 até o fim do próximo turno dele e sofre –10 ft de penalidade de estado em todas as Velocidades por 1 minuto."}}},{"id":"h29","effects":{"bludgeoning":{"title":"Abalado","text":"O alvo sofre –2 de penalidade de estado em Vontade até o fim do próximo turno dele."},"piercing":{"title":"Dor Que Distrai","text":"O alvo sofre –2 de penalidade de estado em Percepção e em Vontade até o fim do próximo turno dele."},"slashing":{"title":"Corte Ardido","text":"O alvo sofre –2 de penalidade de circunstância na próxima jogada de ataque antes do fim do próximo turno dele."},"magic":{"title":"Névoa Mental","text":"O alvo fica confuso até o fim do próximo turno dele, a menos que passe num salvamento de Vontade (sua CD de classe ou de magia)."}}},{"id":"h30","effects":{"bludgeoning":{"title":"Achatado","text":"O alvo fica prostrado e atordoado 1."},"piercing":{"title":"Dois Buracos","text":"O ataque causa 1d6 de dano adicional de precisão, e o alvo sofre 1d4 de dano persistente de sangramento."},"slashing":{"title":"Ferimento Leve","text":"O alvo sofre 1d4 de dano persistente de sangramento."},"magic":{"title":"Estática Grudenta","text":"O alvo sofre 1d6 de dano persistente de eletricidade e fica desajeitado 1 enquanto durar."}}},{"id":"h31","effects":{"bludgeoning":{"title":"Orgulho Ferido","text":"O alvo fica assustado 1 e sofre –1 de penalidade de circunstância em ataques contra você até o fim do próximo turno dele."},"piercing":{"title":"Ferida Provocante","text":"No próximo turno dele, o alvo sofre –2 de penalidade de circunstância em ataques contra criaturas que não sejam você."},"slashing":{"title":"Corte Humilhante","text":"O alvo fica assustado 1, e você pode tentar Desmoralizá-lo como ação gratuita."},"magic":{"title":"Maldição Sugadora","text":"O alvo fica desajeitado 1, enfraquecido 1 e estupefato 1 até o fim do próximo turno dele."}}},{"id":"h32","effects":{"bludgeoning":{"title":"Joelho Esmagado","text":"O alvo fica prostrado e sofre –10 ft de penalidade de circunstância em todas as Velocidades até receber cura."},"piercing":{"title":"Pé Atingido","text":"O alvo sofre –15 ft de penalidade de circunstância em todas as Velocidades até o fim do próximo turno dele."},"slashing":{"title":"Corte Incapacitante","text":"O alvo fica desajeitado 1 e sofre –10 ft de penalidade de circunstância em todas as Velocidades por 1 minuto."},"magic":{"title":"Enraizado","text":"O alvo fica imobilizado até o fim do próximo turno dele."}}},{"id":"h33","effects":{"bludgeoning":{"title":"Nocaute","text":"O alvo precisa passar num salvamento de Fortitude (sua CD de classe ou de magia), ou fica inconsciente por 1 rodada (acorda se sofrer dano). Num sucesso, fica atordoado 1."},"piercing":{"title":"Olho Perfurado","text":"O alvo precisa passar num salvamento de Fortitude (sua CD de classe ou de magia), ou fica cegado até receber cura (ofuscado por 1 minuto num sucesso)."},"slashing":{"title":"Mão Decepada","text":"O alvo precisa passar num salvamento de Fortitude (sua CD de classe ou de magia), ou perde o uso de uma mão até receber cura e deixa cair o que ela segurava. Num sucesso, deixa cair um item que esteja segurando."},"magic":{"title":"Toque Petrificante","text":"O alvo fica lento 1 por 1 minuto, a menos que passe num salvamento de Fortitude (sua CD de classe ou de magia) (lento 1 até o fim do próximo turno dele num sucesso)."}}},{"id":"h34","effects":{"bludgeoning":{"title":"Rolando Longe","text":"O alvo é empurrado 10 ft para longe de você e fica prostrado."},"piercing":{"title":"Gira com o Impacto","text":"O alvo vira de costas: fica desprevenido contra todas as criaturas até o início do próximo turno dele."},"slashing":{"title":"Golpe de Pomo","text":"Faça um Golpe contra o alvo com o pomo da arma ou um ataque desarmado, que não conta para a sua penalidade por ataques múltiplos."},"magic":{"title":"Repulsão","text":"O alvo é empurrado 15 ft para longe de você."}}},{"id":"h35","effects":{"bludgeoning":{"title":"Sem Ar","text":"O alvo não consegue falar nem prender a respiração até o fim do próximo turno dele, e fica lento 1 por 1 rodada."},"piercing":{"title":"No Pulmão","text":"O alvo fica fatigado e não consegue prender a respiração até receber cura."},"slashing":{"title":"Ferida no Peito","text":"O alvo sofre 1d8 de dano persistente de sangramento e fica fatigado enquanto durar."},"magic":{"title":"Fumaça Sufocante","text":"O alvo fica enjoado 1 e ofuscado até o fim do próximo turno dele."}}},{"id":"h36","effects":{"bludgeoning":{"title":"Golpe Paralisante","text":"O alvo fica atordoado 2."},"piercing":{"title":"Nervo Paralisante","text":"O alvo fica lento 1 por 1 minuto."},"slashing":{"title":"Corte na Espinha","text":"O alvo fica lento 1 até o fim do próximo turno dele e desajeitado 1 por 1 minuto."},"magic":{"title":"Soluço no Tempo","text":"O alvo fica lento 1 por 1 minuto, a menos que passe num salvamento de Vontade (sua CD de classe ou de magia) (lento 1 até o fim do próximo turno dele num sucesso)."}}},{"id":"h37","effects":{"bludgeoning":{"title":"Nariz Quebrado","text":"O alvo fica ofuscado até o fim do próximo turno dele e enjoado 1."},"piercing":{"title":"Raspão Certeiro","text":"O ataque causa 1d6 de dano adicional de precisão."},"slashing":{"title":"Couro Cabeludo","text":"O alvo sofre 1d6 de dano persistente de sangramento e fica ofuscado enquanto durar."},"magic":{"title":"Imagem Residual","text":"O alvo fica ofuscado por 1 minuto."}}},{"id":"h38","effects":{"bludgeoning":{"title":"Moído","text":"O alvo sofre 1d6 de dano contundente adicional e fica desprevenido até o fim do próximo turno dele."},"piercing":{"title":"Empalado","text":"O alvo sofre 2d6 de dano persistente de sangramento e fica imobilizado enquanto você segurar a arma."},"slashing":{"title":"Esfolado","text":"O alvo sofre 1d6 de dano persistente de sangramento e fica enfraquecido 1 enquanto durar."},"magic":{"title":"Respingo Corrosivo","text":"O alvo sofre 1d6 de dano persistente de ácido e –1 de penalidade de circunstância na CA até consertar a armadura."}}},{"id":"h39","effects":{"bludgeoning":{"title":"Braço do Escudo","text":"O alvo não pode Erguer Escudo até o fim do próximo turno dele e fica enfraquecido 1 por 1 rodada."},"piercing":{"title":"Fenda na Armadura","text":"O alvo sofre –2 de penalidade de circunstância na CA até o fim do próximo turno dele."},"slashing":{"title":"Equipamento Partido","text":"Um item que o alvo veste ou segura (à sua escolha) sofre dano igual ao do ataque; a Dureza se aplica."},"magic":{"title":"Ferrugem e Podridão","text":"A armadura do alvo ou um item de metal que ele segura sofre 2d6 de dano, ignorando a Dureza."}}},{"id":"h40","effects":{"bludgeoning":{"title":"Golpe Tonteante","text":"O alvo fica desprevenido até o fim do próximo turno dele, e cada vez que Andar precisa ser bem-sucedido num teste simples CD 5 ou fica prostrado."},"piercing":{"title":"Ouvido Interno","text":"O alvo fica desajeitado 1 e desprevenido até o fim do próximo turno dele."},"slashing":{"title":"Sem Apoio","text":"O alvo fica prostrado."},"magic":{"title":"Explosão Desorientadora","text":"O alvo fica confuso até o início do próximo turno dele."}}},{"id":"h41","effects":{"bludgeoning":{"title":"Crânio Rachado","text":"O alvo fica estupefato 2 por 1 minuto."},"piercing":{"title":"No Cérebro","text":"O alvo fica estupefato 1 e atordoado 1."},"slashing":{"title":"Ferida na Cabeça","text":"O alvo sofre 1d6 de dano persistente de sangramento e fica estupefato 1 enquanto durar."},"magic":{"title":"Retorno Psíquico","text":"O alvo sofre 1d6 de dano mental no início de cada turno dele por 1 minuto; um sucesso em Vontade (sua CD de classe ou de magia) no fim do turno dele encerra o efeito."}}},{"id":"h42","effects":{"bludgeoning":{"title":"Embalo","text":"Você pode Andar ou dar um Passo como ação gratuita, desde que termine adjacente ao alvo."},"piercing":{"title":"Recarga Rápida","text":"Você pode Interagir para recarregar ou sacar uma arma como ação gratuita."},"slashing":{"title":"Golpe Fluido","text":"O seu próximo Golpe neste turno sofre uma penalidade por ataques múltiplos um passo menor."},"magic":{"title":"Eco Arcano","text":"Você recebe +1 de bônus de estado na próxima jogada de ataque com magia ou CD de magia antes do fim do seu próximo turno."}}},{"id":"h43","effects":{"bludgeoning":{"title":"Ossos Partidos","text":"O alvo fica enfraquecido 2 até receber cura."},"piercing":{"title":"Órgão Atingido","text":"O alvo fica enjoado 1 e sofre 1d6 de dano persistente de sangramento. Não pode reduzir o enjoo enquanto sangrar."},"slashing":{"title":"Músculo Cortado","text":"O alvo fica enfraquecido 1 e desajeitado 1 até receber cura."},"magic":{"title":"Membro Ressequido","text":"O alvo fica enfraquecido 2 por 1 minuto."}}},{"id":"h44","effects":{"bludgeoning":{"title":"Esmagado","text":"O alvo fica prostrado e desprevenido, e sofre 1d6 de dano contundente adicional se for Pequeno ou menor."},"piercing":{"title":"Tiro Que Prende","text":"No próximo turno dele, o alvo não pode se afastar de você sem antes usar uma ação de Interagir."},"slashing":{"title":"Bloqueado","text":"O alvo não pode usar ações de movimento para se afastar de você até o fim do próximo turno dele."},"magic":{"title":"Luz Que Prende","text":"O alvo fica agarrado por força mágica até o fim do próximo turno dele (CD para Escapar: sua CD de classe ou de magia)."}}},{"id":"h45","effects":{"bludgeoning":{"title":"Golpe Que Ecoa","text":"Até o fim do próximo turno dele, o alvo sofre 1d6 de dano contundente cada vez que usar uma ação de manipular."},"piercing":{"title":"Farpa","text":"O alvo sofre 1d4 de dano persistente de sangramento, e sofre também 1d4 de dano perfurante sempre que Andar."},"slashing":{"title":"Sangra Solto","text":"O alvo sofre 1d6 de dano persistente de sangramento, e a cura que receber diminui 5 enquanto sangrar."},"magic":{"title":"Queima de Mana","text":"Se o alvo conjura magias, sofre dano igual ao dobro do ranque do seu espaço ou magia de maior ranque; senão, fica estupefato 1 até o fim do próximo turno dele."}}},{"id":"h46","effects":{"bludgeoning":{"title":"Desarrumado","text":"O alvo fica desprevenido e sofre –2 de penalidade de circunstância em Reflexos até o fim do próximo turno dele."},"piercing":{"title":"Pico de Dor","text":"O alvo fica atordoado 1."},"slashing":{"title":"Lâmina Torcida","text":"O ataque causa 1d6 de dano adicional, e o alvo fica desajeitado 1 até o fim do próximo turno dele."},"magic":{"title":"Golpe Dissipador","text":"Um efeito de magia com duração no alvo (à sua escolha) termina, a menos que o ranque seja maior que metade do seu nível, arredondado para cima."}}},{"id":"h47","effects":{"bludgeoning":{"title":"Pancada Feroz","text":"O ataque causa 2d6 de dano contundente adicional."},"piercing":{"title":"Tiro Perfeito","text":"O ataque causa 2d6 de dano adicional de precisão."},"slashing":{"title":"Talho Brutal","text":"O ataque causa 2d6 de dano cortante adicional."},"magic":{"title":"Amplificado","text":"O ataque causa 2d6 de dano adicional do mesmo tipo."}}},{"id":"h48","effects":{"bludgeoning":{"title":"Cabeça Zunindo","text":"O alvo fica ensurdecido e estupefato 1 até o fim do próximo turno dele."},"piercing":{"title":"Flecha no Joelho","text":"O alvo sofre –10 ft de penalidade de circunstância em todas as Velocidades até a arma ou munição ser retirada com uma ação de Interagir."},"slashing":{"title":"Até o Cabo","text":"O alvo fica desprevenido e sofre 1d6 de dano persistente de sangramento."},"magic":{"title":"Clarão e Estrondo","text":"O alvo fica cegado até o início do próximo turno dele e ensurdecido até o fim do próximo turno dele."}}},{"id":"h49","effects":{"bludgeoning":{"title":"Quebra-Ossos","text":"O alvo precisa passar num salvamento de Fortitude (sua CD de classe ou de magia), ou fica enfraquecido 2 e lento 1 até receber cura (enfraquecido 1 por 1 minuto num sucesso)."},"piercing":{"title":"Ponto Fatal","text":"Se depois deste ataque o alvo tiver 10 Pontos de Vida ou menos por nível, ele precisa passar num salvamento de Fortitude (sua CD de classe ou de magia), ou morre. Num sucesso, fica atordoado 1."},"slashing":{"title":"Decapitação","text":"Se o alvo tem cabeça e, depois deste ataque, tiver 10 Pontos de Vida ou menos por nível, ele precisa passar num salvamento de Fortitude (sua CD de classe ou de magia), ou morre. Num sucesso, sofre 2d6 de dano persistente de sangramento."},"magic":{"title":"Golpe Desintegrador","text":"Se este ataque deixar o alvo com 0 Pontos de Vida, ele vira cinzas. Senão, fica drenado 2."}}},{"id":"h50","effects":{"bludgeoning":{"title":"Abala-Terra","text":"O alvo e cada criatura adjacente a ele precisam passar num salvamento de Reflexos (sua CD de classe ou de magia), ou ficam prostrados."},"piercing":{"title":"Atravessou","text":"O ataque também acerta uma criatura logo atrás do alvo, em linha, que sofre os dados de dano da arma (sem dobrar)."},"slashing":{"title":"Corte Amplo","text":"Cada inimigo adjacente ao alvo sofre dano igual aos dados de dano da arma (sem dobrar)."},"magic":{"title":"Energia que Espalha","text":"Cada criatura adjacente ao alvo sofre dano igual ao número de dados de dano do ataque, do mesmo tipo."}}},{"id":"h51","effects":{"bludgeoning":{"title":"Instável","text":"O alvo fica desprevenido até o fim do próximo turno dele."},"piercing":{"title":"Ferroada","text":"O alvo sofre 1d4 de dano persistente de sangramento."},"slashing":{"title":"Arranhão","text":"O alvo sofre 1d4 de dano persistente de sangramento."},"magic":{"title":"Faísca","text":"O alvo sofre 1d4 de dano persistente do tipo do ataque."}}},{"id":"h52","effects":{"bludgeoning":{"title":"Pancada Lendária","text":"O alvo fica atordoado 1, prostrado e é empurrado 10 ft para longe de você."},"piercing":{"title":"Tiro Lendário","text":"Triplique os dados de dano da arma em vez de dobrá-los, e o alvo sofre 1d6 de dano persistente de sangramento."},"slashing":{"title":"Corte Lendário","text":"Triplique os dados de dano da arma em vez de dobrá-los, e o alvo fica desprevenido até o fim do próximo turno dele."},"magic":{"title":"Explosão Lendária","text":"Triplique os dados de dano em vez de dobrá-los, e o alvo fica ofuscado até o fim do próximo turno dele."}}}]},{"schemaVersion":1,"id":"critical-fumbles-pt","name":"Falhas Críticas","subtitle":"Baralho aberto de falhas críticas para PF2e (CC0)","theme":"red","categories":[{"id":"melee","name":"Corpo a corpo"},{"id":"ranged","name":"À distância"},{"id":"unarmed","name":"Desarmado"},{"id":"magic","name":"Magia"}],"cards":[{"id":"f01","effects":{"melee":{"title":"Mão Furada","text":"Você deixa cair a arma do ataque no seu espaço."},"ranged":{"title":"Munição no Chão","text":"Você deixa cair a munição: a próxima recarga desta arma leva uma ação de Interagir a mais."},"unarmed":{"title":"Dedos Torcidos","text":"Você sofre 1d4 de dano contundente e fica enfraquecido 1 até o fim do seu próximo turno."},"magic":{"title":"Chiado","text":"Você fica estupefato 1 até o fim do seu próximo turno."}}},{"id":"f02","effects":{"melee":{"title":"Esticou Demais","text":"Você fica desprevenido até o início do seu próximo turno."},"ranged":{"title":"Postura Torta","text":"Você fica desprevenido até o início do seu próximo turno."},"unarmed":{"title":"Guarda Aberta","text":"Você fica desprevenido até o início do seu próximo turno."},"magic":{"title":"Conjuração Distraída","text":"Você fica desprevenido até o início do seu próximo turno."}}},{"id":"f03","effects":{"melee":{"title":"Escorregou","text":"Você fica prostrado."},"ranged":{"title":"Tropeçou nos Pés","text":"Você fica prostrado."},"unarmed":{"title":"Perdeu o Apoio","text":"Você fica prostrado."},"magic":{"title":"Coice","text":"A magia dá um coice: você é empurrado 5 ft para longe do alvo e fica prostrado."}}},{"id":"f04","effects":{"melee":{"title":"Acertou um Aliado","text":"O seu ataque acerta um aliado adjacente a você ou ao alvo (escolha do Mestre), se houver, causando dano normal."},"ranged":{"title":"Fogo Amigo","text":"Faça o mesmo ataque contra um aliado a até 10 ft do alvo, se houver. Ele causa dano normal se acertar."},"unarmed":{"title":"Cotovelada no Aliado","text":"Um aliado adjacente a você, se houver, sofre dano igual ao dado de dano do seu ataque desarmado."},"magic":{"title":"Desviada","text":"A magia acerta um aliado a até 10 ft do alvo (escolha do Mestre), se houver, como se você o tivesse acertado."}}},{"id":"f05","effects":{"melee":{"title":"Pulso Torcido","text":"Você fica enfraquecido 1 até o fim do seu próximo turno."},"ranged":{"title":"Corda Estalou","text":"Você sofre 1d4 de dano cortante e fica desajeitado 1 até o fim do seu próximo turno."},"unarmed":{"title":"Dedos Esmagados","text":"Você fica enfraquecido 1 até o fim do seu próximo turno."},"magic":{"title":"Mãos Queimadas","text":"Você sofre 1d6 de dano do tipo da magia e fica desajeitado 1 até o fim do seu próximo turno."}}},{"id":"f06","effects":{"melee":{"title":"Arma Presa","text":"A sua arma fica presa no chão, numa parede ou no equipamento do alvo. Você precisa de uma ação de Interagir para soltá-la antes de Golpear com ela de novo."},"ranged":{"title":"Emperrou","text":"A sua arma emperra. Você precisa de uma ação de Interagir para destravá-la antes de Golpear com ela de novo."},"unarmed":{"title":"Pego","text":"O alvo segura o seu membro: você fica agarrado por ele até o fim do seu próximo turno ou até Escapar."},"magic":{"title":"Fios Embaraçados","text":"A próxima magia que você conjurar neste turno custa 1 ação a mais."}}},{"id":"f07","effects":{"melee":{"title":"Desequilibrado","text":"Você fica desprevenido e não pode usar reações até o início do seu próximo turno."},"ranged":{"title":"Saque Atrapalhado","text":"Você não pode usar reações até o início do seu próximo turno."},"unarmed":{"title":"Exagerou no Impulso","text":"Você não pode usar reações até o início do seu próximo turno."},"magic":{"title":"Foco Esvaziado","text":"Você não pode usar reações até o início do seu próximo turno."}}},{"id":"f08","effects":{"melee":{"title":"Ângulo Ruim","text":"Você sofre –2 de penalidade de circunstância na próxima jogada de ataque neste turno."},"ranged":{"title":"Perdeu a Mira","text":"Você sofre –2 de penalidade de circunstância em ataques à distância até o fim do seu próximo turno."},"unarmed":{"title":"Forma Desleixada","text":"Você sofre –2 de penalidade de circunstância nas jogadas de ataque até o fim do seu turno."},"magic":{"title":"Fórmula Embaralhada","text":"Você sofre –2 de penalidade de circunstância em ataques com magia até o fim do seu próximo turno."}}},{"id":"f09","effects":{"melee":{"title":"Perdeu a Pegada","text":"A sua arma voa 10 ft numa direção aleatória."},"ranged":{"title":"Aljava Derrubada","text":"Você derruba a munição: perde 1d4 unidades, e a próxima recarga leva uma ação de Interagir a mais."},"unarmed":{"title":"Passou do Ponto","text":"Você tropeça 5 ft numa direção aleatória. Esse movimento não provoca reações."},"magic":{"title":"Foco no Chão","text":"Você deixa cair o foco, pergaminho, varinha ou outro item que usou na magia."}}},{"id":"f10","effects":{"melee":{"title":"Distensão","text":"Você fica desajeitado 1 por 1 minuto."},"ranged":{"title":"Braço Forçado","text":"Você fica enfraquecido 1 por 1 minuto."},"unarmed":{"title":"Tornozelo Torcido","text":"Você sofre –10 ft de penalidade de circunstância em todas as Velocidades por 1 minuto."},"magic":{"title":"Enxaqueca","text":"Você fica estupefato 1 por 1 minuto."}}},{"id":"f11","effects":{"melee":{"title":"Corte em Si Mesmo","text":"Você se acerta: role os dados de dano da arma e sofra esse dano."},"ranged":{"title":"Ricocheteou","text":"O tiro ricocheteia: você sofre dano igual aos dados de dano da arma."},"unarmed":{"title":"Socou a Parede","text":"Você sofre dano igual ao dado de dano do seu ataque desarmado mais o seu modificador de Força."},"magic":{"title":"Saiu pela Culatra","text":"A magia acerta você em vez do alvo, mas você sofre metade do dano e nenhum outro efeito."}}},{"id":"f12","effects":{"melee":{"title":"Previsível","text":"O alvo recebe +2 de bônus de circunstância na CA contra os seus ataques até o fim do seu próximo turno."},"ranged":{"title":"Posição Revelada","text":"Se você estava escondido ou não detectado, passa a observado. Senão, fica desprevenido até o início do seu próximo turno."},"unarmed":{"title":"Lido Como um Livro","text":"O alvo recebe +2 de bônus de circunstância na CA contra os seus ataques desarmados até o fim do seu próximo turno."},"magic":{"title":"Mãos Brilhando","text":"Você emite luz plena num raio de 20 ft e não pode ficar oculto nem escondido até o fim do seu próximo turno."}}},{"id":"f13","effects":{"melee":{"title":"Girou Errado","text":"Você vira para o lado errado: fica desprevenido contra todas as criaturas até o início do seu próximo turno."},"ranged":{"title":"Ofuscado pelo Brilho","text":"Você fica ofuscado até o fim do seu próximo turno."},"unarmed":{"title":"Poeira nos Olhos","text":"Você fica ofuscado até o fim do seu próximo turno."},"magic":{"title":"Clarão na Cara","text":"Você fica cegado até o início do seu próximo turno."}}},{"id":"f14","effects":{"melee":{"title":"Arma Danificada","text":"A sua arma sofre dano igual aos próprios dados de dano (a Dureza se aplica)."},"ranged":{"title":"Haste Rachada","text":"A sua arma sofre 2d6 de dano (a Dureza se aplica)."},"unarmed":{"title":"Nós dos Dedos Roxos","text":"Você sofre 1d6 de dano contundente."},"magic":{"title":"Foco Sobrecarregado","text":"O seu foco ou varinha sofre 2d6 de dano (a Dureza se aplica). Se não usou nenhum, você sofre 1d6 de dano de força."}}},{"id":"f15","effects":{"melee":{"title":"Golpe Exaustivo","text":"Você fica fatigado até descansar por 10 minutos."},"ranged":{"title":"Cãibra no Braço","text":"Você fica desajeitado 1 até descansar por 10 minutos."},"unarmed":{"title":"Sem Fôlego","text":"Você fica fatigado até descansar por 10 minutos."},"magic":{"title":"Exaustão Arcana","text":"Você fica fatigado até descansar por 10 minutos."}}},{"id":"f16","effects":{"melee":{"title":"Golpe Desgovernado","text":"Você Anda 5 ft em direção ao alvo ou na direção do golpe (escolha do Mestre). Esse movimento provoca reações normalmente."},"ranged":{"title":"Puxou Demais","text":"Você não pode Golpear com esta arma de novo até o início do seu próximo turno."},"unarmed":{"title":"Membros Embolados","text":"Você fica desajeitado 1 e desprevenido até o início do seu próximo turno."},"magic":{"title":"Gesto Preso","text":"Você não pode Conjurar uma Magia de novo até o início do seu próximo turno."}}},{"id":"f17","effects":{"melee":{"title":"Confiança Abalada","text":"Você fica assustado 1."},"ranged":{"title":"Dúvida","text":"Você fica assustado 1."},"unarmed":{"title":"Humilhado","text":"Você fica assustado 1, e o alvo pode tentar Desmoralizar você como ação gratuita."},"magic":{"title":"Vislumbre do Além","text":"Você fica assustado 2."}}},{"id":"f18","effects":{"melee":{"title":"Abertura para o Inimigo","text":"O alvo pode fazer um Golpe contra você como reação."},"ranged":{"title":"Erro à Queima-Roupa","text":"Se houver um inimigo adjacente a você, ele pode fazer um Golpe contra você como reação."},"unarmed":{"title":"Contragolpe","text":"O alvo pode fazer um Golpe contra você como reação."},"magic":{"title":"Guarda Aberta","text":"Um inimigo que alcance você pode fazer um Golpe contra você como reação."}}},{"id":"f19","effects":{"melee":{"title":"Correia Arrebentada","text":"A sua armadura escorrega: você fica desajeitado 1 até gastar uma ação de Interagir para ajeitá-la."},"ranged":{"title":"Capa Enganchada","text":"Você fica imobilizado até gastar uma ação de Interagir para se soltar."},"unarmed":{"title":"Faixas Soltas","text":"As faixas ou luvas se soltam: você sofre –1 de penalidade de circunstância em ataques desarmados até gastar uma ação de Interagir para ajeitá-las."},"magic":{"title":"Componentes Espalhados","text":"Você deixa cair a bolsa de componentes ou outro item que segure, à escolha do Mestre."}}},{"id":"f20","effects":{"melee":{"title":"Ombro Deslocado","text":"Você fica enfraquecido 1 até receber cura."},"ranged":{"title":"Soltou Mal","text":"Você fica desajeitado 1 até o fim do seu próximo turno."},"unarmed":{"title":"Dedo Quebrado","text":"Você sofre –2 de penalidade de circunstância em ataques desarmados até receber cura."},"magic":{"title":"Mente Chamuscada","text":"Você fica estupefato 1 até receber cura ou descansar por 10 minutos."}}},{"id":"f21","effects":{"melee":{"title":"Levado pelo Impulso","text":"Você passa 5 ft além do alvo, para um espaço livre, se possível. Esse movimento provoca reações normalmente."},"ranged":{"title":"Recuou","text":"Você dá um Passo para trás ao atirar e fica prostrado se o espaço atrás for terreno difícil."},"unarmed":{"title":"Investida Exagerada","text":"Você fica prostrado num espaço adjacente ao alvo."},"magic":{"title":"Puxado pela Magia","text":"A magia puxa você 5 ft em direção ao alvo. Esse movimento provoca reações normalmente."}}},{"id":"f22","effects":{"melee":{"title":"Fio Cego","text":"A sua arma causa 1 de dano a menos por dado até você gastar 10 minutos cuidando dela."},"ranged":{"title":"Corda Empenada","text":"Você sofre –1 de penalidade de circunstância em ataques com esta arma até gastar 10 minutos consertando-a."},"unarmed":{"title":"Mãos Doloridas","text":"Os seus ataques desarmados causam 1 de dano a menos por dado até você descansar por 10 minutos."},"magic":{"title":"Trama Desgastada","text":"Você sofre –1 de penalidade de circunstância em ataques com magia até descansar por 10 minutos."}}},{"id":"f23","effects":{"melee":{"title":"Zumbido","text":"A arma bate na armadura com estrondo: você fica ensurdecido até o fim do seu próximo turno."},"ranged":{"title":"Clarão da Pólvora","text":"Você fica ofuscado e ensurdecido até o fim do seu próximo turno."},"unarmed":{"title":"Cabeçada Errada","text":"Você fica estupefato 1 e ofuscado até o fim do seu próximo turno."},"magic":{"title":"Falha Trovejante","text":"Você e cada criatura adjacente a você ficam ensurdecidos até o fim do seu próximo turno."}}},{"id":"f24","effects":{"melee":{"title":"Atordoado pelo Erro","text":"Você fica atordoado 1."},"ranged":{"title":"Hesitação","text":"Você fica lento 1 até o fim do seu próximo turno."},"unarmed":{"title":"Tonto","text":"Você fica atordoado 1."},"magic":{"title":"Branco","text":"Você fica atordoado 1."}}},{"id":"f25","effects":{"melee":{"title":"Acertou o Chão","text":"A arma acerta o chão. O quadrado à sua frente vira terreno difícil por causa dos detritos até ser limpo."},"ranged":{"title":"Munição Estragada","text":"As próximas 1d4 unidades de munição se estragam."},"unarmed":{"title":"Levantou Poeira","text":"Você e o alvo ficam ofuscados até o fim do seu turno."},"magic":{"title":"Surto Selvagem","text":"Uma explosão de 5 ft centrada num quadrado aleatório a até 10 ft de você se enche de faíscas inofensivas; quem estiver nela, incluindo você, fica ofuscado até o fim do seu próximo turno."}}},{"id":"f26","effects":{"melee":{"title":"Embolado no Equipamento","text":"Você fica desajeitado 1 até o fim do seu próximo turno."},"ranged":{"title":"Dedos Presos","text":"Você sofre 1d4 de dano cortante."},"unarmed":{"title":"Tropeço","text":"Você fica desprevenido até o fim do seu turno."},"magic":{"title":"Engasgo","text":"Você sofre 1d4 de dano do tipo da magia."}}},{"id":"f27","effects":{"melee":{"title":"Se Cortou","text":"Você sofre 1d4 de dano persistente de sangramento."},"ranged":{"title":"Chicotada da Corda","text":"Você sofre 1d4 de dano persistente de sangramento."},"unarmed":{"title":"Nó Aberto","text":"Você sofre 1d4 de dano persistente de sangramento."},"magic":{"title":"Resíduo Ardente","text":"Você sofre 1d4 de dano persistente do tipo da magia (fogo, se ela não tiver tipo)."}}},{"id":"f28","effects":{"melee":{"title":"Golpe Largo","text":"Você fica desprevenido e sofre –2 de penalidade de circunstância em Reflexos até o início do seu próximo turno."},"ranged":{"title":"Mira Trêmula","text":"Você fica desajeitado 1 até o fim do seu próximo turno."},"unarmed":{"title":"Pés Trocados","text":"Você fica desprevenido até o início do seu próximo turno e sofre –5 ft de penalidade de circunstância em todas as Velocidades até o fim do seu próximo turno."},"magic":{"title":"Estática Mental","text":"Você sofre –2 de penalidade de estado em Vontade até o fim do seu próximo turno."}}},{"id":"f29","effects":{"melee":{"title":"Desarmado","text":"O alvo pode tentar Desarmar você como ação gratuita, usando o modificador de Atletismo dele."},"ranged":{"title":"Flecha Aparada","text":"O alvo ou um inimigo adjacente pode aparar ou desviar a munição. Você não pode reaproveitá-la."},"unarmed":{"title":"Jogado no Chão","text":"O alvo pode tentar Derrubar você como ação gratuita."},"magic":{"title":"Magia Devolvida","text":"O alvo pode fazer um Golpe contra você como reação; se acertar, causa também 1d6 de dano do tipo da sua magia."}}},{"id":"f30","effects":{"melee":{"title":"Arma Partida","text":"A sua arma fica quebrada, a menos que seja mágica ou de material precioso; nesse caso, sofre 2d6 de dano (a Dureza se aplica)."},"ranged":{"title":"Braço do Arco Rachou","text":"A sua arma fica quebrada, a menos que seja mágica ou de material precioso; nesse caso, sofre 2d6 de dano (a Dureza se aplica)."},"unarmed":{"title":"Mão Quebrada","text":"Você sofre –2 de penalidade de circunstância em ataques desarmados e fica enfraquecido 1 até receber cura."},"magic":{"title":"Foco Queimado","text":"O seu foco, varinha ou cajado sofre 3d6 de dano (a Dureza se aplica). Se não usou nenhum, você fica estupefato 2 até o fim do seu próximo turno."}}},{"id":"f31","effects":{"melee":{"title":"Escudo Enroscado","text":"Se estiver com escudo, não pode Erguer Escudo até o início do seu próximo turno. Senão, fica desprevenido até lá."},"ranged":{"title":"Linha de Tiro Suja","text":"Você sofre –2 de penalidade de circunstância em ataques à distância contra outros alvos até o fim do seu próximo turno."},"unarmed":{"title":"Travado","text":"O alvo agarra você como ação gratuita, a menos que você seja bem-sucedido num salvamento de Reflexos contra a CD de Atletismo dele."},"magic":{"title":"Lábios Selados","text":"Você não pode Conjurar Magias que exijam fala até o fim do seu próximo turno."}}},{"id":"f32","effects":{"melee":{"title":"Recuperação Desajeitada","text":"Você fica desajeitado 1 até o fim do seu próximo turno."},"ranged":{"title":"Perdeu de Vista","text":"Você perde o alvo de vista: ele fica oculto para você até o fim do seu próximo turno."},"unarmed":{"title":"Tornozelo Virado","text":"Você sofre –10 ft de penalidade de circunstância em todas as Velocidades até o fim do seu próximo turno."},"magic":{"title":"Vista Embaçada","text":"Você fica ofuscado por 1 minuto."}}},{"id":"f33","effects":{"melee":{"title":"Cabo na Cara","text":"Você sofre 1d6 de dano contundente e fica ofuscado até o fim do seu próximo turno."},"ranged":{"title":"Coice da Arma","text":"Você sofre 1d6 de dano contundente e fica prostrado."},"unarmed":{"title":"Aterrissagem Ruim","text":"Você sofre 1d6 de dano contundente e fica prostrado."},"magic":{"title":"Retorno Arcano","text":"Você sofre 1d6 de dano de força por ranque da magia (máximo 5d6)."}}},{"id":"f34","effects":{"melee":{"title":"Distraído","text":"Você sofre –2 de penalidade de estado em Percepção até o fim do seu próximo turno."},"ranged":{"title":"Olhou para o Lado","text":"Você fica desprevenido contra o alvo até o fim do seu próximo turno."},"unarmed":{"title":"Perdido na Briga","text":"Você fica desprevenido contra criaturas que não sejam o alvo até o início do seu próximo turno."},"magic":{"title":"Palavras Que Ecoam","text":"Você fica fascinado pelo eco da sua própria magia até o fim do seu turno."}}},{"id":"f35","effects":{"melee":{"title":"Lado Errado","text":"Você bate com o cabo ou a parte chata: sofre dano contundente igual a um dado de dano da arma."},"ranged":{"title":"Flecha no Chapéu","text":"O tiro sobe e cai perto de você: você sofre 1d6 de dano perfurante."},"unarmed":{"title":"Mordeu a Língua","text":"Você sofre 1d4 de dano e não consegue falar até o fim do seu próximo turno."},"magic":{"title":"Pronúncia Errada","text":"A magia cria um efeito inofensivo e constrangedor, e você fica assustado 1."}}},{"id":"f36","effects":{"melee":{"title":"Esgotado","text":"Você fica lento 1 por 1 rodada."},"ranged":{"title":"Recarga Atrapalhada","text":"A próxima recarga, neste turno ou no próximo, leva 1 ação a mais."},"unarmed":{"title":"Ofegante","text":"Você fica lento 1 por 1 rodada."},"magic":{"title":"Mana Drenada","text":"Você fica lento 1 por 1 rodada."}}},{"id":"f37","effects":{"melee":{"title":"Arma Lançada","text":"A sua arma voa 2d4 × 5 ft para longe, na direção que o Mestre escolher."},"ranged":{"title":"Munição Espalhada","text":"Você derruba toda a munição solta no seu espaço. Juntá-la leva uma ação de Interagir."},"unarmed":{"title":"Escapou da Mão","text":"Você deixa cair um item que segure, à escolha do Mestre."},"magic":{"title":"Pergaminho Borrado","text":"Se conjurou de um pergaminho, ele se gasta sem efeito. Senão, você deixa cair um item que segure, à escolha do Mestre."}}},{"id":"f38","effects":{"melee":{"title":"Aliado no Caminho","text":"Um aliado adjacente, se houver, fica desprevenido até o início do seu próximo turno."},"ranged":{"title":"Aliado Assustado","text":"Um aliado a até 10 ft do alvo, se houver, fica assustado 1."},"unarmed":{"title":"Embolado com um Aliado","text":"Você e um aliado adjacente, se houver, ficam prostrados."},"magic":{"title":"Respingo da Magia","text":"Cada aliado adjacente a você, se houver, sofre 1d6 de dano do tipo da magia."}}},{"id":"f39","effects":{"melee":{"title":"Pé Virado","text":"Você fica prostrado e sofre –5 ft de penalidade de circunstância em todas as Velocidades por 1 minuto."},"ranged":{"title":"Tropeçou no Entulho","text":"Você fica prostrado."},"unarmed":{"title":"Virilha Distendida","text":"Você sofre –10 ft de penalidade de circunstância em todas as Velocidades até receber cura."},"magic":{"title":"Soluço de Levitação","text":"Você flutua 5 ft para cima e desce no fim do seu turno, ficando prostrado."}}},{"id":"f40","effects":{"melee":{"title":"Abalado","text":"Você fica assustado 1 e não pode reduzir para menos de 1 até o fim do seu próximo turno."},"ranged":{"title":"Perdeu a Coragem","text":"Você fica assustado 1."},"unarmed":{"title":"Choque de Dor","text":"Você fica enjoado 1."},"magic":{"title":"Sussurros","text":"Você fica assustado 1 e estupefato 1 até o fim do seu próximo turno."}}},{"id":"f41","effects":{"melee":{"title":"Se Arranhou","text":"Você sofre dano igual a um dado de dano da arma."},"ranged":{"title":"Lascas","text":"Você sofre 1d4 de dano perfurante."},"unarmed":{"title":"Esfolado","text":"Você sofre 1d4 de dano cortante."},"magic":{"title":"Choque Estático","text":"Você sofre 1d4 de dano de eletricidade."}}},{"id":"f42","effects":{"melee":{"title":"Bolsa Aberta","text":"A bolsa do cinto se abre: um consumível aleatório cai no seu espaço."},"ranged":{"title":"Aljava Virada","text":"A aljava ou bolsa de munição vira: 1d6 unidades caem no seu espaço."},"unarmed":{"title":"Mochila Solta","text":"A alça da mochila arrebenta: ela cai no seu espaço."},"magic":{"title":"Reagentes Derramados","text":"Um consumível aleatório que você carrega se estraga."}}},{"id":"f43","effects":{"melee":{"title":"Fora de Alcance","text":"Até o fim do seu próximo turno, você não pode fazer Golpes corpo a corpo contra o alvo sem antes dar um Passo."},"ranged":{"title":"Tiro Aberto","text":"O seu próximo Golpe à distância neste turno sofre –2 de penalidade de circunstância."},"unarmed":{"title":"Alcançou Demais","text":"Você fica desprevenido até o fim do seu turno."},"magic":{"title":"Dissipada","text":"O seu próximo ataque com magia neste turno sofre –2 de penalidade de circunstância."}}},{"id":"f44","effects":{"melee":{"title":"Braços Pesados","text":"Você fica enfraquecido 1 até o fim do seu próximo turno."},"ranged":{"title":"Mãos Tremendo","text":"Você fica desajeitado 1 até o fim do seu próximo turno."},"unarmed":{"title":"Drenado","text":"Você fica drenado 1."},"magic":{"title":"Sifão Invertido","text":"Você fica drenado 1."}}},{"id":"f45","effects":{"melee":{"title":"Chutou a Própria Canela","text":"Você sofre 1d6 de dano contundente e fica desprevenido até o início do seu próximo turno."},"ranged":{"title":"Fumaça nos Olhos","text":"Você fica ofuscado até o fim do seu próximo turno."},"unarmed":{"title":"Pé Errado","text":"Você fica prostrado."},"magic":{"title":"Vestes Fumegando","text":"Você sofre 1d6 de dano persistente de fogo."}}},{"id":"f46","effects":{"melee":{"title":"Perdeu o Ritmo","text":"Você não pode usar ações com o traço pressão até o fim do seu próximo turno."},"ranged":{"title":"Tiro Desperdiçado","text":"Este ataque conta como dois para a sua penalidade por ataques múltiplos."},"unarmed":{"title":"Sem Gás","text":"Este ataque conta como dois para a sua penalidade por ataques múltiplos."},"magic":{"title":"Gastou Demais","text":"Este ataque conta como dois para a sua penalidade por ataques múltiplos."}}},{"id":"f47","effects":{"melee":{"title":"Debatendo-se","text":"Cada criatura adjacente a você, aliada ou inimiga, sofre 1d4 de dano do tipo da sua arma."},"ranged":{"title":"Tiro Perdido","text":"O tiro acerta uma criatura aleatória a até 30 ft do alvo, que não seja o alvo, causando dano normal."},"unarmed":{"title":"Errou e Girou","text":"Você gira no lugar: até o início do seu próximo turno, você e cada criatura adjacente ficam desprevenidos uns contra os outros."},"magic":{"title":"Magia Selvagem","text":"A magia acerta uma criatura aleatória a até 30 ft do alvo (pode ser você), causando dano normal."}}},{"id":"f48","effects":{"melee":{"title":"Flanco Exposto","text":"Inimigos que flanqueiam você recebem +1 de bônus de circunstância nos ataques contra você até o início do seu próximo turno."},"ranged":{"title":"Silhueta à Vista","text":"Até o início do seu próximo turno, ataques à distância contra você recebem +1 de bônus de circunstância."},"unarmed":{"title":"Fora da Linha","text":"Você fica desprevenido até o início do seu próximo turno."},"magic":{"title":"Marca do Fracasso","text":"Até o início do seu próximo turno, inimigos recebem +1 de bônus de circunstância nos ataques contra você."}}},{"id":"f49","effects":{"melee":{"title":"Erro Catastrófico","text":"Você fica prostrado, deixa cair a arma e fica desprevenido até o início do seu próximo turno."},"ranged":{"title":"Arma Explode","text":"A sua arma sofre 3d6 de dano (a Dureza se aplica), e você sofre 1d6 de dano."},"unarmed":{"title":"Desabou","text":"Você fica prostrado e atordoado 1."},"magic":{"title":"Sobrecarga Mágica","text":"Você sofre 2d6 de dano de força e fica atordoado 1."}}},{"id":"f50","effects":{"melee":{"title":"Finta Desajeitada","text":"O alvo recebe +1 de bônus de circunstância na CA contra você até o fim do seu próximo turno."},"ranged":{"title":"Padrão Previsível","text":"O alvo recebe +1 de bônus de circunstância na CA contra os seus ataques à distância até o fim do encontro."},"unarmed":{"title":"Aprendeu o Seu Estilo","text":"O alvo recebe +1 de bônus de circunstância na CA contra os seus ataques desarmados até o fim do encontro."},"magic":{"title":"Proteção Despertada","text":"O alvo recebe +1 de bônus de estado nos salvamentos contra as suas magias até o fim do encontro."}}},{"id":"f51","effects":{"melee":{"title":"Por Pouco","text":"Nenhum efeito extra, mas você fica desprevenido até o fim do seu turno."},"ranged":{"title":"Quase","text":"Nenhum efeito extra, mas você não pode Golpear com esta arma de novo neste turno."},"unarmed":{"title":"Sacode a Poeira","text":"Nenhum efeito extra, mas você não pode usar reações até o início do seu próximo turno."},"magic":{"title":"Apagou à Toa","text":"Nenhum efeito extra, mas você fica estupefato 1 até o fim do seu turno."}}},{"id":"f52","effects":{"melee":{"title":"Trapalhada Lendária","text":"Você se acerta com a arma: sofre dano normal, fica prostrado e deixa cair a arma."},"ranged":{"title":"Disparo Lendário","text":"O tiro acerta você: sofre dano normal, e a arma emperra até você gastar uma ação de Interagir para destravá-la."},"unarmed":{"title":"Tombo Lendário","text":"Você fica prostrado, atordoado 1 e sofre 1d6 de dano contundente."},"magic":{"title":"Retorno Lendário","text":"A magia afeta você como se fosse o alvo, com salvamento básico se ela tiver salvamento."}}}]}]};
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
    defaultDecks: 'Baralhos padrão', defaultDecksDesc: 'Adiciona os baralhos completos de acertos e falhas críticas (52 cartas cada) em português ou inglês. Se já estiverem aqui, voltam ao texto original.', defaultDecksDone: 'Atlas Decks: baralhos padrão adicionados.', editDecks: 'Alterar baralhos', editDecksDesc: 'Criar, editar, importar e exportar baralhos e cartas.', openEditor: 'Abrir o editor',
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
    defaultDecks: 'Default decks', defaultDecksDesc: 'Adds the full critical hit and critical fumble decks (52 cards each) in Portuguese or English. If they are already here, they go back to the original text.', defaultDecksDone: 'Atlas Decks: default decks added.', editDecks: 'Change decks', editDecksDesc: 'Create, edit, import and export decks and cards.', openEditor: 'Open the editor',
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
    new Setting(el).setName(t('defaultDecks')).setDesc(t('defaultDecksDesc')).addButton(b=>b.setButtonText('Português').onClick(()=>p.addDefaultDecks('pt'))).addButton(b=>b.setButtonText('English').onClick(()=>p.addDefaultDecks('en')));
    new Setting(el).setName(t('editDecks')).setDesc(t('editDecksDesc')).addButton(b=>b.setButtonText(t('openEditor')).setCta().onClick(()=>p.openEditor()));
  }
}

/** 0.4: botão na bandeja, mesa sobre o mapa, editor, configurações e abertura automática pelas rolagens. */
class AtlasDecksPlugin extends Plugin {
  async onload(){
    const saved=await this.loadData();
    AD_LANG=obsidianLanguage();
    this.data=DeckEngine.create(DEFAULT_DECK_SETS[AD_LANG],saved);
    this.settings={...SETTINGS_DEFAULTS,...(saved?.settings??{}),custom:{...SETTINGS_DEFAULTS.custom,...(saved?.settings?.custom??{})}};
    delete this.settings.lang;
    if(this.settings.rules==='paizo')this.settings.rules='natural';
    this.queue=Promise.resolve();
    if(this.replaceDemoDecks())this.changed();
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
  /** Até a 0.4.0 vinham dois baralhos curtos de demonstração: troca-os pelos baralhos completos no idioma do Obsidian. */
  replaceDemoDecks(){
    const swaps={'pf2e-hit-demo':0,'pf2e-fumble-demo':1};
    let changed=false;
    this.data.decks=this.data.decks.map(d=>{
      if(!(d.id in swaps))return d;
      const next=DeckEngine.validate(DEFAULT_DECK_SETS[AD_LANG][swaps[d.id]]);
      if(this.data.decks.some(x=>x.id===next.id))return d;
      delete this.data.states[d.id];
      this.data.states[next.id]=DeckEngine.fresh(next);
      for(const key of ['hitDeck','fumbleDeck'])if(this.settings[key]===d.id)this.settings[key]=next.id;
      if(this.data.active===d.id)this.data.active=next.id;
      changed=true;
      return next;
    });
    return changed;
  }
  /** Adiciona (ou restaura ao original) os baralhos padrão de um idioma. */
  addDefaultDecks(lang){
    const decks=[...this.data.decks];
    for(const raw of DEFAULT_DECK_SETS[lang]){
      const i=decks.findIndex(d=>d.id===raw.id);
      const deck=DeckEngine.validate(raw);if(i>=0)decks[i]=deck;else decks.push(deck);
    }
    this.saveDecks(decks);
    new Notice(t('defaultDecksDone'));
    this.settingTab?.display();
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
