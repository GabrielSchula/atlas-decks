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
