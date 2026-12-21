# Chronic slide 09
The browser-native slide uses the approved gray floor tiles, rug and fringe. The drawer, lip and footer are separate images. Live SVG report ink is drawn onto the original paper at its original coordinates, then moves with the drawer. No footage or prerecorded frames are used.

Import { mount } from './09/index.js' and pass a host element followed by an optional data object. Keep assets/ next to index.js; URLs are relative to the module. Run the optional demo.html through any static HTTP server.

Data:
- downloadMB (defaults to 4,000,000), uploadMB (100,000): nonnegative decimal MB. Stat labels, ratio, heading and bars update without changing the animation. When upload is zero, display the downloaded amount instead of a ratio.
- autoplay (true): set false to start with the drawer open.
- showReplay (true): set false to hide the standalone Replay drawer control.
- windowLabel (optional): custom copy replaces the default approved sample footer.

The returned controller provides ready (assets loaded), element, duration (milliseconds), update(data), replay(), seek(ms) and destroy(). For example: mount(host, { downloadMB: 2100000, uploadMB: 300000 }). Replay honors the browser's reduced-motion setting and shows the open drawer instead.

Layers, back to front: fixed floor/rug/fringe, moving green drawer and report, fixed foreground lip, footer. The drawer only translates vertically into view. Data styling, image assets and motion are scoped to this module.
