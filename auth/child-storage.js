// Per-child device storage for games that save locally.
// Each child profile on a shared device gets its own copy of a game's keys.
// Progress saved before this split (device-wide keys) is never deleted: it is
// handed to the first child who opens the game, and guests keep reading it.
const ID = /^[A-Za-z0-9_-]{1,128}$/;

export function childIdentity(storage = globalThis.localStorage) {
  try {
    const owner = storage.getItem('mh-selected-owner'), profile = storage.getItem('mh-selected-profile');
    return owner && profile && ID.test(owner) && ID.test(profile) ? owner + '/' + profile : '';
  } catch { return ''; }
}

export function childStorage(group, prefixes, storage = globalThis.localStorage) {
  const identity = childIdentity(storage);
  const owned = key => prefixes.some(p => key === p || key.startsWith(p));
  if (!identity) return { getItem: k => storage.getItem(k), setItem: (k, v) => storage.setItem(k, v), removeItem: k => storage.removeItem(k), identity: '' };
  const claimKey = 'mh-legacy-claim:' + group;
  let inherits = false;
  try {
    const claim = storage.getItem(claimKey);
    if (claim === identity) inherits = true;
    else if (!claim) {
      let legacy = false;
      for (let i = 0; i < storage.length && !legacy; i++) { const k = storage.key(i); legacy = !!k && !k.includes('@') && owned(k); }
      if (legacy) { storage.setItem(claimKey, identity); inherits = true; }
    }
  } catch {}
  const scoped = key => owned(key) ? key + '@' + identity : key;
  return {
    identity,
    getItem(key) {
      const value = storage.getItem(scoped(key));
      if (value !== null || !inherits || !owned(key)) return value;
      return storage.getItem(key);
    },
    setItem(key, value) { storage.setItem(scoped(key), String(value)); },
    removeItem(key) { storage.removeItem(scoped(key)); }
  };
}
