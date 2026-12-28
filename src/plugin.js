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
