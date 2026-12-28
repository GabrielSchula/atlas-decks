"""Builds the four deck files in decks/ from the bilingual card lists in tools/cards/.
Run: python3 tools/make_decks.py  (then node build.mjs)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'cards'))
from hits_a import HITS_A
from hits_b import HITS_B
from fumbles_a import FUMBLES_A
from fumbles_b import FUMBLES_B

DECKS = {
    'hits': {
        'cards': HITS_A + HITS_B, 'theme': 'gold',
        'categories': ['bludgeoning', 'piercing', 'slashing', 'magic'],
        'en': {'name': 'Critical Hits', 'subtitle': 'Open critical hit deck for PF2e (CC0)',
               'categories': ['Bludgeoning', 'Piercing', 'Slashing', 'Bomb or Spell']},
        'pt': {'name': 'Acertos Críticos', 'subtitle': 'Baralho aberto de acertos críticos para PF2e (CC0)',
               'categories': ['Contundente', 'Perfurante', 'Cortante', 'Bomba ou magia']},
    },
    'fumbles': {
        'cards': FUMBLES_A + FUMBLES_B, 'theme': 'red',
        'categories': ['melee', 'ranged', 'unarmed', 'magic'],
        'en': {'name': 'Critical Fumbles', 'subtitle': 'Open critical fumble deck for PF2e (CC0)',
               'categories': ['Melee', 'Ranged', 'Unarmed', 'Spell']},
        'pt': {'name': 'Falhas Críticas', 'subtitle': 'Baralho aberto de falhas críticas para PF2e (CC0)',
               'categories': ['Corpo a corpo', 'À distância', 'Desarmado', 'Magia']},
    },
}

def build(kind, lang):
    spec = DECKS[kind]; loc = spec[lang]; t, x = (0, 1) if lang == 'en' else (2, 3)
    return {
        'schemaVersion': 1, 'id': f'critical-{kind}-{lang}', 'name': loc['name'], 'subtitle': loc['subtitle'],
        'theme': spec['theme'],
        'categories': [{'id': i, 'name': n} for i, n in zip(spec['categories'], loc['categories'])],
        'cards': [{'id': c[0], 'effects': {cat: {'title': e[t], 'text': e[x]} for cat, e in zip(spec['categories'], c[1:])}}
                  for c in spec['cards']],
    }

out = os.path.join(HERE, '..', 'decks')
for kind in DECKS:
    assert len(DECKS[kind]['cards']) == 52, kind
    for lang in ('en', 'pt'):
        with open(os.path.join(out, f'critical-{kind}.{lang}.json'), 'w', encoding='utf-8') as f:
            json.dump(build(kind, lang), f, ensure_ascii=False, indent=2); f.write('\n')
print('decks/: 4 files, 52 cards each')
