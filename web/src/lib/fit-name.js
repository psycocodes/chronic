/** Cuts a name to `max` characters, the last one an ellipsis when something was left out. */
export function short(name, max) {
  const letters = [...String(name ?? '').trim()];
  return letters.length > max ? letters.slice(0, max - 1).join('').trimEnd() + '…' : letters.join('');
}
