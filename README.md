# Atlas Decks

*[English below](#english)*

Baralho de **acertos e falhas críticas** para o Atlas VTT no Obsidian. Um botão na bandeja do Atlas abre o baralho sobre o mapa. Para puxar uma carta, você clica no baralho, e ela vira com uma animação de jogo de cartas, no estilo de Yu-Gi-Oh e Gwent. Se você quiser, o baralho também aparece sozinho quando alguém tira 20 ou 1 natural num ataque.

![Puxando uma carta](docs/draw.gif)

## Objetivo

Fiz este plugin para a minha mesa de **Pathfinder 2e (Remaster)**, que joga a Era das Cinzas no Atlas VTT. Eu queria que um crítico fosse um momento da sessão: o baralho aparece na tela, todo mundo espera, a carta sai e vira. Anotar o efeito numa aba lateral não tem essa graça.

O motor serve para qualquer sistema. Um baralho é só uma lista de cartas com um ou mais tipos de efeito, e você monta o seu no editor.

## Sobre o projeto

- **Projeto aberto** ([licença MIT](LICENSE)): use, mude e redistribua à vontade.
- **Feito com vibe coding**: escrito em conversa com IA (Claude) e testado na minha mesa. Funciona para mim, mas não passou pela revisão que um projeto profissional teria. Se algo quebrar, abra uma *issue* ou mande um *pull request*.
- Nasceu para uso pessoal. Compartilho porque pode servir a mais gente.

## O que ele faz

| | |
|---|---|
| ![Menu da bandeja](docs/menu.png) | **Bandeja do Atlas**: escolha *Acertos críticos* ou *Falhas críticas* e veja quantas cartas restam. O menu também tem *Reembaralhar*, o *Descarte* (rever as cartas que já saíram e mostrar de novo) e a ⚙ das configurações. |
| ![Baralho 3D](docs/deck.png) | **Mesa sobre o mapa**: o baralho fica no centro, em ângulo e com espessura, e um reflexo da carta sobe. A carta real só sai quando você clica. |
| ![Carta revelada](docs/card.png) | **Carta**: sai de costas, endireita e vira com clarão e faíscas. Na falha, a carta treme. A frente mostra o efeito de cada tipo (por exemplo, contundente, perfurante, cortante e magia). Ela fecha com um clique, um clique fora ou Esc. |

![Editor de baralhos](docs/editor.png)

**Editor de baralhos**: crie, duplique e apague baralhos, e importe ou exporte JSON. Escolha o nome, o subtítulo e o tema (dourado, vermelho, azul ou violeta). No baralho você adiciona, renomeia e tira tipos de efeito. Nas cartas você adiciona, duplica, reordena, apaga e busca, e escreve o título e o efeito de cada tipo.

### Configurações

Abra pela ⚙ ou em *Configurações → Atlas Decks*.

- **Repetir cartas**: o baralho nunca acaba. Quando todas as cartas saíram, ele embaralha de novo.
- **Regras para ativar o baralho**:
  - **Crítico natural**: só vale quando o d20 do ataque cai em 20 natural (abre o baralho de acertos) ou em 1 natural (abre o de falhas).
  - **Regras customizadas**: usa o grau de sucesso do PF2e, em que passar ou errar a CA por 10 também é crítico. Você escolhe acertos e/ou falhas, só 20/1 natural ou não, e de quem são as rolagens: todos, só jogadores ou só inimigos.
  - **Sem automação**: o baralho só abre pelo botão.
- **Baralho dos acertos / das falhas**: qual baralho abre em cada caso.
- **Mostrar no log**: escreve a carta no log da mesa online do Atlas, que os jogadores também veem.
- **Alterar baralhos**: abre o editor.

O idioma segue o do Obsidian: português se ele estiver em português, inglês nos outros idiomas.

## Instalação

**Requisitos:** Obsidian 1.8.7 ou mais novo, no computador (não funciona no celular), com o plugin **Atlas VTT** instalado.

### Manual
1. Baixe `main.js`, `manifest.json` e `styles.css` da [última versão](../../releases/latest) ou da raiz deste repositório.
2. Coloque os três arquivos em `<seu cofre>/.obsidian/plugins/atlas-decks/`.
3. Reabra o Obsidian e ative **Atlas Decks** em *Configurações → Plugins da comunidade*.

### Com o BRAT
No plugin [BRAT](https://github.com/TfTHacker/obsidian42-brat), use *Add beta plugin* com `GabrielSchula/atlas-decks`.

## Como a automação reconhece um ataque

O plugin lê as rolagens do Atlas (o evento `dice-rolled`). Uma rolagem conta como ataque quando tem **um d20** e **uma CA de alvo marcada**. Essa CA vem do campo de alvo do Tabletop QoL, usado também pelo meu [fork do Atlas VTT Connect](https://github.com/GabrielSchula/atlas-vtt-connect) e por plugins de "ataque com alvo". Salvamentos, perícias, iniciativa e dano não contam. Uma rolagem de d20 sem alvo marcado não abre o baralho; nesse caso use o botão da bandeja.

Nas regras customizadas, "jogador" é o token do tipo personagem, ou com ficha numa pasta `characters/` ou `players/`.

## Cartas e direitos autorais

As cartas que vêm junto são **efeitos caseiros de demonstração**, escritos para este projeto. Elas **não** são o *Critical Hit Deck* nem o *Critical Fumble Deck* da Paizo. Se você tem os baralhos oficiais, pode digitar as suas cartas no editor para uso pessoal. Só não publique o texto oficial.

Este projeto é independente e **não tem ligação** com a Paizo Inc. nem com os autores do Atlas VTT. Pathfinder é marca registrada da Paizo Inc.

## Para quem quer mexer no código

Não há etapa de compilação complexa nem dependências. O código fica em `src/`, e o `node build.mjs` junta tudo em `main.js`, que é o arquivo que o Obsidian carrega.

```
src/engine.js    motor: validar, embaralhar, puxar, descartar
src/defaults.js  baralhos de demonstração
src/i18n.js      textos em português e inglês
src/rules.js     quando uma rolagem abre o baralho
src/ui.js        menu da bandeja e mesa com a animação
src/editor.js    editor de baralhos
src/plugin.js    plugin do Obsidian: configurações, Atlas, log
styles.css       visual e animações
examples/        baralhos de exemplo em JSON
```

Testes: `node tests/test-engine.cjs` e `node tests/test-rules.cjs`.

### Formato do baralho (JSON)

```json
{
  "schemaVersion": 1,
  "id": "meu-baralho",
  "name": "Acertos críticos",
  "subtitle": "Minha mesa",
  "theme": "gold",
  "categories": [{ "id": "melee", "name": "Corpo a corpo" }, { "id": "magic", "name": "Magia" }],
  "cards": [
    { "id": "c1", "effects": {
      "melee": { "title": "Golpe certeiro", "text": "O alvo fica desprevenido até o fim do próximo turno dele." },
      "magic": { "title": "Eco arcano", "text": "O alvo fica atordoado 1." }
    } }
  ]
}
```

Temas: `gold`, `red`, `blue` e `violet`. O baralho é de falhas quando o id ou o nome tem "fumble" ou "falha" (ou, sem isso, quando o tema é `red`); senão é de acertos.

---

## English

**Atlas Decks** is a critical hit and critical fumble deck for Atlas VTT in Obsidian. A button in the Atlas tray brings up the deck over the map. You click the deck to draw a card, and it flips with a card-game animation (think Yu-Gi-Oh or Gwent). Optionally, the deck appears by itself when someone rolls a natural 20 or a natural 1 on an attack.

**Why:** I built it for my own **Pathfinder 2e (Remaster)** table, which plays Age of Ashes on Atlas VTT. I wanted a crit to feel like a moment at the table. The engine is system-agnostic, and you can build any deck in the editor.

**About:** this is an open project (MIT) and it was **vibe coded**: written in conversation with an AI (Claude) and tested at my table. It works for me, but it has not had a professional review. Issues and pull requests are welcome.

**Features:**
- Tray menu with draws remaining, reshuffle and discard history.
- 3D deck at the centre of the map. The card only comes out when you click.
- Flip animation, and a card front that shows one effect per damage type.
- Deck editor, with JSON import and export.

**Settings:**
- **Repeat cards**: the deck never runs out and reshuffles when it is empty.
- **Trigger rules**:
  - **Natural critical**: natural 20 or natural 1 on an attack only.
  - **Custom**: PF2e degrees of success, with filters for hits and fumbles, naturals only, and players or enemies.
  - **No automation.**
- **Show in the log**: posts each card to the Atlas online table log.

The interface follows Obsidian's language: Portuguese or English.

**Install:** copy `main.js`, `manifest.json` and `styles.css` into `.obsidian/plugins/atlas-decks/`, or add `GabrielSchula/atlas-decks` with BRAT. It needs Obsidian 1.8.7+ (desktop) and the Atlas VTT plugin.

**Attack detection:** a roll counts as an attack when it has one d20 and a marked target AC (the Tabletop QoL target field, also used by the Atlas VTT Connect fork). Saves, skills, initiative and damage are ignored.

**Cards and copyright:** the bundled cards are homemade demo effects, **not** Paizo's Critical Hit or Critical Fumble Deck. Do not publish official card text. This project is not affiliated with Paizo Inc. or the Atlas VTT authors. Pathfinder is a trademark of Paizo Inc.
