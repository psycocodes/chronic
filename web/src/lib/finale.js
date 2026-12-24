// The slide after the last slide: the cat you got texts you, then the site opens what comes next.
// It only exists in the player. Films, saves and the slide list never include it.
import { TYPES } from './cats.js';

export const TEXTS = [{ at: 900, text: 'hey, that’s every slide' }, { at: 2100, text: 'don’t go yet' }, { at: 3300, text: 'i’m opening something for you' }];
export const COUNT = 3900; // When the countdown starts. It runs for three seconds, and a slide lasts seven.

export const finaleCard = (type) => ({
  id: 'end', label: 'What’s next', color: '#4a7fe8', data: { type: type in TYPES ? type : 'Checker' },
  alt: `The ${type} texts you: ${TEXTS.map(({ text }) => text).join('. ')}. Opening Chronic OS.`,
});
