// Hand-authored levels. Distances are in world pixels (320 px = one screen).
// Fires are placed on the ground; the hose can reach anywhere on screen.
// Water bottles hang above the ground so the lower player has to jump for them.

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
      "Water is beperkt. Spring onderweg naar de zwevende flessen om bij te tanken."
    ],
    fires: [
      { x: 650, type: "camp" },
      { x: 1060, type: "wide" },
      { x: 1500, type: "camp" },
      { x: 1870, type: "barrel" },
      { x: 2260, type: "wide" },
      { x: 2690, type: "camp" },
      { x: 3090, type: "barrel" }
    ],
    bottles: [
      { x: 860, height: 40 },
      { x: 1685, height: 46 },
      { x: 2475, height: 42 },
      { x: 3300, height: 48 }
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
      "De tank raakt leeg: spring naar flessen voordat je water op is."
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
    ],
    bottles: [
      { x: 780, height: 40 },
      { x: 1500, height: 46 },
      { x: 2245, height: 42 },
      { x: 2985, height: 48 },
      { x: 3650, height: 40 }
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
      "Pak vlak voor een muur een fles: zonder water kom je niet verder."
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
    ],
    bottles: [
      { x: 730, height: 40 },
      { x: 1415, height: 48 },
      { x: 2165, height: 42 },
      { x: 2950, height: 46 },
      { x: 3650, height: 40 }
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
      "Spring naar flessen om de tank te vullen; mik daarna weer op de muren."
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
    ],
    bottles: [
      { x: 700, height: 40 },
      { x: 1325, height: 46 },
      { x: 1650, height: 50 },
      { x: 2335, height: 42 },
      { x: 2965, height: 48 },
      { x: 3905, height: 40 }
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
      "De tank is klein. Pak elke fles onderweg en bewaar water voor de muren."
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
    ],
    bottles: [
      { x: 670, height: 40 },
      { x: 1570, height: 48 },
      { x: 2230, height: 42 },
      { x: 2850, height: 48 },
      { x: 3500, height: 42 },
      { x: 4100, height: 50 }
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
    height: 84,
    hp: 92,
    blocks: true,
    label: "vuurmuur"
  },
  giant: {
    width: 66,
    height: 96,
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
