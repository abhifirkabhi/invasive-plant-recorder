// Offline storage in IndexedDB: observations + photo blobs.
window.Store = (() => {
  let dbp;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open('invasive-field', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore('obs', { keyPath: 'observationID' });
        const p = d.createObjectStore('photos', { keyPath: 'id' });
        p.createIndex('obs', 'observationID');
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  const tx = async (stores, mode, fn) => {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(stores, mode);
      let out;
      Promise.resolve(fn(t)).then(v => (out = v));
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  };
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  return {
    async saveObs(o) { return tx(['obs'], 'readwrite', t => { t.objectStore('obs').put(o); }); },
    async getObs(id) { return tx(['obs'], 'readonly', t => req(t.objectStore('obs').get(id))); },
    async allObs() {
      const list = await tx(['obs'], 'readonly', t => req(t.objectStore('obs').getAll()));
      return list.sort((a, b) => (b.eventDate || '').localeCompare(a.eventDate || ''));
    },
    async savePhoto(p) { return tx(['photos'], 'readwrite', t => { t.objectStore('photos').put(p); }); },
    async deletePhoto(id) { return tx(['photos'], 'readwrite', t => { t.objectStore('photos').delete(id); }); },
    async photosFor(obsId) { return tx(['photos'], 'readonly', t => req(t.objectStore('photos').index('obs').getAll(obsId))); },
    async deleteObs(id) {
      const ph = await this.photosFor(id);
      return tx(['obs', 'photos'], 'readwrite', t => {
        t.objectStore('obs').delete(id);
        ph.forEach(p => t.objectStore('photos').delete(p.id));
      });
    },
    async usage() {
      try { const e = await navigator.storage.estimate(); return e; } catch { return null; }
    },
    async persist() {
      try { return navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false; } catch { return false; }
    }
  };
})();
