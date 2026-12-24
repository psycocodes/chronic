/** Where the three hands stand, in degrees from twelve. */
export function handAngles(date) {
  const second = date.getSeconds() * 6, minute = date.getMinutes() * 6 + second / 60;
  return { hour: (date.getHours() % 12) * 30 + minute / 12, minute, second };
}
