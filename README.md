# manojitht.github.io

My portfolio: [manojitht.github.io](https://manojitht.github.io)

The site is an island made of layered paper, drawn in 3D. Scrolling follows a trail from the shore to the summit, and each landmark is a job, project or award. The summit is under cloud because my current work is confidential.

## Structure

| File | What it does |
| :--- | :--- |
| `index.html` | All page content |
| `style.css` | Layout, type, and the day and night themes |
| `js/island.js` | Builds and draws the island in WebGL2: terrain, trail, buildings, lighting |
| `js/main.js` | Camera stops, map labels, the tool finder, themes and dialogs |
| `js/pack.js` | Container packing demo |
| `js/agent.js` | Semantic cache demo |
| `js/screen.js` | Résumé ranking demo |

There is no build step and there are no dependencies. Visitors who prefer reduced motion get still views, and browsers without WebGL2 get a picture of the island.

To move a landmark, edit `PLACES` in `js/island.js`. To change how the camera frames it, edit `STOPS` in `js/main.js`.

## Run it locally

```
python -m http.server 8000
```

Then open `http://localhost:8000`. Pushing to `main` deploys the site.

Typefaces: Brygada 1918 and Schibsted Grotesk, both under the SIL Open Font License.
