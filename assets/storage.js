export const STATIC = document.documentElement.dataset.staticMode === "true";
const scope = location.pathname.replace(/(?:index\.html)?$/, "");
const key = `copilot-connectors-v2:${scope}`;
let dbPromise;

export function readProgress() {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const value = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid saved progress");
  for (const field of ["prefs", "quiz", "check", "done"]) {
    if (!value[field] || typeof value[field] !== "object" || Array.isArray(value[field])) throw new Error(`Invalid saved ${field}`);
  }
  return value;
}

export function writeProgress(value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function database() {
  dbPromise ||= new Promise((resolve, reject) => {
    const request = indexedDB.open(`${key}:screenshots`, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("shots", { keyPath: "id" });
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Screenshot storage is blocked by another tab"));
  });
  return dbPromise;
}

async function transaction(mode, operation) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("shots", mode);
    const request = operation(tx.objectStore("shots"));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error || request.error);
    tx.onabort = () => reject(tx.error || new Error("Screenshot storage transaction aborted"));
  });
}

export async function readShots() {
  const rows = await transaction("readonly", (store) => store.getAll());
  return Object.fromEntries(rows.map(({ id, blob, v }) => [id, { url: URL.createObjectURL(blob), v }]));
}

export async function storeShot(id, file) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const png = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (!png && !jpeg && !webp) throw new Error("The file is not a PNG, JPEG or WebP image");
  const bitmap = await createImageBitmap(file);
  bitmap.close();
  const v = Date.now();
  await transaction("readwrite", (store) => store.put({ id, blob: file, v }));
  return { url: URL.createObjectURL(file), v };
}

export async function removeShot(id) {
  await transaction("readwrite", (store) => store.delete(id));
}
