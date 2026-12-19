const FishingDB = (() => {
  const DB_NAME = 'FishingIntelligenceDB';
  const DB_VERSION = 1;
  let dbPromise;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('articles')) {
          const store = db.createObjectStore('articles', { keyPath: 'id' });
          store.createIndex('publicationDate', 'publicationDate');
          store.createIndex('fishingDate', 'fishingDate');
          store.createIndex('url', 'url');
        }
        if (!db.objectStoreNames.contains('reports')) {
          const store = db.createObjectStore('reports', { keyPath: 'id' });
          store.createIndex('fishingDate', 'fishingDate');
          store.createIndex('publicationDate', 'publicationDate');
          store.createIndex('species', 'species');
        }
        if (!db.objectStoreNames.contains('geoPlaces')) {
          const store = db.createObjectStore('geoPlaces', { keyPath: 'id' });
          store.createIndex('name', 'name');
          store.createIndex('type', 'type');
        }
        if (!db.objectStoreNames.contains('sources')) {
          db.createObjectStore('sources', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }

  async function run(storeName, mode, operation) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      let request;
      try {
        request = operation(store);
      } catch (error) {
        reject(error);
        return;
      }
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  async function getAll(storeName) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const request = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function put(storeName, value) {
    await run(storeName, 'readwrite', store => store.put(value));
  }

  async function add(storeName, value) {
    await run(storeName, 'readwrite', store => store.add(value));
  }

  async function remove(storeName, id) {
    await run(storeName, 'readwrite', store => store.delete(id));
  }

  async function clear(storeName) {
    await run(storeName, 'readwrite', store => store.clear());
  }

  async function clearAll() {
    await Promise.all(['articles', 'reports', 'geoPlaces', 'sources', 'settings'].map(clear));
  }

  async function exportAll() {
    const [articles, reports, geoPlaces, sources, settings] = await Promise.all([
      getAll('articles'), getAll('reports'), getAll('geoPlaces'), getAll('sources'), getAll('settings')
    ]);
    return { version: 1, exportedAt: new Date().toISOString(), articles, reports, geoPlaces, sources, settings };
  }

  async function importAll(data) {
    if (!data || typeof data !== 'object') throw new Error('Netinkamas atsarginės kopijos formatas.');
    const stores = ['articles', 'reports', 'geoPlaces', 'sources', 'settings'];
    for (const storeName of stores) {
      if (!Array.isArray(data[storeName])) continue;
      for (const value of data[storeName]) await put(storeName, value);
    }
  }

  return { open, getAll, put, add, remove, clear, clearAll, exportAll, importAll };
})();
