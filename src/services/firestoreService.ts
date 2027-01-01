import { ProductCategory, SavedHookItem, SavedItemType } from '../types';

export interface SaveHookPayload {
  type: SavedItemType;
  content: string;
  hashtags?: string[];
  style?: string;
  productName: string;
  category: ProductCategory;
}

const LOCAL_CACHE_PREFIX = 'hook_affiliate_bm_firestore_cache_';

function readLocalCache(userId: string): SavedHookItem[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_CACHE_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedHookItem[]) : [];
  } catch {
    return [];
  }
}

function writeLocalCache(userId: string, items: SavedHookItem[]): void {
  try {
    localStorage.setItem(`${LOCAL_CACHE_PREFIX}${userId}`, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Fetches saved hooks/captions/CTAs from users/{userId}/savedHooks collection.
 */
export async function fetchSavedHooks(
  userId: string,
  category?: ProductCategory | 'Semua'
): Promise<SavedHookItem[]> {
  const query =
    category && category !== 'Semua'
      ? `?category=${encodeURIComponent(category)}`
      : '';

  try {
    const response = await fetch(
      `/api/firestore/users/${encodeURIComponent(userId)}/saved${query}`
    );
    if (!response.ok) {
      throw new Error('Gagal memuatkan data simpanan.');
    }
    const data = (await response.json()) as { items?: SavedHookItem[] };
    const items = Array.isArray(data.items) ? data.items : [];
    if (!category || category === 'Semua') {
      writeLocalCache(userId, items);
    }
    return items;
  } catch {
    const cached = readLocalCache(userId);
    if (category && category !== 'Semua') {
      return cached.filter((item) => item.category === category);
    }
    return cached;
  }
}

/**
 * Saves a hook, caption, or CTA document under users/{userId}/savedHooks.
 */
export async function saveHookToFirestore(
  userId: string,
  payload: SaveHookPayload
): Promise<SavedHookItem> {
  const response = await fetch(
    `/api/firestore/users/${encodeURIComponent(userId)}/saved`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );

  const data = (await response.json().catch(() => null)) as
    | { item?: SavedHookItem; error?: string }
    | null;

  if (!response.ok || !data?.item) {
    throw new Error(data?.error || 'Gagal menyimpan item ke pangkalan data.');
  }

  const cached = readLocalCache(userId);
  const next = [data.item, ...cached.filter((i) => i.id !== data.item!.id)];
  writeLocalCache(userId, next);
  return data.item;
}

/**
 * Deletes a saved document from users/{userId}/savedHooks/{itemId}.
 */
export async function deleteHookFromFirestore(
  userId: string,
  itemId: string
): Promise<void> {
  const response = await fetch(
    `/api/firestore/users/${encodeURIComponent(userId)}/saved/${encodeURIComponent(itemId)}`,
    {
      method: 'DELETE',
    }
  );

  if (!response.ok && response.status !== 404) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error || 'Gagal memadam item.');
  }

  const cached = readLocalCache(userId);
  writeLocalCache(
    userId,
    cached.filter((item) => item.id !== itemId)
  );
}
