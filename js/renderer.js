/**
 * Sandfall — Canvas Renderer
 * Uses CSS image-rendering: pixelated for upscaling (no JS scaling needed)
 * Canvas pixel dimensions = grid dimensions, CSS scales up
 */

export class Renderer {
  constructor(canvas, container, simulation, cellSize) {
    this.canvas = canvas;
    this.container = container;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.sim = simulation;
    this.cellSize = cellSize;

    // Canvas internal resolution = grid size
    canvas.width = simulation.width;
    canvas.height = simulation.height;

    // CSS display size (pixelated upscaling)
    this._updateDisplaySize();

    // ImageData for direct pixel writes
    this.imageData = this.ctx.createImageData(simulation.width, simulation.height);
    this.pixels = new Uint32Array(this.imageData.data.buffer);
  }

  _updateDisplaySize() {
    const rect = this.container.getBoundingClientRect();
    const scaleX = rect.width / this.sim.width;
    const scaleY = rect.height / this.sim.height;
    const scale = Math.min(scaleX, scaleY);

    this.displayW = Math.floor(this.sim.width * scale);
    this.displayH = Math.floor(this.sim.height * scale);
    this.canvas.style.width = `${this.displayW}px`;
    this.canvas.style.height = `${this.displayH}px`;
  }

  render() {
    // Copy simulation colors directly to ImageData buffer
    const colors = this.sim.colors;
    const pixels = this.pixels;
    const size = this.sim.size;

    for (let i = 0; i < size; i++) {
      pixels[i] = colors[i];
    }

    this.ctx.putImageData(this.imageData, 0, 0);
  }

  /** Convert CSS-relative coordinates to grid coordinates */
  canvasToGrid(cssX, cssY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: Math.floor(cssX * this.canvas.width / rect.width),
      y: Math.floor(cssY * this.canvas.height / rect.height),
    };
  }

  /** Draw brush preview circle (in grid coords — pixelated is fine) */
  drawBrushPreview(gridX, gridY, radius, color = 'rgba(255,255,255,0.4)') {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 0.5;
    this.ctx.beginPath();
    this.ctx.arc(gridX + 0.5, gridY + 0.5, radius + 0.5, 0, Math.PI * 2);
    this.ctx.stroke();
  }
}
