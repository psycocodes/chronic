import scene from './scene.js';
import css from './scene-style.js';
import { rig, stock, asset, DUR } from './rig.js';

/** `pillow(name, {size, turn, seed})` returns a canvas; `pile` is the list of app names in the machine. */
export function mount(host, data) {
  const { app, pile, pillow, usage, usageNote = 'of mobile data from this app', subtitle = 'The claw goes for your biggest data user.', footer = '', autoplay = true, reducedMotion = false } = data;
  const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = css + '.print-cap, footer{border:0!important}';
  const card = document.createElement('article');
  card.className = 'card08';
  card.innerHTML = scene.replace(/__LAYER__\/([\w.-]+)/g, (_, f) => asset(f));
  shadow.replaceChildren(style, card);
  const write = (selector, value) => { card.querySelector(selector).textContent = String(value); };
  write('.print-copy h2', app);
  write('.print-copy p', subtitle);
  write('.arcade-usage', usage);
  write('.arcade-usage-note', usageNote);
  write('footer', footer);
  if (String(app).length > 13) card.querySelector('h2').dataset.long = '';
  const stage = card.querySelector('.arcade-stage'), machine = stage.querySelector('.arcade-glass');
  machine.setAttribute('aria-label', `Claw machine picks up a ${app} pillow`);
  let motion, alive = true;
  const still = reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches || !autoplay;
  const ready = document.fonts.load('80px Pixelta').catch(() => {}).then(() => {
    if (!alive) return;
    stock(machine, { app, pile, pillow });
    motion = rig(stage);
    if (still) motion.seek(DUR); else motion.play();
  });
  return { ready, seek: (ms) => motion?.seek(ms), destroy() { alive = false; motion?.destroy(); card.remove(); } };
}
