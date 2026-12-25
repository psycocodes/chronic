// What somebody's own page puts first: their wrap until it has been played, then their keepsake, then their friends.
/** From the two notes kept in the browser. A wrap from before `seen` was written counts as played. */
export const stageOf = (seen, kept) => (seen === '0' ? 'play' : kept === '1' ? 'friends' : 'keepsake');
const end = (p) => p?.year?.to ?? p?.to;
/** The app sends the numbers again each time it's opened. The same person's on the same day are the wrap that's already here. */
export const sameWrap = (mine, who, next, nextWho) => Boolean(mine && who && who === nextWho && end(mine) && end(mine) === end(next));
