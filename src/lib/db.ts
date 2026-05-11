import type { MindMapData, NodeEmbedding } from '../types/index.js';

const DB_NAME = 'llm-mindmap-db';
const DB_VERSION = 1;
const STORE_MINDMAP = 'mindmap';
const STORE_EMBEDDINGS = 'embeddings';
const MINDMAP_KEY = 'current';

function openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = (event.target as IDBOpenDBRequest).result;

            if (!db.objectStoreNames.contains(STORE_MINDMAP)) {
                db.createObjectStore(STORE_MINDMAP);
            }
            if (!db.objectStoreNames.contains(STORE_EMBEDDINGS)) {
                db.createObjectStore(STORE_EMBEDDINGS);
            }
        };

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

// ---- Mindmap ----

export async function saveMindmap(data: MindMapData): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        try {
            const tx = db.transaction(STORE_MINDMAP, 'readwrite');
            const store = tx.objectStore(STORE_MINDMAP);
            store.put(data, MINDMAP_KEY);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        } catch (e) {
            reject(e);
        }
    });
}

export async function loadMindmap(): Promise<MindMapData | null> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        try {
            const tx = db.transaction(STORE_MINDMAP, 'readonly');
            const store = tx.objectStore(STORE_MINDMAP);
            const request = store.get(MINDMAP_KEY);
            request.onsuccess = () => resolve(request.result ?? null);
            request.onerror = () => reject(request.error);
        } catch (e) {
            reject(e);
        }
    });
}

export async function clearMindmap(): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        try {
            const tx = db.transaction(STORE_MINDMAP, 'readwrite');
            const store = tx.objectStore(STORE_MINDMAP);
            store.delete(MINDMAP_KEY);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        } catch (e) {
            reject(e);
        }
    });
}

// ---- Embeddings ----

export async function saveEmbedding(nodeId: string, vector: number[]): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        try {
            const tx = db.transaction(STORE_EMBEDDINGS, 'readwrite');
            const store = tx.objectStore(STORE_EMBEDDINGS);
            const record: NodeEmbedding = { nodeId, vector };
            store.put(record, nodeId);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        } catch (e) {
            reject(e);
        }
    });
}

export async function saveEmbeddingsBatch(entries: { nodeId: string; vector: number[] }[]): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        try {
            const tx = db.transaction(STORE_EMBEDDINGS, 'readwrite');
            const store = tx.objectStore(STORE_EMBEDDINGS);
            for (const entry of entries) {
                const record: NodeEmbedding = { nodeId: entry.nodeId, vector: entry.vector };
                store.put(record, entry.nodeId);
            }
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        } catch (e) {
            reject(e);
        }
    });
}

export async function loadEmbedding(nodeId: string): Promise<number[] | null> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        try {
            const tx = db.transaction(STORE_EMBEDDINGS, 'readonly');
            const store = tx.objectStore(STORE_EMBEDDINGS);
            const request = store.get(nodeId);
            request.onsuccess = () => {
                const record = request.result as NodeEmbedding | undefined;
                resolve(record?.vector ?? null);
            };
            request.onerror = () => reject(request.error);
        } catch (e) {
            reject(e);
        }
    });
}

export async function loadAllEmbeddings(): Promise<Map<string, number[]>> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        try {
            const tx = db.transaction(STORE_EMBEDDINGS, 'readonly');
            const store = tx.objectStore(STORE_EMBEDDINGS);
            const request = store.getAll();
            request.onsuccess = () => {
                const records = request.result as NodeEmbedding[];
                const map = new Map<string, number[]>();
                for (const record of records) {
                    map.set(record.nodeId, record.vector);
                }
                resolve(map);
            };
            request.onerror = () => reject(request.error);
        } catch (e) {
            reject(e);
        }
    });
}

export async function deleteEmbedding(nodeId: string): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        try {
            const tx = db.transaction(STORE_EMBEDDINGS, 'readwrite');
            const store = tx.objectStore(STORE_EMBEDDINGS);
            store.delete(nodeId);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        } catch (e) {
            reject(e);
        }
    });
}

export async function clearEmbeddings(): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        try {
            const tx = db.transaction(STORE_EMBEDDINGS, 'readwrite');
            const store = tx.objectStore(STORE_EMBEDDINGS);
            store.clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        } catch (e) {
            reject(e);
        }
    });
}

// ---- Global ----

export async function clearAll(): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        try {
            const tx1 = db.transaction(STORE_MINDMAP, 'readwrite');
            tx1.objectStore(STORE_MINDMAP).delete(MINDMAP_KEY);

            const tx2 = db.transaction(STORE_EMBEDDINGS, 'readwrite');
            tx2.objectStore(STORE_EMBEDDINGS).clear();

            let completed = 0;
            const check = () => {
                completed++;
                if (completed === 2) resolve();
            };
            tx1.oncomplete = check;
            tx1.onerror = () => reject(tx1.error);
            tx2.oncomplete = check;
            tx2.onerror = () => reject(tx2.error);
        } catch (e) {
            reject(e);
        }
    });
}
