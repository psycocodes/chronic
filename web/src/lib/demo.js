// Fixture payloads in the exact wire formats the Android app and iOS Shortcut produce.
const H = 3600, M = 60;
export const DEMO_ANDROID = {
  v: 1, src: 'android', days: 7, device: 'Nothing Phone (demo)',
  apps: [
    { n: 'Instagram', p: 'com.instagram.android', s: 7 * (2 * H + 10 * M), c: 4 },
    { n: 'YouTube', p: 'com.google.android.youtube', s: 7 * (1 * H + 25 * M), c: 2 },
    { n: 'WhatsApp', p: 'com.whatsapp', s: 7 * (58 * M), c: 4 },
    { n: 'Firefox', p: 'org.mozilla.firefox', s: 7 * (41 * M) },
    { n: 'Spotify', p: 'com.spotify.music', s: 7 * (37 * M), c: 1 },
    { n: 'ChatGPT', p: 'com.openai.chatgpt', s: 7 * (26 * M) },
    { n: 'Camera', p: 'com.nothing.camera', s: 7 * (12 * M), c: 3 },
    { n: 'Photos', p: 'com.google.android.apps.photos', s: 7 * (14 * M), c: 3 },
    { n: 'Discord', p: 'com.discord', s: 7 * (22 * M), c: 4 },
    { n: 'Hinge', p: 'co.hinge.app', s: 7 * (17 * M), c: 4 },
    { n: 'Settings', p: 'com.android.settings', s: 7 * (6 * M) },
    { n: 'Clash Royale', p: 'com.supercell.clashroyale', s: 7 * (19 * M), c: 0 },
  ],
  daily: [7.1, 6.4, 8.2, 7.7, 5.9, 9.3, 6.8].map((h) => Math.round(h * H)),
  hourly: [55, 40, 22, 8, 2, 1, 3, 12, 20, 18, 16, 19, 24, 22, 19, 18, 21, 26, 30, 34, 38, 44, 50, 52].map((m) => m * M * 7),
  unlocks: 7 * 96, notifs: 7 * 241,
  longest: { n: 'YouTube', s: 2 * H + 44 * M },
  // Same shape WrapCollector sends: rolling yearly bucket + monthly buckets + yearly unlock EventStats.
  year: {
    from: '2025-12-09', to: '2026-12-10', days: 366, s: 2489 * H,
    top: [
      { n: 'Instagram', p: 'com.instagram.android', s: 812 * H, c: 4 }, { n: 'YouTube', p: 'com.google.android.youtube', s: 540 * H, c: 2 },
      { n: 'WhatsApp', p: 'com.whatsapp', s: 361 * H, c: 4 }, { n: 'Firefox', p: 'org.mozilla.firefox', s: 205 * H },
      { n: 'Spotify', p: 'com.spotify.music', s: 188 * H, c: 1 }, { n: 'Clash Royale', p: 'com.supercell.clashroyale', s: 120 * H, c: 0 },
      { n: 'Hinge', p: 'co.hinge.app', s: 64 * H, c: 4 }, { n: 'ChatGPT', p: 'com.openai.chatgpt', s: 97 * H },
    ],
    months: [['2026-06-12', 6.1], ['2026-07-12', 7.4], ['2026-08-11', 8.3], ['2026-09-10', 6.6], ['2026-10-10', 7.0], ['2026-11-09', 7.6]]
      .map(([from, h]) => ({ from, to: new Date(Date.parse(from) + 30 * 864e5).toISOString().slice(0, 10), s: Math.round(h * 30 * H) })),
    unlocks: { n: 33580, days: 366 },
  },
};
// iOS Shortcut text format: "App::seconds" one per line, totals for the chosen window (here 7 days).
export const DEMO_IOS_TEXT = [
  'TikTok::' + 7 * (2 * H + 40 * M),
  'Instagram::' + 7 * (1 * H + 5 * M),
  'Messages::' + 7 * (45 * M),
  'Snapchat::' + 7 * (38 * M),
  'Safari::1h 15m',
  'Spotify::' + 7 * (50 * M),
  'Photos::' + 7 * (9 * M),
  'Camera::' + 7 * (11 * M),
  'Netflix::' + 7 * (31 * M),
  'Pinterest::' + 7 * (16 * M),
].join('\n');
