# manojitht.github.io

My portfolio: [manojitht.github.io](https://manojitht.github.io)

The page opens in human vision, a light view. "Machine vision" in the header shows it through a machine's eye: it wakes up, scans my portrait in red, then a mustard view takes over. Projects sit under each job and open as case files, each with its own link such as `#parcel-agent`. Three of them have small demos that run in the browser on made-up data.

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
| `js/files.js` | Case files: card lock-on, window and links |
| `js/main.js` | Startup, navigation, readouts, certificates and contact replies |

There is no build step and there are no dependencies. Visitors who prefer reduced motion get a still page, and browsers without WebGL2 get a tinted photo.

## Contact form

The form is delivered by [Web3Forms](https://web3forms.com). Paste the access key into `data-key` on the form in `index.html`; the key is meant to be public. While it is empty, the form opens the visitor's email app instead.

## Run it locally

```
python -m http.server 8000
```

Then open `http://localhost:8000`. The portrait scan needs a local server; it doesn't run when the file is opened directly.
