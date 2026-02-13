/**
 * Sandfall — Preset Scenes
 * Pre-built arrangements that showcase element interactions
 */

import { Type } from './elements.js';

/**
 * Each scene is a function that receives the simulation and populates it
 */

function waterfall(sim) {
  const { width: w, height: h } = sim;

  // Stone floor
  for (let x = 0; x < w; x++) {
    sim.set(x, h - 1, Type.STONE);
  }

  // Left cliff
  for (let y = Math.floor(h * 0.3); y < h; y++) {
    for (let x = 0; x < Math.floor(w * 0.15); x++) {
      sim.set(x, y, Type.STONE);
    }
  }

  // Right cliff
  for (let y = Math.floor(h * 0.5); y < h; y++) {
    for (let x = Math.floor(w * 0.7); x < w; x++) {
      sim.set(x, y, Type.STONE);
    }
  }

  // Middle ledge
  const ledgeY = Math.floor(h * 0.55);
  for (let x = Math.floor(w * 0.25); x < Math.floor(w * 0.55); x++) {
    sim.set(x, ledgeY, Type.STONE);
    sim.set(x, ledgeY + 1, Type.STONE);
  }

  // Water spawners at top-left edge
  const spawnY = Math.floor(h * 0.3) + 2;
  for (let dy = 0; dy < 3; dy++) {
    sim.setSpawner(Math.floor(w * 0.15), spawnY + dy, Type.WATER);
  }

  // Initial water
  const waterTop = Math.floor(h * 0.3) + 1;
  for (let y = waterTop; y < waterTop + 8; y++) {
    for (let x = Math.floor(w * 0.15) + 1; x < Math.floor(w * 0.15) + 5; x++) {
      sim.set(x, y, Type.WATER);
    }
  }

  // Some plants on the ledge
  for (let x = Math.floor(w * 0.28); x < Math.floor(w * 0.52); x += 3) {
    sim.set(x, ledgeY - 1, Type.PLANT);
  }
}

function volcano(sim) {
  const { width: w, height: h } = sim;
  const cx = Math.floor(w / 2);

  // Ground floor
  for (let x = 0; x < w; x++) {
    sim.set(x, h - 1, Type.STONE);
    sim.set(x, h - 2, Type.STONE);
  }

  // Volcano shape (triangle)
  const baseW = Math.floor(w * 0.6);
  const peakY = Math.floor(h * 0.3);
  const baseY = h - 3;

  for (let y = peakY; y <= baseY; y++) {
    const progress = (y - peakY) / (baseY - peakY); // 0 at peak, 1 at base
    const halfW = Math.floor(progress * baseW / 2);
    for (let dx = -halfW; dx <= halfW; dx++) {
      const x = cx + dx;
      if (x >= 0 && x < w) {
        // Crater at the top (leave opening)
        if (y < peakY + 5 && Math.abs(dx) < 4) continue;
        sim.set(x, y, Type.STONE);
      }
    }
  }

  // Lava spawners in the crater
  for (let dx = -1; dx <= 1; dx++) {
    sim.setSpawner(cx + dx, peakY + 2, Type.LAVA);
  }

  // Initial lava in the crater
  for (let y = peakY; y < peakY + 5; y++) {
    for (let dx = -2; dx <= 2; dx++) {
      const x = cx + dx;
      if (x >= 0 && x < w) {
        sim.set(x, y, Type.LAVA);
      }
    }
  }

  // Some sand at the base
  for (let x = Math.floor(w * 0.1); x < Math.floor(w * 0.3); x++) {
    for (let y = h - 6; y < h - 2; y++) {
      if (Math.random() < 0.7) sim.set(x, y, Type.SAND);
    }
  }

  // Oil pool on the other side
  for (let x = Math.floor(w * 0.72); x < Math.floor(w * 0.88); x++) {
    for (let y = h - 5; y < h - 2; y++) {
      sim.set(x, y, Type.OIL);
    }
  }
}

function forestFire(sim) {
  const { width: w, height: h } = sim;

  // Ground
  for (let x = 0; x < w; x++) {
    sim.set(x, h - 1, Type.STONE);
    sim.set(x, h - 2, Type.STONE);
  }

  // Dense forest of wood and plant
  for (let x = 5; x < w - 5; x++) {
    for (let y = Math.floor(h * 0.4); y < h - 2; y++) {
      if (Math.random() < 0.5) {
        sim.set(x, y, Math.random() < 0.6 ? Type.WOOD : Type.PLANT);
      }
    }
  }

  // Fire starter on the left
  for (let y = Math.floor(h * 0.4); y < Math.floor(h * 0.5); y++) {
    for (let x = 2; x < 6; x++) {
      sim.set(x, y, Type.FIRE);
    }
  }
}

function alchemy(sim) {
  const { width: w, height: h } = sim;

  // Floor and walls for compartments
  const wallY = Math.floor(h * 0.5);
  const sections = 5;
  const sectionW = Math.floor(w / sections);

  // Floor
  for (let x = 0; x < w; x++) {
    sim.set(x, h - 1, Type.STONE);
    sim.set(x, h - 2, Type.STONE);
  }

  // Dividing walls
  for (let s = 0; s <= sections; s++) {
    const wx = s * sectionW;
    for (let y = wallY; y < h - 2; y++) {
      if (wx >= 0 && wx < w) sim.set(wx, y, Type.STONE);
      if (wx + 1 >= 0 && wx + 1 < w) sim.set(wx + 1, y, Type.STONE);
    }
  }

  // Fill each section with different elements
  const fills = [Type.WATER, Type.OIL, Type.SAND, Type.ACID, Type.LAVA];
  for (let s = 0; s < sections; s++) {
    const startX = s * sectionW + 2;
    const endX = (s + 1) * sectionW;
    const fillType = fills[s];

    for (let x = startX; x < endX && x < w; x++) {
      for (let y = wallY + 2; y < h - 2; y++) {
        if (Math.random() < 0.85) {
          sim.set(x, y, fillType);
        }
      }
    }
  }

  // Gunpowder trail across the top
  for (let x = 10; x < w - 10; x++) {
    if (Math.random() < 0.8) {
      sim.set(x, wallY - 2, Type.GUNPOWDER);
    }
  }
}

function sandbox(sim) {
  const { width: w, height: h } = sim;

  // Simple bowl shape for experimenting
  for (let x = 0; x < w; x++) {
    sim.set(x, h - 1, Type.STONE);
  }

  // Bowl walls
  const bowlLeft = Math.floor(w * 0.1);
  const bowlRight = Math.floor(w * 0.9);
  const bowlTop = Math.floor(h * 0.6);

  for (let y = bowlTop; y < h - 1; y++) {
    sim.set(bowlLeft, y, Type.STONE);
    sim.set(bowlRight, y, Type.STONE);
  }

  // Bowl floor connection
  for (let x = bowlLeft; x <= bowlRight; x++) {
    sim.set(x, h - 1, Type.STONE);
  }

  // A small sandbox area with some sand to play with
  for (let x = bowlLeft + 5; x < bowlRight - 5; x++) {
    for (let y = h - 8; y < h - 1; y++) {
      if (Math.random() < 0.4) sim.set(x, y, Type.SAND);
    }
  }
}

export const SCENES = [
  { name: 'Empty', fn: null },
  { name: 'Sandbox', fn: sandbox },
  { name: 'Waterfall', fn: waterfall },
  { name: 'Volcano', fn: volcano },
  { name: 'Forest Fire', fn: forestFire },
  { name: 'Alchemy Lab', fn: alchemy },
];
