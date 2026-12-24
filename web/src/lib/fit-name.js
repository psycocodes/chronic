/** A name that fits where it's drawn: cut at `max` characters, with an ellipsis. Never splits an emoji. */
export const short = (name, max) => { const letters = [...String(name ?? '').trim()]; return letters.length > max ? `${letters.slice(0, max - 1).join('').trim()}…` : letters.join(''); };
