# Slide 10: Open envelope and live note

ES module; no per-viewer video or Canvas. Serve this directory over HTTP(S), or in your own bundle with its assets. Every file resolves relative to the module URL.

    import { mount } from './10/index.js';
    const slide = mount(document.querySelector('#envelope'), {
      title: 'EARLIEST RECORDED INSTALL',
      app: 'Signal',
      since: 'Since',
      year: '2024',
      autoplay: true
    });
    await slide.ready;
    slide.replay();
    slide.update({ app: 'WhatsApp', year: '2021', replay: true });
    slide.destroy();

mount(host,data) appends a responsive inline SVG (716 by 1268). It returns svg, ready, replay(), update(patch), destroy(). App data goes into live SVG text and is safe to set from strings. Long values scale to the note; showBrandMark:false disables the optional WhatsApp mark. The mark displays only for WhatsApp. autoplay:false shows the settled scene until requested. Multiple hosts use independent clip IDs.

Layer order: clean-fold stationary scene (including the back flap, single fixed crease, front pocket, original flower, and ribbon); deployed aperture; moving blank photographed paper and live note text; stationary wax. No other layers move. The 670ms hold and 2.1s lift preserve the reference timing. Reduced motion shows the settled full note and cancels live motion if the system setting changes. Fonts are local source art files; if licensing calls for it, substitute authorized local fonts in index.js.

To inspect, run a static web server in this directory, then open preview.html. prepare.py records the local source extraction, and is not needed to deploy/run the module.
