// Links carry people's stats in the fragment and room codes in the path or query; none of that goes to analytics.
export function scrub(event) {
  const { origin, pathname } = new URL(event.url);
  return { ...event, url: origin + pathname.replace(/^\/r\/[^/]+/, '/r/room') };
}
