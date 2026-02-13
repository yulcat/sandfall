/**
 * Sandfall — Element Definitions
 * Each element: type id, name, behavior, density, colors, interactions
 */

// Element type constants
export const Type = Object.freeze({
  EMPTY:     0,
  SAND:      1,
  WATER:     2,
  STONE:     3,
  FIRE:      4,
  OIL:       5,
  STEAM:     6,
  WOOD:      7,
  ACID:      8,
  LAVA:      9,
  PLANT:     10,
  GUNPOWDER: 11,
  SMOKE:     12,
  EMBER:     13,
  SPAWNER:   14,
});

// Behavior categories
export const Behavior = Object.freeze({
  NONE:   0,  // Empty
  STATIC: 1,  // Stone, Wood, Plant
  POWDER: 2,  // Sand, Gunpowder
  LIQUID: 3,  // Water, Oil, Acid, Lava
  GAS:    4,  // Steam, Smoke
  FIRE:   5,  // Fire, Ember (special)
});

// Pack RGBA into Uint32 (little-endian: ABGR)
export function packColor(r, g, b, a = 255) {
  return (a << 24) | (b << 16) | (g << 8) | r;
}

function clamp(v, lo = 0, hi = 255) {
  return v < lo ? lo : v > hi ? hi : v;
}

