// What a search result or a shared link says about each public page. pages-build.js writes these into the HTML, and App puts the titles in the tab.
export const SITE = 'https://chronicallyonline.site';
export const NAME = 'Chronic';
export const PAGES = {
  '/': { title: NAME, h1: 'How chronically online are you?',
    about: 'Turn your phone’s screen time into a wrapped you can share. Free, no account, for iPhone and Android. Compare with friends in a room.' },
  '/connect/ios': { title: 'Screen Time Wrapped for iPhone', h1: 'Screen time wrapped for iPhone',
    about: 'A free Shortcut reads your last week of Screen Time and opens it as a wrapped in your browser. No account. Needs iOS 26 or later.' },
  '/connect/android': { title: 'Screen Time Wrapped for Android', h1: 'Screen time wrapped for Android',
    about: 'A small free app reads your screen time on your phone and opens it as a wrapped in your browser. No account.' },
  '/room': { title: 'Compare screen time with friends', h1: 'Compare screen time with friends',
    about: 'Start a room, send the link, and get a blend with each friend, awards, a yearbook and a leaderboard. For up to 30 people on iPhone and Android.' },
  '/privacy': { title: 'What leaves your phone', h1: 'What leaves your phone?',
    about: 'On your own, your numbers stay in your browser. In a room, your friends see a summary. There is no account.' },
};
export const titleOf = (path) => (PAGES[path] && path !== '/' ? `${PAGES[path].title} | ${NAME}` : NAME);
