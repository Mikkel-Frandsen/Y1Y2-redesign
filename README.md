# Y1/Y2 portfolio

Projects Mikkel Frandsen built in the first two years of studying computer science. Plain HTML, CSS and JavaScript with no build step.

| Path | What it is |
| --- | --- |
| `index.html` | The web terminal, which opens the projects |
| `assets/` | Shared styles, the terminal script and images |
| `Projects/flowfields/` | Flow field |
| `Projects/fractal/` | Simple and complex fractals |
| `Projects/Terminal_Games/` | Tic-tac-toe: `tictactoe.js` runs in the terminal, `draw.py` is the Python original |
| `Projects/Sudoku/` | Minesweeper, plus its original Java backend in `src/` (not needed to play) |

## Run it locally

The site is served under `/Y1Y2-redesign/`, so start the server from the folder that contains the repository:

```sh
cd ..
python3 -m http.server 8000
```

Then open <http://localhost:8000/Y1Y2-redesign/>. Opening `index.html` directly from disk works too.

simplex-noise 2.4.0 (MIT) is included in `Projects/flowfields/js/vendor/`, so there is nothing to install.
