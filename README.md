# rafaa-t.github.io

Personal portfolio of Rafael Inácio Thomé. Plain HTML, CSS and JavaScript: no build step, no server, no Streamlit.

## Structure
| Path | What it is |
|---|---|
| `index.html` | Home: intro, project cards, contact |
| `cv/index.html` | Full CV page (no phone number or address by design) |
| `assets/` | Stylesheet, thumbnails, `xlsx-lite.js` (in-browser Excel export) |
| `projects/texas-grid-market/` | CE-397 page; `demo.html` is a frozen copy of the team's built map (bigenvironmentguy/CE-397_Course_Project, `output/grid_map.html`, Dec 4 2026) |
| `projects/ercot-large-loads/` | CE-377K page; `demo.html` is a static port of `app_v2.py` (`logic.js` = filtering, `data.js` = bundled data) |
| `projects/test-bank/` | Course Materials Library page (described, not live: runs in the chapter's private Google account) |
| `projects/activated-sludge/` | Hackathon page; `demo.html` is a static port of `app.py` (`calc.js` = the five calculation steps) |

Outside dependencies: Plotly.js from cdn.plot.ly (charts) and map tiles (CE-397 map).

## Test locally
```bash
cd ~/Documents/rafaa-t.github.io
python3 -m http.server 8000
```
Open http://localhost:8000 and click through all four projects.

## Publish (one time)
1. On GitHub, create a **public** repository named exactly `rafaa-t.github.io` (no README).
2. In Terminal:
   ```bash
   cd ~/Documents/rafaa-t.github.io
   git init
   git add .
   git commit -m "First version of portfolio"
   git branch -M main
   git remote add origin https://github.com/rafaa-t/rafaa-t.github.io.git
   git push -u origin main
   ```
3. Repository **Settings → Pages → Deploy from a branch → main / (root) → Save**.
4. Live at https://rafaa-t.github.io in 1–5 minutes.

## Updating
- CE-397 map: copy the team repo's new `output/grid_map.html` over `projects/texas-grid-market/demo.html`.
- CE-377K data: edit files in `projects/ercot-large-loads/data/`, then run `python3 build_data.py` in that folder.
- CV: edit `cv/index.html` directly.
