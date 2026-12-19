# Will Jedrzejczak

A static portfolio. There’s no package manager, build step or hosted runtime.

## Local preview

In the folder containing `index.html`, run `python preview.py --open`. The preview listens only on [127.0.0.1](http://127.0.0.1:4173/). Press Ctrl+C in that terminal to stop it. If the port is already in use, run `python preview.py 4200 --open`.

Use HTTP for the preview. Browsers can block the local font and other assets when opening the HTML file directly. The accompanying [scroll walkthrough](walkthrough.mp4) is a silent recording of the desktop layout, separate from the site.

## Using the site

- Scroll down to move through the opening scene. The navigation links jump directly to the sections.
- **View experience** opens the work section. Individual roles expand, and **Expand all** reveals the full history.
- Scroll vertically, swipe horizontally or use the project buttons to browse the gallery. Left and right arrow keys work when the gallery controls have focus.
- Use the pause button or **More → Reduce motion** for a linear page with all four projects in a grid. The initial mode follows the operating system. Short windows also fall back to normal document flow when a scene would clip its content.

## Files and credits

- `index.html` contains the full story, role details, recommendations and links. The portfolio builds on revision `c8fea36` with updated experience and photographs supplied by Will. The web versions of his photographs live in `images/portfolio/`.
- `styles.css` includes the responsive layout and the default static reading order. `site.js` layers on the scroll choreography, keyboard controls and Washington time. The opening and gallery use native scroll timelines where supported. Other browsers scrub the same keyframes using cached section positions.
- The opening and closing scenes share a pre-rendered Earth image. `assets/orbit.webp` and `assets/orbit-mobile.webp` are sized for desktop and mobile. A separate layer of stars and scroll-driven transforms give the view depth. The city-light texture in `assets/lights.webp` comes from the North American portion of [NASA Earth Observatory’s 2016 Black Marble, 3 km color map](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/). Lighting, clouds and stars are artistic effects. The clock shows local time in Washington, DC. The satellite data is historical.
- `earth.js` and `assets/horizon.webp` are the original renderer and still. The live page needs neither WebGL nor the source textures. The UAV, Friend(s) and MusicCPR illustrations are served as WebP files to avoid rasterizing the detailed paths during a scroll. The original SVGs are in `assets/` alongside the WJ monogram.
- [Inter Variable 4.1](https://rsms.me/inter/) by the Inter Project Authors is served as a local Latin subset with its [SIL Open Font License](fonts/Inter-LICENSE.txt). The original Aeonik files are unused.
