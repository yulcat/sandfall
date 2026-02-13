# ⏳ Sandfall

Interactive falling sand simulator with element interactions. Draw sand, water, fire, lava, and more — watch them interact in real-time.

**[Live Demo →](https://yulcat.github.io/sandfall)**

## Elements

| Element | Key | Behavior |
|---------|-----|----------|
| 🏖️ Sand | `1` | Falls, piles up naturally |
| 💧 Water | `2` | Flows, fills containers |
| 🪨 Stone | `3` | Solid, immovable |
| 🔥 Fire | `4` | Burns flammable materials, rises |
| 🛢️ Oil | `5` | Floats on water, flammable |
| ♨️ Steam | `6` | Rises, condenses back to water |
| 🪵 Wood | `7` | Solid, burns slowly |
| 🧪 Acid | `8` | Dissolves most materials |
| 🌋 Lava | `9` | Ignites flammable, turns water to stone |
| 🌿 Plant | `0` | Grows when touching water |
| 💣 Gunpowder | `G` | Falls like sand, explodes with fire |
| 💨 Smoke | `S` | Rises, fades away |

## Interactions

- **Fire + Water** → Steam
- **Fire + Oil/Wood/Plant** → Fire spreads
- **Fire + Gunpowder** → Explosion!
- **Lava + Water** → Stone + Steam
- **Acid + Stone/Wood/Sand** → Dissolved
- **Water + Plant** → Plant grows
- Sand sinks through water (density displacement)
- Oil floats on water

## Controls

| Key | Action |
|-----|--------|
| `1`-`0`, `G`, `S` | Select element |
| `X` | Eraser |
| `Space` | Pause/Resume |
| `C` | Clear grid |
| `[` / `]` | Brush size -/+ |
| `.` | Step (when paused) |

Mouse or touch to draw. Brush size and simulation speed adjustable via sliders.

## Tech

- **Zero dependencies** — pure vanilla JS, HTML5 Canvas
- **ES Modules** — clean, modular architecture
- **ImageData rendering** — direct pixel writes via Uint32Array for performance
- **CSS pixelated upscaling** — crisp pixel art at any zoom
- **PWA** — installable, works offline
- **Touch support** — mobile-friendly with interpolated drawing

## Run Locally

```bash
# Any static server works
python3 -m http.server 3463
npx serve -p 3463
```

Open `http://localhost:3463`

## Architecture

```
js/
├── elements.js    — Element definitions, colors, interactions
├── simulation.js  — Grid engine (typed arrays, bottom-to-top processing)
├── renderer.js    — Canvas rendering via ImageData + CSS scaling
├── input.js       — Mouse/touch handling with interpolation
└── app.js         — Main loop, UI, keyboard shortcuts
```

## License

MIT

---

*Made with 🐹 during late-night creative sessions*