function randInt(lo, hi) {
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

// Element definitions
export const Elements = [
  /* 0: EMPTY */ {
    name: 'Eraser', icon: '✕', key: 'x',
    behavior: Behavior.NONE, density: 0,
    flammable: false, dissolvable: false,
    baseColor: [18, 18, 30], colorVar: 0,
    maxLife: 0, spread: 0,
  },
  /* 1: SAND */ {
    name: 'Sand', icon: '⏳', key: '1',
    behavior: Behavior.POWDER, density: 8,
    flammable: false, dissolvable: true,
    baseColor: [194, 178, 128], colorVar: 18,
    maxLife: 0, spread: 0,
  },
  /* 2: WATER */ {
    name: 'Water', icon: '💧', key: '2',
    behavior: Behavior.LIQUID, density: 5,
    flammable: false, dissolvable: false,
    baseColor: [40, 120, 220], colorVar: 20,
    maxLife: 0, spread: 5,
  },
  /* 3: STONE */ {
    name: 'Stone', icon: '🪨', key: '3',
    behavior: Behavior.STATIC, density: 99,
    flammable: false, dissolvable: true,
    baseColor: [128, 128, 128], colorVar: 15,
    maxLife: 0, spread: 0,
  },
  /* 4: FIRE */ {
    name: 'Fire', icon: '🔥', key: '4',
    behavior: Behavior.FIRE, density: 1,
    flammable: false, dissolvable: false,
    baseColor: [255, 100, 20], colorVar: 30,
    maxLife: 40, spread: 0,
  },
  /* 5: OIL */ {
    name: 'Oil', icon: '🛢️', key: '5',
    behavior: Behavior.LIQUID, density: 3,
    flammable: true, dissolvable: true,
    baseColor: [60, 30, 10], colorVar: 10,
    maxLife: 0, spread: 4,
  },
  /* 6: STEAM */ {
    name: 'Steam', icon: '♨️', key: '6',
    behavior: Behavior.GAS, density: -2,
    flammable: false, dissolvable: false,
    baseColor: [190, 210, 230], colorVar: 15,
    maxLife: 120, spread: 3,
  },
  /* 7: WOOD */ {
    name: 'Wood', icon: '🪵', key: '7',
    behavior: Behavior.STATIC, density: 99,
    flammable: true, dissolvable: true,
    baseColor: [139, 90, 43], colorVar: 18,
    maxLife: 0, spread: 0,
  },
  /* 8: ACID */ {
    name: 'Acid', icon: '🧪', key: '8',
    behavior: Behavior.LIQUID, density: 6,
    flammable: false, dissolvable: false,
    baseColor: [50, 255, 50], colorVar: 25,
    maxLife: 0, spread: 3,
  },
  /* 9: LAVA */ {
    name: 'Lava', icon: '🌋', key: '9',
    behavior: Behavior.LIQUID, density: 10,
    flammable: false, dissolvable: false,
    baseColor: [220, 60, 10], colorVar: 25,
    maxLife: 0, spread: 1,
  },
  /* 10: PLANT */ {
    name: 'Plant', icon: '🌿', key: '0',
    behavior: Behavior.STATIC, density: 99,
    flammable: true, dissolvable: true,
    baseColor: [34, 140, 34], colorVar: 20,
    maxLife: 0, spread: 0,
  },
  /* 11: GUNPOWDER */ {
    name: 'Gunpowder', icon: '💣', key: 'g',
    behavior: Behavior.POWDER, density: 7,
    flammable: true, dissolvable: true,
    baseColor: [55, 55, 55], colorVar: 10,
    maxLife: 0, spread: 0,
  },
  /* 12: SMOKE */ {
    name: 'Smoke', icon: '💨', key: 's',
    behavior: Behavior.GAS, density: -1,
    flammable: false, dissolvable: false,
    baseColor: [100, 100, 100], colorVar: 20,
    maxLife: 80, spread: 2,
  },
  /* 13: EMBER */ {
    name: 'Ember', icon: '✦', key: null,
    behavior: Behavior.FIRE, density: 2,
    flammable: false, dissolvable: false,
    baseColor: [200, 80, 10], colorVar: 20,
    maxLife: 60, spread: 0,
  },
  /* 14: SPAWNER */ {
    name: 'Source', icon: '⊕', key: null,
    behavior: Behavior.STATIC, density: 99,
    flammable: false, dissolvable: false,
    baseColor: [255, 255, 255], colorVar: 0,
    maxLife: 0, spread: 0,
    isSpawner: true,
  },
];

// Background color (empty cells)
export const BG_COLOR = packColor(18, 18, 30);

/**
 * Generate a random color for a given element type
 */
export function generateColor(type) {
  const el = Elements[type];
  if (!el) return BG_COLOR;
  if (type === Type.EMPTY) return BG_COLOR;

  const [r, g, b] = el.baseColor;
  const v = el.colorVar;

  if (type === Type.FIRE) {
    // Fire coloring — bright core, random flicker
    const heat = Math.random();
    if (heat > 0.85) {
      // Hot white-yellow core
      return packColor(255, clamp(Math.round(220 + Math.random() * 35)), clamp(Math.round(100 + Math.random() * 80)));
    }
    return packColor(
      clamp(Math.round(200 + Math.random() * 55)),
      clamp(Math.round(60 + heat * 140)),
      clamp(Math.round(heat * heat * 40)),
    );
  }

  if (type === Type.LAVA) {
    const heat = Math.random();
    return packColor(
      clamp(Math.round(180 + heat * 75)),
      clamp(Math.round(30 + heat * 80)),
      clamp(Math.round(heat * 30)),
    );
  }

  if (type === Type.EMBER) {
    const heat = Math.random();
    return packColor(
      clamp(Math.round(150 + heat * 105)),
      clamp(Math.round(40 + heat * 60)),
      clamp(Math.round(heat * 20)),
    );
  }

  return packColor(
    clamp(r + randInt(-v, v)),
    clamp(g + randInt(-v, v)),
    clamp(b + randInt(-v, v)),
  );
}

/**
 * Check if typeA can displace typeB (based on density and behavior)
 * Powders/liquids can displace lighter liquids
 */
export function canDisplace(typeA, typeB) {
  if (typeB === Type.EMPTY) return true;
  const a = Elements[typeA];
  const b = Elements[typeB];
  if (!a || !b) return false;
  // Only powders and liquids can displace
  if (a.behavior !== Behavior.POWDER && a.behavior !== Behavior.LIQUID) return false;
  // Can only displace liquids (not solids or powders)
  if (b.behavior !== Behavior.LIQUID) return false;
  // Heavier displaces lighter
  return a.density > b.density;
}

/**
 * Selectable elements for the UI palette (excludes EMPTY at index 0 and EMBER)
 */
export const PALETTE = [
  Type.SAND, Type.WATER, Type.STONE, Type.FIRE, Type.OIL,
  Type.STEAM, Type.WOOD, Type.ACID, Type.LAVA, Type.PLANT,
  Type.GUNPOWDER, Type.SMOKE,
];
