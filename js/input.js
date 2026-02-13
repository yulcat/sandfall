/**
 * Sandfall — Input Handler
 * Mouse and touch input for drawing elements
 */

export class InputHandler {
  constructor(canvas, renderer, onDraw) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.onDraw = onDraw;

    this.isDrawing = false;
    this.lastX = -1;
    this.lastY = -1;
    this.mouseGridX = -1;
    this.mouseGridY = -1;
    this.isOverCanvas = false;

    this._bindEvents();
  }

  _bindEvents() {
    const c = this.canvas;

    // Mouse events
    c.addEventListener('mousedown', (e) => this._onPointerDown(e));
    c.addEventListener('mousemove', (e) => this._onPointerMove(e));
    c.addEventListener('mouseup', () => this._onPointerUp());
    c.addEventListener('mouseleave', () => {
      this._onPointerUp();
      this.isOverCanvas = false;
    });
    c.addEventListener('mouseenter', () => {
      this.isOverCanvas = true;
    });

    // Touch events
    c.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this._onPointerDown(e.touches[0]);
    }, { passive: false });
    c.addEventListener('touchmove', (e) => {
      e.preventDefault();
      this._onPointerMove(e.touches[0]);
    }, { passive: false });
    c.addEventListener('touchend', (e) => {
      e.preventDefault();
      this._onPointerUp();
    }, { passive: false });

    // Prevent context menu on canvas
    c.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _getCanvasPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  _onPointerDown(e) {
    this.isDrawing = true;
    const pos = this._getCanvasPos(e);
    const grid = this.renderer.canvasToGrid(pos.x, pos.y);
    this.mouseGridX = grid.x;
    this.mouseGridY = grid.y;
    this.lastX = grid.x;
    this.lastY = grid.y;
    this.onDraw(grid.x, grid.y);
  }

  _onPointerMove(e) {
    const pos = this._getCanvasPos(e);
    const grid = this.renderer.canvasToGrid(pos.x, pos.y);
    this.mouseGridX = grid.x;
    this.mouseGridY = grid.y;

    if (!this.isDrawing) return;

    // Interpolate between last and current position for smooth drawing
    this._interpolateDraw(this.lastX, this.lastY, grid.x, grid.y);
    this.lastX = grid.x;
    this.lastY = grid.y;
  }

  _onPointerUp() {
    this.isDrawing = false;
    this.lastX = -1;
    this.lastY = -1;
  }

  _interpolateDraw(x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const steps = Math.max(dx, dy);

    if (steps === 0) {
      this.onDraw(x1, y1);
      return;
    }

    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      const x = Math.round(x0 + (x1 - x0) * t);
      const y = Math.round(y0 + (y1 - y0) * t);
      this.onDraw(x, y);
    }
  }
}
