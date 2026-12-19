# Will Jedrzejczak

A static portfolio. There’s no package manager, build step or hosted runtime.

## Local preview

In the folder containing `index.html`, run `python preview.py --open`. The preview listens only on [127.0.0.1](http://127.0.0.1:4173/). Press Ctrl+C in that terminal to stop it. If the port is already in use, run `python preview.py 4200 --open`.

Use HTTP for the preview. Browsers can block the local font and WebGL textures when opening the HTML file directly. The accompanying [scroll walkthrough](walkthrough.mp4) is a silent recording of the desktop layout, separate from the site.

## Using the site

- Scroll down to move through the opening scene. The navigation links jump directly to the sections.
- **View experience** opens the work section. Individual roles expand, and **Expand all** reveals the full history.
- Scroll vertically, swipe horizontally or use the project buttons to browse the gallery. Left and right arrow keys work when the gallery controls have focus.
- Use the pause button or **More → Reduce motion** for a linear page with all four projects in a grid. The initial mode follows the operating system. Short windows also fall back to normal document flow when a scene would clip its content.
- Sound starts off. The optional ambient track is synthesized locally. It can be turned off in the opening scene or from the menu.

## Files and credits

- `index.html` contains the full story, role details, recommendations and links. The copy and photos come from the original portfolio at revision `c8fea36`.
- `styles.css` includes the responsive layout and the default static reading order. `site.js` layers on the scroll choreography, keyboard controls, optional sound and Washington time.
- `earth.js` draws a perspective globe in WebGL 2. The city-light texture in `assets/lights.webp` comes from the North American portion of [NASA Earth Observatory’s 2016 Black Marble, 3 km color map](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/). Lighting, clouds and stars are artistic effects. The clock shows local time in Washington, DC. The satellite data is historical.
- `assets/horizon.webp` is a still from the same renderer for static reading and browsers without WebGL. The four project illustrations and WJ monogram are original SVGs.
- [Inter Variable 4.1](https://rsms.me/inter/) by the Inter Project Authors is served from this folder with its [SIL Open Font License](fonts/Inter-LICENSE.txt). The original Aeonik files are unused.
