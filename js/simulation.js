/**
 * Sandfall — Simulation Engine
 * Grid-based cellular automaton with element interactions
 */

import {
  Type, Behavior, Elements, BG_COLOR,
  generateColor, canDisplace, packColor,
} from './elements.js';

export class Simulation {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.size = width * height;

    // Core data arrays
    this.types    = new Uint8Array(this.size);   // element type per cell
    this.colors   = new Uint32Array(this.size);  // packed RGBA color
    this.updated  = new Uint8Array(this.size);   // processed-this-frame flag
    this.life     = new Uint16Array(this.size);   // lifetime counter
    this.spawnerPayload = new Uint8Array(this.size); // what spawners emit

    // Frame counter for alternating scan direction
    this.frame = 0;

    // Fill with background
    this.colors.fill(BG_COLOR);
  }

  /** Get flat index from x,y */
  idx(x, y) {
    return y * this.width + x;
  }

  /** Check bounds */
  inBounds(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  /** Get element type at position */
  getType(x, y) {
    if (!this.inBounds(x, y)) return Type.STONE; // walls
    return this.types[this.idx(x, y)];
  }

  /** Set a cell to a new element */
  set(x, y, type) {
    if (!this.inBounds(x, y)) return;
    const i = this.idx(x, y);
    this.types[i] = type;
    this.colors[i] = type === Type.EMPTY ? BG_COLOR : generateColor(type);
    this.life[i] = Elements[type].maxLife > 0
      ? Math.round(Elements[type].maxLife * (0.6 + Math.random() * 0.4))
      : 0;
  }

  /** Swap two cells */
  swap(i1, i2) {
    // Swap types
    const tmpType = this.types[i1];
    this.types[i1] = this.types[i2];
    this.types[i2] = tmpType;

    // Swap colors
    const tmpColor = this.colors[i1];
    this.colors[i1] = this.colors[i2];
    this.colors[i2] = tmpColor;

    // Swap life
    const tmpLife = this.life[i1];
    this.life[i1] = this.life[i2];
    this.life[i2] = tmpLife;

    // Mark both as updated
    this.updated[i1] = 1;
    this.updated[i2] = 1;
  }

  /** Clear the entire grid */
  clear() {
    this.types.fill(Type.EMPTY);
    this.colors.fill(BG_COLOR);
    this.life.fill(0);
    this.updated.fill(0);
    this.spawnerPayload.fill(0);
  }

  /** Place a spawner that emits the given element type */
  setSpawner(x, y, payloadType) {
    if (!this.inBounds(x, y)) return;
    const i = this.idx(x, y);
    this.types[i] = Type.SPAWNER;
    // Color: white ring with payload color
    const [r, g, b] = Elements[payloadType].baseColor;
    this.colors[i] = packColor(
      Math.min(255, r + 80),
      Math.min(255, g + 80),
      Math.min(255, b + 80),
    );
    this.spawnerPayload[i] = payloadType;
    this.life[i] = 0;
  }

  /** Place a circle of elements */
  paint(cx, cy, radius, type) {
    const r2 = radius * radius;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > r2) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (!this.inBounds(x, y)) continue;
        const i = this.idx(x, y);

        if (type === Type.EMPTY) {
          // Eraser always works
          this.types[i] = Type.EMPTY;
          this.colors[i] = BG_COLOR;
          this.life[i] = 0;
        } else if (this.types[i] === Type.EMPTY) {
          // Only paint into empty cells (prevents overwriting)
          // Add slight randomness to density for natural look
          if (Math.random() < 0.85) {
            this.set(x, y, type);
          }
        }
      }
    }
  }

  /** Run one simulation step */
  step() {
    this.frame++;
    this.updated.fill(0);

    // Process bottom-to-top
    // Alternate horizontal scan direction each frame
    const leftToRight = (this.frame & 1) === 0;

    // Visual effects pass (lightweight, every 6 frames)
    if (this.frame % 6 === 0) {
      this._updateVisuals();
    }

    for (let y = this.height - 1; y >= 0; y--) {
      const xStart = leftToRight ? 0 : this.width - 1;
      const xEnd   = leftToRight ? this.width : -1;
      const xStep  = leftToRight ? 1 : -1;

      for (let x = xStart; x !== xEnd; x += xStep) {
        const i = this.idx(x, y);
        if (this.updated[i]) continue;

        const type = this.types[i];
        if (type === Type.EMPTY) continue;

        const el = Elements[type];
        switch (el.behavior) {
          case Behavior.POWDER:
            this.updatePowder(x, y, i, type);
            break;
          case Behavior.LIQUID:
            this.updateLiquid(x, y, i, type);
            break;
          case Behavior.GAS:
            this.updateGas(x, y, i, type);
            break;
          case Behavior.FIRE:
            this.updateFire(x, y, i, type);
            break;
          case Behavior.STATIC:
            this.updateStatic(x, y, i, type);
            break;
        }
      }
    }
  }

  // ── Behavior Updates ─────────────────────────────────────

  updatePowder(x, y, i, type) {
    // Try: down, down-left/right
    const below = this.tryMove(x, y, x, y + 1, type);
    if (below) return;

    // Diagonal: random order
    const goLeft = Math.random() < 0.5;
    const dx1 = goLeft ? -1 : 1;
    const dx2 = goLeft ? 1 : -1;

    if (this.tryMove(x, y, x + dx1, y + 1, type)) return;
    if (this.tryMove(x, y, x + dx2, y + 1, type)) return;

    // Gunpowder special: check for adjacent fire
    if (type === Type.GUNPOWDER) {
      this.checkGunpowderIgnition(x, y, i);
    }
  }

  updateLiquid(x, y, i, type) {
    // Check interactions first
    if (type === Type.ACID) {
      if (this.checkAcidInteraction(x, y, i)) return;
    }
    if (type === Type.LAVA) {
      if (this.checkLavaInteraction(x, y, i)) return;
    }

    // Try: down
    if (this.tryMove(x, y, x, y + 1, type)) return;

    // Try: down-left/right
    const goLeft = Math.random() < 0.5;
    const dx1 = goLeft ? -1 : 1;
    const dx2 = goLeft ? 1 : -1;

    if (this.tryMove(x, y, x + dx1, y + 1, type)) return;
    if (this.tryMove(x, y, x + dx2, y + 1, type)) return;

    // Horizontal flow (spread distance depends on liquid)
    const spread = Elements[type].spread || 1;
    const dir = Math.random() < 0.5 ? -1 : 1;

    for (let d = 1; d <= spread; d++) {
      const nx = x + dir * d;
      if (this.tryMove(x, y, nx, y, type)) return;
      // If blocked, stop trying further
      if (this.inBounds(nx, y) && this.types[this.idx(nx, y)] !== Type.EMPTY) break;
    }

    // Try opposite direction
    for (let d = 1; d <= spread; d++) {
      const nx = x - dir * d;
      if (this.tryMove(x, y, nx, y, type)) return;
      if (this.inBounds(nx, y) && this.types[this.idx(nx, y)] !== Type.EMPTY) break;
    }
  }

  updateGas(x, y, i, type) {
    // Decrease lifetime
    if (this.life[i] > 0) {
      this.life[i]--;
      if (this.life[i] === 0) {
        // Steam condenses to water sometimes
        if (type === Type.STEAM && Math.random() < 0.15) {
          this.set(x, y, Type.WATER);
        } else {
          this.set(x, y, Type.EMPTY);
        }
        return;
      }
      // Fade color as life decreases
      if (this.frame % 4 === 0) {
        this.fadeColor(i, type);
      }
    }

    // Try: up
    if (this.tryMoveGas(x, y, x, y - 1)) return;

    // Try: up-left/right
    const goLeft = Math.random() < 0.5;
    const dx1 = goLeft ? -1 : 1;
    const dx2 = goLeft ? 1 : -1;

    if (this.tryMoveGas(x, y, x + dx1, y - 1)) return;
    if (this.tryMoveGas(x, y, x + dx2, y - 1)) return;

    // Horizontal drift
    const spread = Elements[type].spread || 1;
    for (let d = 1; d <= spread; d++) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      if (this.tryMoveGas(x, y, x + dir * d, y)) return;
    }
  }

  updateFire(x, y, i, type) {
    // Decrease lifetime
    if (this.life[i] > 0) {
      this.life[i]--;
      if (this.life[i] === 0) {
        // Fire dies → smoke
        if (Math.random() < 0.4) {
          this.set(x, y, Type.SMOKE);
        } else {
          this.set(x, y, Type.EMPTY);
        }
        return;
      }

      // Flicker color
      if (this.frame % 2 === 0) {
        this.colors[i] = generateColor(type);
      }
    }

    // Spread fire to adjacent flammable cells
    this.tryIgniteNeighbors(x, y);

    // Fire + Water interaction
    this.checkFireWaterInteraction(x, y, i);

    // Fire rises (with randomness)
    if (Math.random() < 0.7) {
      const goLeft = Math.random() < 0.5;
      const dx = goLeft ? -1 : 1;

      // Try up
      if (this.tryMoveGas(x, y, x, y - 1)) return;
      // Try diagonal up
      if (this.tryMoveGas(x, y, x + dx, y - 1)) return;
      if (this.tryMoveGas(x, y, x - dx, y - 1)) return;
    }

    // Embers can fall slightly
    if (type === Type.EMBER && Math.random() < 0.3) {
      if (this.tryMove(x, y, x, y + 1, type)) return;
    }
  }

  updateStatic(x, y, i, type) {
    // Plant grows when touching water
    if (type === Type.PLANT) {
      this.checkPlantGrowth(x, y, i);
    }

    // Spawner emits its payload element
    if (type === Type.SPAWNER && this.frame % 3 === 0) {
      this.updateSpawner(x, y, i);
    }
  }

  updateSpawner(x, y, i) {
    const payload = this.spawnerPayload[i];
    if (payload === Type.EMPTY) return;

    // Try to emit below, then sides, then above
    const dirs = [[0, 1], [-1, 0], [1, 0], [0, -1]];
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inBounds(nx, ny)) continue;
      const ni = this.idx(nx, ny);
      if (this.types[ni] === Type.EMPTY) {
        this.set(nx, ny, payload);
        return;
      }
    }
  }

  // ── Movement Helpers ─────────────────────────────────────

  tryMove(x, y, nx, ny, type) {
    if (!this.inBounds(nx, ny)) return false;
    const fromIdx = this.idx(x, y);
    const toIdx = this.idx(nx, ny);
    const targetType = this.types[toIdx];

    if (targetType === Type.EMPTY) {
      this.swap(fromIdx, toIdx);
      return true;
    }

    // Displace lighter liquid
    if (canDisplace(type, targetType)) {
      this.swap(fromIdx, toIdx);
      return true;
    }

    return false;
  }

  tryMoveGas(x, y, nx, ny) {
    if (!this.inBounds(nx, ny)) return false;
    const fromIdx = this.idx(x, y);
    const toIdx = this.idx(nx, ny);
    const targetType = this.types[toIdx];

    if (targetType === Type.EMPTY) {
      this.swap(fromIdx, toIdx);
      return true;
    }

    // Gas can swap with heavier things (liquids, powders) but not spawners
    if (targetType === Type.SPAWNER) return false;
    const targetBehavior = Elements[targetType]?.behavior;
    if (targetBehavior === Behavior.LIQUID || targetBehavior === Behavior.POWDER) {
      this.swap(fromIdx, toIdx);
      return true;
    }

    return false;
  }

  // ── Interaction Logic ────────────────────────────────────

  tryIgniteNeighbors(x, y) {
    const dirs = [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inBounds(nx, ny)) continue;
      const ni = this.idx(nx, ny);
      const nType = this.types[ni];

      if (Elements[nType]?.flammable && Math.random() < 0.04) {
        if (nType === Type.GUNPOWDER) {
          this.explode(nx, ny, 6);
        } else if (nType === Type.WOOD) {
          this.set(nx, ny, Type.EMBER);
        } else if (nType === Type.OIL) {
          this.set(nx, ny, Type.FIRE);
        } else if (nType === Type.PLANT) {
          this.set(nx, ny, Type.FIRE);
        }
      }
    }
  }

  checkFireWaterInteraction(x, y, i) {
    const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inBounds(nx, ny)) continue;
      const ni = this.idx(nx, ny);
      if (this.types[ni] === Type.WATER) {
        // Fire + Water → Steam
        this.set(x, y, Type.STEAM);
        this.set(nx, ny, Type.STEAM);
        return;
      }
    }
  }

  checkGunpowderIgnition(x, y, i) {
    const dirs = [[0,-1],[0,1],[-1,0],[1,0],[-1,-1],[1,-1],[-1,1],[1,1]];
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inBounds(nx, ny)) continue;
      const nType = this.types[this.idx(nx, ny)];
      if (nType === Type.FIRE || nType === Type.LAVA || nType === Type.EMBER) {
        this.explode(x, y, 8);
        return;
      }
    }
  }

  explode(cx, cy, radius) {
    const r2 = radius * radius;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const dist2 = dx * dx + dy * dy;
        if (dist2 > r2) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (!this.inBounds(x, y)) continue;
        const i = this.idx(x, y);
        const t = this.types[i];

        // Destroy dissolvable things, create fire
        if (t === Type.EMPTY || (Elements[t]?.dissolvable)) {
          const prob = 1.0 - Math.sqrt(dist2) / radius;
          if (Math.random() < prob) {
            this.set(x, y, Math.random() < 0.5 ? Type.FIRE : Type.SMOKE);
          }
        }
        // Chain reaction with gunpowder
        if (t === Type.GUNPOWDER && (dx !== 0 || dy !== 0)) {
          this.set(x, y, Type.FIRE);
        }
      }
    }
  }

  checkLavaInteraction(x, y, i) {
    const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inBounds(nx, ny)) continue;
      const ni = this.idx(nx, ny);
      const nType = this.types[ni];

      if (nType === Type.WATER) {
        // Lava + Water → Stone + Steam
        this.set(x, y, Type.STONE);
        this.set(nx, ny, Type.STEAM);
        return true;
      }

      if (Elements[nType]?.flammable && Math.random() < 0.08) {
        if (nType === Type.GUNPOWDER) {
          this.explode(nx, ny, 6);
        } else {
          this.set(nx, ny, Type.FIRE);
        }
      }
    }
    return false;
  }

  checkAcidInteraction(x, y, i) {
    const dirs = [[0,1],[-1,0],[1,0],[0,-1]]; // prioritize below
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inBounds(nx, ny)) continue;
      const ni = this.idx(nx, ny);
      const nType = this.types[ni];

      if (nType !== Type.EMPTY && nType !== Type.ACID &&
          Elements[nType]?.dissolvable && Math.random() < 0.06) {
        // Acid dissolves the target
        this.set(nx, ny, Type.EMPTY);
        // Acid sometimes consumed
        if (Math.random() < 0.4) {
          this.set(x, y, Type.SMOKE);
          return true;
        }
      }
    }
    return false;
  }

  checkPlantGrowth(x, y, i) {
    if (Math.random() > 0.005) return; // slow growth
    const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
    let hasWater = false;
    const emptyNeighbors = [];

    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inBounds(nx, ny)) continue;
      const nType = this.types[this.idx(nx, ny)];
      if (nType === Type.WATER) hasWater = true;
      if (nType === Type.EMPTY) emptyNeighbors.push([nx, ny]);
    }

    if (hasWater && emptyNeighbors.length > 0) {
      // Grow into a random empty neighbor
      const [gx, gy] = emptyNeighbors[Math.floor(Math.random() * emptyNeighbors.length)];
      this.set(gx, gy, Type.PLANT);
      // Consume water sometimes
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (this.inBounds(nx, ny) && this.types[this.idx(nx, ny)] === Type.WATER) {
          if (Math.random() < 0.3) {
            this.set(nx, ny, Type.EMPTY);
          }
          break;
        }
      }
    }
  }

  // ── Visual Effects ────────────────────────────────────────

  _updateVisuals() {
    for (let i = 0; i < this.size; i++) {
      const type = this.types[i];
      // Water shimmer
      if (type === Type.WATER && Math.random() < 0.03) {
        this.colors[i] = generateColor(Type.WATER);
      }
      // Lava pulse
      if (type === Type.LAVA && Math.random() < 0.08) {
        this.colors[i] = generateColor(Type.LAVA);
      }
      // Acid bubble
      if (type === Type.ACID && Math.random() < 0.04) {
        this.colors[i] = generateColor(Type.ACID);
      }
    }
  }

  // ── Visual Helpers ───────────────────────────────────────

  fadeColor(i, type) {
    // Slightly fade gas colors toward transparent
    const c = this.colors[i];
    const r = (c & 0xFF);
    const g = (c >> 8) & 0xFF;
    const b = (c >> 16) & 0xFF;
    // Blend toward background
    const bgR = 18, bgG = 18, bgB = 30;
    const f = 0.92;
    this.colors[i] = packColor(
      Math.round(r * f + bgR * (1 - f)),
      Math.round(g * f + bgG * (1 - f)),
      Math.round(b * f + bgB * (1 - f)),
    );
  }
}
