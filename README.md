# Atlas Decks

A **critical hit and critical fumble deck** for the Atlas VTT plugin in Obsidian. A button in the Atlas tray brings the deck up over the map. You click the deck to draw a card, and it flips with a card-game animation, in the style of Yu-Gi-Oh or Gwent. Optionally, the deck appears by itself when someone rolls a natural 20 or a natural 1 on an attack.

![Drawing a card](docs/draw.gif)

## Purpose

I built this plugin for my own **Pathfinder 2e (Remaster)** table, which plays Age of Ashes on Atlas VTT. I wanted a critical to feel like a moment at the table: the deck shows up on screen, everyone waits, the card comes out and flips. Writing the effect down in a side panel doesn't have that.

The engine works with any system. A deck is just a list of cards with one or more effect types, and you can build your own in the editor.

## About this project

- **Open source** ([MIT license](LICENSE)): use it, change it and share it freely.
- **Vibe coded**: written in conversation with an AI (Claude) and tested at my table. It works for me, but it has not had the review a professional project would get. If something breaks, please open an issue or send a pull request.
- It started as a personal tool. I'm sharing it because it might be useful to other people.

## Features

| | |
|---|---|
| ![Tray menu](docs/menu.png) | **Atlas tray**: pick *Critical hits* or *Critical fumbles* and see how many cards are left. The menu also has *Reshuffle*, the *Discard* pile (review the cards that came out and show one again) and a ⚙ for the settings. |
| ![3D deck](docs/deck.png) | **Table over the map**: the deck sits in the centre, angled and with thickness, and a ghost of the next card rises from it. The real card only comes out when you click. |
| ![Revealed card](docs/card.png) | **Card**: it comes out face down, straightens and flips with a flash and sparks. A fumble card shakes. The front shows the effect for each type (for example bludgeoning, piercing, slashing and magic). Close it with a click on the card, a click outside or Esc. |

![Deck editor](docs/editor.png)

**Deck editor**: create, duplicate and delete decks, and import or export JSON. Set each deck's name, subtitle and theme (gold, red, blue or violet). Within a deck, add, rename and remove effect types. For cards, add, duplicate, reorder, delete and search them, and write a title and effect for each type.

The screenshots show the interface in Portuguese. It switches to English when Obsidian is in English.

### Settings

Open them from the ⚙ in the menu or from *Settings → Atlas Decks*.

- **Repeat cards**: the deck never runs out. Once every card has been drawn, it reshuffles.
- **Trigger rules**:
  - **Natural critical**: only counts when the attack's d20 lands on a natural 20 (opens the hit deck) or a natural 1 (opens the fumble deck).
  - **Custom rules**: uses the PF2e degrees of success, where beating or missing the AC by 10 also counts as a critical. You choose hits and/or fumbles, naturals only or not, and whose rolls count: everyone, players only or enemies only.
  - **No automation**: the deck only opens from the tray button.
- **Hit deck / Fumble deck**: which deck opens in each case.
- **Show in the log**: posts the card to the Atlas online table log, which players can also see.
- **Change decks**: opens the editor.

The interface language follows Obsidian's: Portuguese when Obsidian is in Portuguese, English otherwise.

## Installation

**Requirements:** Obsidian 1.8.7 or newer, on desktop (it does not work on mobile), with the **Atlas VTT** plugin installed.

### Manual
1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](../../releases/latest).
2. Put the three files in `<your vault>/.obsidian/plugins/atlas-decks/`.
3. Reopen Obsidian and enable **Atlas Decks** under *Settings → Community plugins*.

### With BRAT
In the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin, use *Add beta plugin* with `GabrielSchula/atlas-decks`.

## How the automation recognises an attack

The plugin listens to Atlas rolls (the `dice-rolled` event). A roll counts as an attack when it has **one d20** and **a marked target AC**. That AC comes from the Tabletop QoL target field, which is also used by my [Atlas VTT Connect fork](https://github.com/GabrielSchula/atlas-vtt-connect) and by "attack with target" plugins. Saves, skill checks, initiative and damage are ignored. A d20 roll without a marked target does not open the deck; in that case, use the tray button.

In the custom rules, a "player" is a character-type token, or a token whose sheet sits in a `characters/` or `players/` folder.

## Cards and copyright

The bundled cards are **homemade demo effects** written for this project. They are **not** Paizo's *Critical Hit Deck* or *Critical Fumble Deck*. If you own the official decks, you can type your cards into the editor for personal use. Please don't publish the official text.

This is an independent project and is **not affiliated** with Paizo Inc. or the authors of Atlas VTT. Pathfinder is a trademark of Paizo Inc.

## Development

There is no real build step and there are no dependencies. The code lives in `src/`, and `node build.mjs` joins it into `main.js`, which is the file Obsidian loads.

```
src/engine.js    engine: validate, shuffle, draw, discard
src/defaults.js  demo decks
src/i18n.js      Portuguese and English strings
src/rules.js     when a roll opens the deck
src/ui.js        tray menu and the table with the animation
src/editor.js    deck editor
src/plugin.js    Obsidian plugin: settings, Atlas, log
styles.css       look and animations
examples/        example decks in JSON
```

Tests: `node tests/test-engine.cjs` and `node tests/test-rules.cjs`.

### Deck format (JSON)

```json
{
  "schemaVersion": 1,
  "id": "my-deck",
  "name": "Critical hits",
  "subtitle": "My table",
  "theme": "gold",
  "categories": [{ "id": "melee", "name": "Melee" }, { "id": "magic", "name": "Magic" }],
  "cards": [
    { "id": "c1", "effects": {
      "melee": { "title": "Clean strike", "text": "The target is off-guard until the end of its next turn." },
      "magic": { "title": "Arcane echo", "text": "The target is stunned 1." }
    } }
  ]
}
```

Themes: `gold`, `red`, `blue` and `violet`. A deck counts as a fumble deck when its id or name contains "fumble" or "falha" (or, failing that, when its theme is `red`); otherwise it is a hit deck.
