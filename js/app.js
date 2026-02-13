/**
 * Sandfall — Main Application
 * Orchestrates simulation, rendering, input, and UI
 */

import { Type, Elements, PALETTE } from './elements.js';
import { Simulation } from './simulation.js';
import { Renderer } from './renderer.js';
import { InputHandler } from './input.js';
import { SCENES } from './scenes.js';

class App {
  constructor() {
    this.cellSize = 3;
    this.brushRadius = 3;
    this.selectedElement = Type.SAND;
    this.sourceMode = false; // When true, places spawners instead
    this.paused = false;
    this.simSpeed = 1;

    // FPS tracking
    this.fps = 0;
    this.frameCount = 0;
    this.lastFpsTime = performance.now();

    this._init();
  }

  _init() {
    const canvas = document.getElementById('canvas');
    const container = document.getElementById('canvas-container');

    // Calculate grid dimensions
    const rect = container.getBoundingClientRect();
    const gridW = Math.floor(rect.width / this.cellSize);
    const gridH = Math.floor(rect.height / this.cellSize);

    this.sim = new Simulation(gridW, gridH);
    this.renderer = new Renderer(canvas, container, this.sim, this.cellSize);
    this.input = new InputHandler(canvas, this.renderer, (x, y) => {
      if (this.sourceMode && this.selectedElement !== Type.EMPTY) {
        // Place spawners in source mode
        const r = this.brushRadius;
        const r2 = r * r;
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (dx * dx + dy * dy <= r2) {
              this.sim.setSpawner(x + dx, y + dy, this.selectedElement);
            }
          }
        }
      } else {
        this.sim.paint(x, y, this.brushRadius, this.selectedElement);
      }
    });

    this._setupUI();
    this._setupKeyboard();
    this._registerSW();
    this._loop();

    // Handle window resize
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => this.renderer._updateDisplaySize(), 200);
    });
  }

  _setupUI() {
    const palette = document.getElementById('palette');
    palette.innerHTML = '';

    // Eraser first
    this._createPaletteButton(palette, Type.EMPTY);

    // All elements
    for (const type of PALETTE) {
      this._createPaletteButton(palette, type);
    }

    // Brush size
    const brushSlider = document.getElementById('brush-size');
    const brushLabel = document.getElementById('brush-label');
    brushSlider.value = this.brushRadius;
    brushLabel.textContent = this.brushRadius;
    brushSlider.addEventListener('input', (e) => {
      this.brushRadius = parseInt(e.target.value);
      brushLabel.textContent = this.brushRadius;
    });

    // Source mode toggle
    document.getElementById('btn-source').addEventListener('click', () => {
      this.sourceMode = !this.sourceMode;
      document.getElementById('btn-source').classList.toggle('active', this.sourceMode);
    });

    // Pause / Step / Clear
    document.getElementById('btn-pause').addEventListener('click', () => this._togglePause());
    document.getElementById('btn-clear').addEventListener('click', () => {
      this.sim.clear();
      const sel = document.getElementById('scene-select');
      if (sel) sel.value = 0;
    });
    document.getElementById('btn-step').addEventListener('click', () => {
      if (this.paused) this.sim.step();
    });

    // Speed
    const speedSlider = document.getElementById('speed');
    const speedLabel = document.getElementById('speed-label');
    speedSlider.value = this.simSpeed;
    speedLabel.textContent = `${this.simSpeed}x`;
    speedSlider.addEventListener('input', (e) => {
      this.simSpeed = parseInt(e.target.value);
      speedLabel.textContent = `${this.simSpeed}x`;
    });

    // Scenes dropdown
    const sceneSelect = document.getElementById('scene-select');
    if (sceneSelect) {
      SCENES.forEach((scene, i) => {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = scene.name;
        sceneSelect.appendChild(opt);
      });
      sceneSelect.addEventListener('change', (e) => {
        const idx = parseInt(e.target.value);
        this.sim.clear();
        if (SCENES[idx].fn) {
          SCENES[idx].fn(this.sim);
        }
        sceneSelect.value = idx;
      });
    }
  }

  _createPaletteButton(container, type) {
    const el = Elements[type];
    const btn = document.createElement('button');
    btn.className = 'palette-btn';
    btn.dataset.type = type;

    const isEraser = type === Type.EMPTY;
    const [r, g, b] = isEraser ? [50, 50, 50] : el.baseColor;

    btn.innerHTML = `<span class="el-icon">${isEraser ? '✕' : el.icon}</span>`
      + `<span class="el-name">${isEraser ? 'Erase' : el.name}</span>`;
    btn.style.setProperty('--el-color', `rgb(${r},${g},${b})`);

    if (el.key) {
      btn.title = `${el.name} [${el.key.toUpperCase()}]`;
      btn.dataset.key = el.key.toUpperCase();
    }

    if (type === this.selectedElement) {
      btn.classList.add('selected');
    }

    btn.addEventListener('click', () => this._selectElement(type));
    container.appendChild(btn);
  }

  _selectElement(type) {
    this.selectedElement = type;
    document.querySelectorAll('.palette-btn').forEach(b => {
      b.classList.toggle('selected', parseInt(b.dataset.type) === type);
    });
  }

  _togglePause() {
    this.paused = !this.paused;
    const btn = document.getElementById('btn-pause');
    btn.textContent = this.paused ? '▶ Play' : '⏸ Pause';
    btn.classList.toggle('active', this.paused);
  }

  _setupKeyboard() {
    const allTypes = [Type.EMPTY, ...PALETTE];

    document.addEventListener('keydown', (e) => {
      // Don't capture when typing in inputs
      if (e.target.tagName === 'INPUT') return;

      // Element hotkeys
      const key = e.key.toLowerCase();
      for (const type of allTypes) {
        if (Elements[type].key === key) {
          this._selectElement(type);
          return;
        }
      }

      switch (e.key) {
        case ' ':
          e.preventDefault();
          this._togglePause();
          break;
        case 'c':
          this.sim.clear();
          break;
        case 'f':
          this.sourceMode = !this.sourceMode;
          document.getElementById('btn-source').classList.toggle('active', this.sourceMode);
          break;
        case '[':
          this.brushRadius = Math.max(1, this.brushRadius - 1);
          document.getElementById('brush-size').value = this.brushRadius;
          document.getElementById('brush-label').textContent = this.brushRadius;
          break;
        case ']':
          this.brushRadius = Math.min(15, this.brushRadius + 1);
          document.getElementById('brush-size').value = this.brushRadius;
          document.getElementById('brush-label').textContent = this.brushRadius;
          break;
        case '.':
          if (this.paused) this.sim.step();
          break;
      }
    });
  }

  _registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }

  _loop() {
    requestAnimationFrame(() => this._loop());

    // FPS
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastFpsTime >= 1000) {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.lastFpsTime = now;
      document.getElementById('fps').textContent = `${this.fps} FPS`;
    }

    // Simulate
    if (!this.paused) {
      for (let i = 0; i < this.simSpeed; i++) {
        this.sim.step();
      }
    }

    // Render
    this.renderer.render();

    // Brush preview
    if (this.input.isOverCanvas) {
      const color = this.sourceMode
        ? 'rgba(255,200,50,0.5)'
        : 'rgba(255,255,255,0.4)';
      this.renderer.drawBrushPreview(
        this.input.mouseGridX,
        this.input.mouseGridY,
        this.brushRadius,
        color
      );
    }

    // Cell count (every 10 frames to save CPU)
    if (this.frameCount % 10 === 0) {
      let count = 0;
      for (let i = 0; i < this.sim.size; i++) {
        if (this.sim.types[i] !== Type.EMPTY) count++;
      }
      document.getElementById('cell-count').textContent = `${count.toLocaleString()} cells`;
    }
  }
}

// Boot
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new App());
} else {
  new App();
}
