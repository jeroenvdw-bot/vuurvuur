// Hand-authored levels. Distances are in world pixels (320 px = one screen).
// Fires are placed on the ground; the hose can reach anywhere on screen.

export const LEVELS = [
  {
    id: 1,
    name: "Proeftuin",
    tagline: "Een rustige eerste kennismaking met vuur en water.",
    theme: "meadow",
    length: 3600,
    speed: 78,
    targetTime: 50,
    intro: [
      "Onder: tik waar dan ook in het onderste vlak om te springen.",
      "Boven: houd je vinger in het bovenste vlak en sleep links of rechts om te richten.",
      "Blus een brand voordat je hem raakt. Of spring er met een goede timing overheen."
    ],
    fires: [
      { x: 650, type: "camp" },
      { x: 1060, type: "wide" },
      { x: 1500, type: "camp" },
      { x: 1870, type: "barrel" },
      { x: 2260, type: "wide" },
      { x: 2690, type: "camp" },
      { x: 3090, type: "barrel" }
    ]
  },
  {
    id: 2,
    name: "Houtstapel",
    tagline: "Bredere vlammen vragen om een natte aanpak.",
    theme: "forest",
    length: 3900,
    speed: 82,
    targetTime: 52,
    intro: [
      "Brede branden zijn lastiger om over heen te springen.",
      "Laat de bovenste speler de grootste vlammen vooraf nat spuiten.",
      "Water blijft stromen zolang de vinger op het scherm rust."
    ],
    fires: [
      { x: 620, type: "camp" },
      { x: 940, type: "wide" },
      { x: 1320, type: "barrel" },
      { x: 1680, type: "wide" },
      { x: 2070, type: "camp" },
      { x: 2420, type: "wide" },
      { x: 2800, type: "barrel" },
      { x: 3170, type: "wide" },
      { x: 3480, type: "camp" }
    ]
  },
  {
    id: 3,
    name: "Fabriek",
    tagline: "Hoge vuurmuren kun je niet springen. Samenwerken dus.",
    theme: "factory",
    length: 4300,
    speed: 86,
    targetTime: 56,
    intro: [
      "Een hoge vuurmuur stopt het personage. Alleen water kan erdoorheen.",
      "Blijf richten terwijl het personage dichterbij komt.",
      "Een geblusd obstakel verdwijnt: er is dan geen sprong meer nodig."
    ],
    fires: [
      { x: 560, type: "camp" },
      { x: 900, type: "barrel" },
      { x: 1250, type: "wide" },
      { x: 1580, type: "wall", required: true },
      { x: 1980, type: "barrel" },
      { x: 2350, type: "wide" },
      { x: 2740, type: "wall", required: true },
      { x: 3160, type: "barrel" },
      { x: 3510, type: "wide" },
      { x: 3820, type: "camp" }
    ]
  },
  {
    id: 4,
    name: "Dorp in brand",
    tagline: "Te veel branden, te weinig tijd. Kies je doelen.",
    theme: "village",
    length: 4700,
    speed: 90,
    targetTime: 59,
    intro: [
      "Niet elke brand hoeft geblust te worden: sommige zijn prima te springen.",
      "Bewaar je water voor de hoge vuurmuren met het waarschuwingsbord.",
      "De onderste speler kan blijven doorgaan, ook als de bovenste speler even mist."
    ],
    fires: [
      { x: 540, type: "camp" },
      { x: 860, type: "wide" },
      { x: 1170, type: "barrel" },
      { x: 1480, type: "camp" },
      { x: 1820, type: "wall", required: true },
      { x: 2170, type: "wide" },
      { x: 2500, type: "barrel" },
      { x: 2840, type: "camp" },
      { x: 3090, type: "wall", required: true },
      { x: 3440, type: "wide" },
      { x: 3740, type: "barrel" },
      { x: 4070, type: "camp" }
    ]
  },
  {
    id: 5,
    name: "De grote brand",
    tagline: "Het laatste vuur is enorm. Laat het niet winnen.",
    theme: "night",
    length: 5200,
    speed: 94,
    targetTime: 62,
    intro: [
      "De finale: een reusachtige brand verspert de weg.",
      "Richt meteen zodra het vuur in beeld komt en houd de straal erop.",
      "Als het personage een brandmuur raakt, verlies je een hart. Blijf dus blussen!"
    ],
    fires: [
      { x: 520, type: "camp" },
      { x: 820, type: "wide" },
      { x: 1120, type: "barrel" },
      { x: 1420, type: "camp" },
      { x: 1720, type: "wall", required: true },
      { x: 2070, type: "wide" },
      { x: 2380, type: "barrel" },
      { x: 2700, type: "camp" },
      { x: 3000, type: "wall", required: true },
      { x: 3340, type: "wide" },
      { x: 3650, type: "barrel" },
      { x: 3960, type: "camp" },
      { x: 4220, type: "wall", required: true },
      { x: 4650, type: "giant", required: true }
    ]
  }
];

export const FIRE_TYPES = {
  camp: {
    width: 24,
    height: 25,
    hp: 34,
    blocks: false,
    label: "kampvuur"
  },
  wide: {
    width: 44,
    height: 29,
    hp: 54,
    blocks: false,
    label: "brede brand"
  },
  barrel: {
    width: 22,
    height: 38,
    hp: 62,
    blocks: false,
    label: "brandend vat"
  },
  wall: {
    width: 30,
    height: 70,
    hp: 92,
    blocks: true,
    label: "vuurmuur"
  },
  giant: {
    width: 66,
    height: 82,
    hp: 145,
    blocks: true,
    label: "grote brand"
  }
};

export function levelById(id) {
  return LEVELS.find((level) => level.id === id) || LEVELS[0];
}

export function fireSpec(fire, level) {
  const type = FIRE_TYPES[fire.type] || FIRE_TYPES.camp;
  return {
    ...fire,
    ...type,
    id: `${level.id}:${fire.x}`,
    required: Boolean(fire.required || type.blocks),
    worldX: fire.x,
    maxHp: type.hp,
    hp: type.hp
  };
}
