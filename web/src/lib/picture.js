const found = new Map();

// Any download may take as long as it needs, but one that has stood still for 20 seconds never fails by itself.
async function download(src) {
  const stop = new AbortController(); let timer;
  const moving = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), 20e3); };
  try {
    moving();
    const response = await fetch(src, { signal: stop.signal }), body = response.body?.getReader();
    do moving(); while (body && !(await body.read()).done);
    return response.status;
  } finally { clearTimeout(timer); }
}

/** Fetches a file into the browser's cache. A bad connection is waited out, however long it takes; a file that isn't there is an error. */
export async function arrive(src) {
  for (let wait = 500, missing = 0; ; wait = Math.min(wait * 2, 8000)) {
    const status = await download(src).catch(() => 0);
    if (status >= 200 && status < 300) return;
    if (status && ++missing === 3) throw new Error(`${status} for ${src}`);
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
}

/** The decoded picture, fetched once and held on to, so the browser never has to get it again. */
export function picture(src) {
  if (!found.has(src)) found.set(src, (async () => { await arrive(src); const img = new Image(); img.src = src; await img.decode(); return img; })().catch((error) => { found.delete(src); throw error; }));
  return found.get(src);
}
