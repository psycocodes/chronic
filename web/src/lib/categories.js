// Category system shared by Android (package + OS category) and iOS (display name only).
export const CATS = {
  social:    { label: 'Social',          emoji: '🫠', color: '#FF3D8B', vibe: 'the feed' },
  shortvid:  { label: 'Short video',     emoji: '🌀', color: '#D4FF3A', vibe: 'brainrot' },
  video:     { label: 'Video & streaming', emoji: '📺', color: '#FF6B1A', vibe: 'one more episode' },
  messaging: { label: 'Group chats',     emoji: '💬', color: '#3DDCFF', vibe: 'the gc' },
  browser:   { label: 'Browsers',        emoji: '🦊', color: '#FFB800', vibe: '47 open tabs' },
  music:     { label: 'Music & audio',   emoji: '🎧', color: '#9B5CFF', vibe: 'main character soundtrack' },
  games:     { label: 'Games',           emoji: '🎮', color: '#00E08A', vibe: 'one more round' },
  gallery:   { label: 'Gallery & camera', emoji: '📸', color: '#FF8FB1', vibe: 'photo dump curator' },
  ai:        { label: 'AI chats',        emoji: '🤖', color: '#7CFFCB', vibe: 'asks the bot first' },
  tools:     { label: 'Tools & utilities', emoji: '🛠️', color: '#B8C0D9', vibe: 'settings tinkerer' },
  productivity: { label: 'Work & study', emoji: '📚', color: '#5B8CFF', vibe: 'allegedly productive' },
  shopping:  { label: 'Shopping & food', emoji: '🛍️', color: '#FF5E5E', vibe: 'add to cart' },
  dating:    { label: 'Dating',          emoji: '💘', color: '#FF4FD8', vibe: 'swipe era' },
  finance:   { label: 'Money',           emoji: '💸', color: '#6BE36B', vibe: 'checking the balance (again)' },
  maps:      { label: 'Maps & travel',   emoji: '🗺️', color: '#4FD1C5', vibe: 'where are we going' },
  reading:   { label: 'News & reading',  emoji: '📰', color: '#E8DCC4', vibe: 'doomreading' },
  other:     { label: 'Other',           emoji: '✨', color: '#8A8AA3', vibe: 'mysterious' },
};

