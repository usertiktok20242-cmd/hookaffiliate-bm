import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  PRODUCT_CATEGORIES,
  ProductCategory,
  SavedHookItem,
  SavedItemType,
} from '../../src/types.ts';

interface FirestoreStoreData {
  users: Record<string, { savedHooks: SavedHookItem[] }>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'firestore_saved_hooks.json');

function ensureStoreFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const initial: FirestoreStoreData = { users: {} };
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  }
}

function readStore(): FirestoreStoreData {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as FirestoreStoreData;
    if (parsed && typeof parsed === 'object' && parsed.users && typeof parsed.users === 'object') {
      return parsed;
    }
  } catch {
    // Re-initialize corrupted file cleanly
  }
  return { users: {} };
}

function writeStore(data: FirestoreStoreData): void {
  ensureStoreFile();
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function sanitizeUid(uid: string): string {
  const clean = uid.trim();
  if (!clean || clean.length > 128 || !/^[a-zA-Z0-9._:@-]+$/.test(clean)) {
    const err = new Error('ID pengguna tidak sah.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }
  return clean;
}

export function listUserSavedHooks(uid: string, category?: string): SavedHookItem[] {
  const safeUid = sanitizeUid(uid);
  const store = readStore();
  const items = store.users[safeUid]?.savedHooks ?? [];

  if (category && category !== 'Semua' && (PRODUCT_CATEGORIES as readonly string[]).includes(category)) {
    return items.filter((item) => item.category === category);
  }
  return items;
}

export interface CreateSavedHookPayload {
  type: SavedItemType;
  content: string;
  hashtags?: string[];
  style?: string;
  productName: string;
  category: ProductCategory;
}

export function createUserSavedHook(uid: string, body: unknown): SavedHookItem {
  const safeUid = sanitizeUid(uid);
  if (!body || typeof body !== 'object') {
    const err = new Error('Data simpanan tidak sah.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const data = body as Record<string, unknown>;
  const type = data.type;
  if (type !== 'hook' && type !== 'caption' && type !== 'cta') {
    const err = new Error('Jenis item mesti hook, caption atau cta.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const content = typeof data.content === 'string' ? data.content.trim() : '';
  if (!content || content.length > 1200) {
    const err = new Error('Kandungan tidak sah.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const productName = typeof data.productName === 'string' && data.productName.trim()
    ? data.productName.trim().slice(0, 140)
    : 'Produk Affiliate';

  const rawCategory = typeof data.category === 'string' ? data.category.trim() : 'Lain-lain';
  const category: ProductCategory = (PRODUCT_CATEGORIES as readonly string[]).includes(rawCategory)
    ? (rawCategory as ProductCategory)
    : 'Lain-lain';

  const hashtags = Array.isArray(data.hashtags)
    ? data.hashtags
        .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
        .map((h) => h.trim())
        .slice(0, 8)
    : undefined;

  const style = typeof data.style === 'string' && data.style.trim() ? data.style.trim().slice(0, 50) : undefined;

  const store = readStore();
  if (!store.users[safeUid]) {
    store.users[safeUid] = { savedHooks: [] };
  }

  // Prevent exact duplicate save for same user/type/content
  const existing = store.users[safeUid].savedHooks.find(
    (item) => item.type === type && item.content === content && item.category === category
  );
  if (existing) {
    return existing;
  }

  const newItem: SavedHookItem = {
    id: crypto.randomUUID(),
    userId: safeUid,
    type,
    content,
    hashtags: hashtags && hashtags.length > 0 ? hashtags : undefined,
    style,
    productName,
    category,
    createdAt: new Date().toISOString(),
  };

  store.users[safeUid].savedHooks.unshift(newItem);
  writeStore(store);
  return newItem;
}

export function deleteUserSavedHook(uid: string, itemId: string): boolean {
  const safeUid = sanitizeUid(uid);
  const store = readStore();
  const userBucket = store.users[safeUid];
  if (!userBucket) {
    return false;
  }

  const beforeLen = userBucket.savedHooks.length;
  userBucket.savedHooks = userBucket.savedHooks.filter((item) => item.id !== itemId);
  if (userBucket.savedHooks.length !== beforeLen) {
    writeStore(store);
    return true;
  }
  return false;
}
