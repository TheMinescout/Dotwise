# Dotwise

**A UEB braille reference and trainer.** Dotwise shows braille cells one at a time and asks you to read them — a receptive drill in the spirit of [asl.ms](https://asl.ms), but for Unified English Braille.

Built by [Minescout Studio](https://minescout.net/studio).

**Live site:** https://theminescout.github.io/Dotwise/

## What it does

- **Read the braille** — cells reveal one at a time at a speed you choose. Type what you read and press Enter. Score, streak, best, and accuracy are tracked and saved locally.
- **Build the cell** — a print sign appears; tap the six dot positions to build its braille cell.
- **Chart** — a filterable reference of every enabled sign, following the drill set. Tap any tile for an enlarged cell, dot numbers, name, and a "Practice this" shortcut.
- **Learn** — the six-dot cell, the letter-series pattern, Grade 1 vs Grade 2, and the numeric indicator.
- **Drill set** — choose exactly which letters and numbers are in play. The drill and the chart both follow the selection.

## Controls

- Grade 1 / Grade 2 switch
- Category toggles: Letters (on by default), Numbers, Punctuation, Symbols, Contractions
- Per-letter and per-number chips with All / None, so you can focus on a subset
- Reveal speed and letter-word length sliders
- Optional sound effects and a "Hear it" voice button

Contractions are available in Grade 2 only, and at least one category always stays enabled.

## Coverage

- 26 letters
- 10 digits (via the numeric indicator)
- 21 punctuation marks
- 14 symbols
- 182 Grade 2 contraction entries: alphabetic wordsigns, strong contractions/words/groups, lower words/groups, initial-letter, final-letter, and shortforms

Dot patterns follow the Unified English Braille specification and were cross-checked against published UEB reference tables.

## Run it

Dotwise is plain HTML, CSS, and JavaScript — no build step and no dependencies.

```bash
# from the repository root
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

You can also open `index.html` directly, though a local server is recommended.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page shell, navigation, and the practice, chart, and learn sections |
| `styles.css` | Dark theme, layout, responsive drawer, and animations |
| `app.js` | Cell rendering, drill generation, scoring, mode switching, chart, and modal |
| `braille-data.js` | UEB letters, numbers, punctuation, symbols, and contraction tables |
| `favicon.svg` | Site icon |

## Accessibility and responsiveness

- Keyboard support: Enter checks an answer and moves to the next sign.
- The six dot positions are labelled, and cells include text alternatives.
- On narrow screens the settings panel becomes a slide-in drawer.

## Browser support

Current versions of Chrome, Firefox, Safari, and Edge. Sound and speech use the Web Audio and Web Speech APIs and degrade quietly when unavailable.

## Publishing

The site is static and can be served from any static host. This repository is set up for GitHub Pages from the `main` branch root; the included `.nojekyll` file disables Jekyll processing.

## Credits

Built by [Minescout Studio](https://minescout.net/studio).