// Keys are lowercase display names or package names. Order of RULES matters (first match wins).
const EXACT = {
  instagram: 'social', 'com.instagram.android': 'social', threads: 'social', 'com.instagram.barcelona': 'social',
  facebook: 'social', 'com.facebook.katana': 'social', x: 'social', twitter: 'social', 'com.twitter.android': 'social',
  snapchat: 'social', 'com.snapchat.android': 'social', reddit: 'social', 'com.reddit.frontpage': 'social',
  pinterest: 'social', 'com.pinterest': 'social', linkedin: 'social', 'com.linkedin.android': 'social',
  bluesky: 'social', 'xyz.blueskyweb.app': 'social', bereal: 'social', 'bereal.': 'social', tumblr: 'social',
  tiktok: 'shortvid', 'com.zhiliaoapp.musically': 'shortvid', 'com.ss.android.ugc.trill': 'shortvid',
  'moj': 'shortvid', 'josh': 'shortvid', 'in.mohalla.video': 'shortvid', 'com.eterno.shortvideos': 'shortvid',
  youtube: 'video', 'com.google.android.youtube': 'video', netflix: 'video', 'com.netflix.mediaclient': 'video',
  'prime video': 'video', 'com.amazon.avod.thirdpartyclient': 'video', hotstar: 'video', 'jiohotstar': 'video',
  'in.startv.hotstar': 'video', twitch: 'video', 'tv.twitch.android.app': 'video', 'disney+': 'video', crunchyroll: 'video',
  whatsapp: 'messaging', 'com.whatsapp': 'messaging', 'whatsapp business': 'messaging', 'com.whatsapp.w4b': 'messaging',
  telegram: 'messaging', 'org.telegram.messenger': 'messaging', discord: 'messaging', 'com.discord': 'messaging',
  messages: 'messaging', 'com.google.android.apps.messaging': 'messaging', messenger: 'messaging', 'com.facebook.orca': 'messaging',
  signal: 'messaging', 'org.thoughtcrime.securesms': 'messaging', imessage: 'messaging', facetime: 'messaging', phone: 'messaging',
  slack: 'productivity', 'com.slack': 'productivity', teams: 'productivity', 'microsoft teams': 'productivity',
  gmail: 'productivity', 'com.google.android.gm': 'productivity', mail: 'productivity', outlook: 'productivity',
  notion: 'productivity', 'notion.id': 'productivity', 'google docs': 'productivity', docs: 'productivity', drive: 'productivity',
  calendar: 'productivity', notes: 'productivity', 'google classroom': 'productivity', duolingo: 'productivity', zoom: 'productivity',
  chrome: 'browser', 'com.android.chrome': 'browser', firefox: 'browser', 'org.mozilla.firefox': 'browser', 'org.mozilla.fenix': 'browser',
  safari: 'browser', brave: 'browser', 'com.brave.browser': 'browser', edge: 'browser', 'com.microsoft.emmx': 'browser',
  opera: 'browser', 'arc search': 'browser', 'samsung internet': 'browser', 'com.sec.android.app.sbrowser': 'browser',
  'duckduckgo': 'browser', 'com.duckduckgo.mobile.android': 'browser',
  spotify: 'music', 'com.spotify.music': 'music', 'apple music': 'music', music: 'music', 'youtube music': 'music',
  'com.google.android.apps.youtube.music': 'music', 'jiosaavn': 'music', 'com.jio.media.jiobeats': 'music', podcasts: 'music', audible: 'music',
  photos: 'gallery', 'google photos': 'gallery', 'com.google.android.apps.photos': 'gallery', gallery: 'gallery', camera: 'gallery',
  'com.nothing.camera': 'gallery', 'com.android.camera': 'gallery', 'com.sec.android.gallery3d': 'gallery', 'com.miui.gallery': 'gallery',
  snapseed: 'gallery', lightroom: 'gallery', vsco: 'gallery', capcut: 'gallery', 'com.lemon.lvoverseas': 'gallery', picsart: 'gallery',
  chatgpt: 'ai', 'com.openai.chatgpt': 'ai', claude: 'ai', 'com.anthropic.claude': 'ai', gemini: 'ai',
  'com.google.android.apps.bard': 'ai', perplexity: 'ai', 'ai.perplexity.app.android': 'ai', copilot: 'ai', grok: 'ai',
  settings: 'tools', 'com.android.settings': 'tools', files: 'tools', clock: 'tools', calculator: 'tools', 'app store': 'tools',
  'play store': 'tools', 'com.android.vending': 'tools', 'google': 'tools', 'com.google.android.googlequicksearchbox': 'tools',
  amazon: 'shopping', 'in.amazon.mshop.android.shopping': 'shopping', flipkart: 'shopping', 'com.flipkart.android': 'shopping',
  myntra: 'shopping', meesho: 'shopping', swiggy: 'shopping', 'in.swiggy.android': 'shopping', zomato: 'shopping',
  'com.application.zomato': 'shopping', blinkit: 'shopping', zepto: 'shopping', 'uber eats': 'shopping', shein: 'shopping', temu: 'shopping',
  tinder: 'dating', 'com.tinder': 'dating', bumble: 'dating', 'com.bumble.app': 'dating', hinge: 'dating', 'co.hinge.app': 'dating',
  grindr: 'dating', aisle: 'dating',
  gpay: 'finance', 'google pay': 'finance', 'com.google.android.apps.nbu.paisa.user': 'finance', phonepe: 'finance',
  'com.phonepe.app': 'finance', paytm: 'finance', 'net.one97.paytm': 'finance', cred: 'finance', wallet: 'finance', zerodha: 'finance', groww: 'finance',
  maps: 'maps', 'google maps': 'maps', 'com.google.android.apps.maps': 'maps', uber: 'maps', 'com.ubercab': 'maps', ola: 'maps', rapido: 'maps',
  kindle: 'reading', medium: 'reading', 'google news': 'reading', inshorts: 'reading', news: 'reading', books: 'reading', wattpad: 'reading',
  'clash royale': 'games', 'clash of clans': 'games', 'bgmi': 'games', 'free fire': 'games', 'pokémon go': 'games', 'chess': 'games',
  'subway surfers': 'games', 'candy crush saga': 'games', 'genshin impact': 'games', 'roblox': 'games', 'minecraft': 'games', 'ludo king': 'games',
};

const RULES = [
  [/reels|shorts|tiktok/, 'shortvid'],
  [/browser|firefox|chrome|safari/, 'browser'],
  [/camera|gallery|photo|cam\b/, 'gallery'],
  [/chat|messag|whatsapp|telegram/, 'messaging'],
  [/music|radio|podcast|audio/, 'music'],
  [/pay|bank|wallet|upi|money/, 'finance'],
  [/game|clash|craft|chess|ludo|puzzle/, 'games'],
  [/mail|docs|office|sheets|notes|calendar|classroom|learn/, 'productivity'],
  [/tv|video|stream|prime|movie/, 'video'],
  [/shop|cart|store|food/, 'shopping'],
  [/news|read|book/, 'reading'],
  [/map|ride|cab|travel/, 'maps'],
  [/settings|file|clock|calc|launcher|keyboard|vpn|clean/, 'tools'],
];

// Android ApplicationInfo.category ints → our buckets
const ANDROID_CAT = { 0: 'games', 1: 'music', 2: 'video', 3: 'gallery', 4: 'social', 5: 'reading', 6: 'maps', 7: 'productivity', 8: 'tools' };

export function categorize({ name = '', pkg = '', acat } = {}) {
  const n = name.trim().toLowerCase();
  const p = pkg.trim().toLowerCase();
  if (EXACT[p]) return EXACT[p];
  if (EXACT[n]) return EXACT[n];
  for (const [re, cat] of RULES) if (re.test(n) || re.test(p)) return cat;
  if (acat != null && ANDROID_CAT[acat]) return ANDROID_CAT[acat];
  return 'other';
}

export const SENSITIVE = new Set(['dating', 'finance']);
