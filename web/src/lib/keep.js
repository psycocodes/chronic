// Keeps designs and photos in this browser, so a keepsake is still there next time. Nothing is sent anywhere.
const open = () => new Promise((resolve, reject) => {
  const ask = indexedDB.open('chronic-keepsake', 1);
  ask.onupgradeneeded = () => ask.result.createObjectStore('kept');
  ask.onsuccess = () => resolve(ask.result);
  ask.onerror = () => reject(ask.error);
});
const run = async (mode, act) => {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const job = db.transaction('kept', mode), ask = act(job.objectStore('kept'));
      job.oncomplete = () => resolve(ask.result);
      job.onerror = job.onabort = () => reject(job.error);
    });
  } finally { db.close(); }
};
export const recall = (key) => run('readonly', (kept) => kept.get(key));
export const keep = (key, value) => run('readwrite', (kept) => kept.put(value, key));
/** Somebody changed their name, and their keepsakes are kept under it. Whatever the new name already has stays. */
export async function carry(from, to) {
  for (const part of ['designs', 'photos']) {
    const was = await recall(`${from}:${part}`);
    if (was && !await recall(`${to}:${part}`)) await keep(`${to}:${part}`, was);
  }
}
