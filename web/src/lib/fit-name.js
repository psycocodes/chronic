/** A name that fits: cut after `max` characters, with an ellipsis. Counts whole characters, so an emoji is never split. */
export function short(name, max) {
  const letters = [...String(name ?? '').trim()];
  return letters.length > max ? `${letters.slice(0, max).join('').trimEnd()}…` : letters.join('');
}
