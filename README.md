# manojitht.github.io

My portfolio: [manojitht.github.io](https://manojitht.github.io)

The page is built around one idea, noise becoming form. The hero starts as static and resolves into a portrait, the way a diffusion model works. Three case studies have small demos that run in the browser on made-up data.

## Structure

| File | What it does |
| :--- | :--- |
| `index.html` | All page content |
| `style.css` | Layout, type and both colour themes |
| `js/noise.js` | WebGL2 noise effect used in the hero and contact sections |
| `js/pack.js` | Container packing demo |
| `js/agent.js` | Semantic cache demo |
| `js/screen.js` | Résumé ranking demo |
| `js/main.js` | Theme, navigation, certificates and the opening sequence |

There is no build step and there are no dependencies. The noise effect is skipped for visitors who prefer reduced motion or whose browser lacks WebGL2.

## Run it locally

```
python -m http.server 8000
```

Then open `http://localhost:8000`. Pushing to `main` deploys the site.

The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo), under the SIL Open Font License.
