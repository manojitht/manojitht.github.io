# manojitht.github.io

My portfolio: [manojitht.github.io](https://manojitht.github.io)

The page is seen through a machine's eye. It scans my portrait in red, then a cold blue view takes over and reads out my work, projects and skills. "Human vision" in the header switches to a light version. Three case studies have small demos that run in the browser on made-up data.

## Structure

| File | Purpose |
| :--- | :--- |
| `index.html` | All page content and the cyborg blueprint |
| `style.css` | Layout, type and both views |
| `js/vision.js` | WebGL2 portrait scan |
| `js/objects.js` | Wireframe scans of the personal projects |
| `js/pack.js` | Container packing demo |
| `js/agent.js` | Semantic cache demo |
| `js/screen.js` | Résumé ranking demo |
| `js/main.js` | Startup, navigation, readouts, certificates and contact replies |

There is no build step and there are no dependencies. Visitors who prefer reduced motion get a still page, and browsers without WebGL2 get a tinted photo.

## Run it locally

```
python -m http.server 8000
```

Then open `http://localhost:8000`. The portrait scan needs a local server; it doesn't run when the file is opened directly.
