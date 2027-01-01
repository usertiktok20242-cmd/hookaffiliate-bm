export const PRODUCT_CATEGORIES = [
  'Minyak wangi',
  'Pencuci muka',
  'Shampoo',
  'Makanan/Tepung',
  'Baju kurung/Baju raya',
  'Lain-lain',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export type ActiveTab = 'jana' | 'disimpan' | 'tips';

export type SavedItemType = 'hook' | 'caption' | 'cta';

export interface GenerateHookInput {
  productName: string;
  category: ProductCategory;
  price?: string;
  mainBenefit?: string;
  targetBuyer?: string;
}

export interface GeneratedHook {
  text: string;
  style: string;
}

export interface GeneratedCaption {
  text: string;
  hashtags: string[];
}

export interface GenerateHookResult {
  hooks: GeneratedHook[];
  captions: GeneratedCaption[];
  ctas: string[];
}

export interface SavedHookItem {
  id: string;
  userId: string;
  type: SavedItemType;
  content: string;
  hashtags?: string[];
  style?: string;
  productName: string;
  category: ProductCategory;
  createdAt: string;
}

export interface AuthUser {
  uid: string;
  displayName: string;
  email: string;
  photoInitials: string;
  provider: 'google';
}
