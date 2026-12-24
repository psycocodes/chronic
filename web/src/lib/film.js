// Films the whole wrap in this browser: slides that are painted on a canvas play for real, the rest get a slow push in.
import { soundsOf } from '../deck/cues.js';
import { sound } from '../sound.js';

export const FILM_W = 720, FILM_H = 1280;
const seconds = { 1: 5, 2: 6, 6: 3.5, 8: 7.6, 13: 4.6, 15: 5.6 };
const wordsAt = { 8: 5400, 15: 2700 };
export const lengthOf = (card) => seconds[card.id] ?? 2.8;
export const isAlive = (card) => card.id in seconds;

const kinds = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
const kind = () => (typeof MediaRecorder === 'undefined' ? null : kinds.find((type) => MediaRecorder.isTypeSupported(type)));
export const canFilm = () => Boolean(kind() && HTMLCanvasElement.prototype.captureStream);

/** `scenes` yields { card, still, words, front, live() } in order; `front` lies over the moving part all the time; live() mounts the moving slide and gives { canvases, box, stop }. */
export async function film(screen, scenes, { name, onProgress, signal }) {
  const ctx = screen.getContext('2d', { alpha: false }), type = kind();
  const total = scenes.reduce((sum, { card }) => sum + lengthOf(card), 0);
  const stream = screen.captureStream(30), track = sound.record();
  if (track) stream.addTrack(track);
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 7e6 }), parts = [];
  recorder.ondataavailable = ({ data }) => { if (data.size) parts.push(data); };
  const finished = new Promise((resolve, reject) => { recorder.onstop = resolve; recorder.onerror = ({ error }) => reject(error); });
  let done = 0, before = null;
  try {
    for (const scene of scenes) {
      const { card } = scene, long = lengthOf(card) * 1000;
      const [still, words, front] = await Promise.all([scene.still(), scene.words?.(), scene.front?.()]), live = await scene.live?.();
      if (signal.aborted) { live?.stop(); break; }
      await sound.rest(false);
      const { place, cues } = soundsOf(card);
      sound.ambience(place); sound.stop(); sound.cue(cues);
      if (recorder.state === 'inactive') recorder.start(1000); else recorder.resume();
      await new Promise((resolve) => {
        let spent = 0, last;
        const draw = (now) => {
          // A hidden tab stops drawing; the film waits for it instead of jumping. A slow phone still draws a few times a second, and keeps to the clock.
          spent += Math.min(500, now - (last ?? now)); last = now;
          const t = Math.min(1, spent / long), push = live ? 1 : 1 + .045 * (1 - (1 - t) ** 2);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.fillStyle = card.color; ctx.fillRect(0, 0, FILM_W, FILM_H);
          ctx.setTransform(push, 0, 0, push, FILM_W * (1 - push) / 2, FILM_H * (1 - push) / 2);
          ctx.drawImage(still, 0, 0, FILM_W, FILM_H);
          for (const canvas of live?.canvases ?? []) { const [x, y, w, h] = live.box(canvas); ctx.drawImage(canvas, x * FILM_W, y * FILM_H, w * FILM_W, h * FILM_H); }
          if (front) ctx.drawImage(front, 0, 0, FILM_W, FILM_H);
          if (words) { ctx.globalAlpha = Math.max(0, Math.min(1, (spent - (wordsAt[card.id] ?? 200)) / 400)); ctx.drawImage(words, 0, 0, FILM_W, FILM_H); ctx.globalAlpha = 1; }
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          if (before && spent < 340) { ctx.fillStyle = before; ctx.fillRect(-FILM_W * (1 - (1 - spent / 340) ** 3), 0, FILM_W, FILM_H); }
          onProgress((done + spent / 1000) / total);
          if (spent >= long || signal.aborted) resolve(); else requestAnimationFrame(draw);
        };
        requestAnimationFrame(draw);
      });
      recorder.pause(); await sound.rest(true);
      live?.stop(); before = card.color; done += lengthOf(card);
      if (signal.aborted) break;
    }
  } finally {
    await sound.rest(false); sound.stop();
    if (recorder.state === 'inactive') recorder.onstop?.(); else recorder.stop();
    await finished;
    track?.stop(); stream.getTracks().forEach((one) => one.stop());
  }
  if (signal.aborted || !parts.length) return null;
  const mp4 = type.startsWith('video/mp4');
  return new File(parts, `${name}.${mp4 ? 'mp4' : 'webm'}`, { type: mp4 ? 'video/mp4' : 'video/webm' });
}
