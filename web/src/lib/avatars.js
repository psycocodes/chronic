// Halftone cutouts of the wrap's own cats and the two homepage fish.
export const AVATARS = ['clockwatcher', 'scroller', 'royal', 'hero', 'night-owl', 'high-five', 'goldfish', 'red-fish'];
export const AVATAR_NAMES = {
  clockwatcher: 'Clock Watcher', scroller: 'Deep Scroller', royal: 'Group Chat Royal', hero: 'Main Character',
  'night-owl': 'Night Owl', 'high-five': 'High Five', goldfish: 'Goldfish Memory', 'red-fish': 'Big Fish',
};

export const randomAvatar = (not) => {
  const pool = AVATARS.filter((name) => name !== not);
  return pool[Math.floor(Math.random() * pool.length)];
};

// Members saved before avatars existed get a stable one from their id.
export function avatarOf(member) {
  if (AVATARS.includes(member.avatar)) return member.avatar;
  const key = String(member.id || member.name);
  return AVATARS[[...key].reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATARS.length];
}
