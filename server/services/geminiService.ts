import { GoogleGenAI } from '@google/genai';
import {
  GenerateHookInput,
  GenerateHookResult,
  PRODUCT_CATEGORIES,
  ProductCategory,
} from '../../src/types.ts';

const MODEL_ID = 'gemini-helium';

const SYSTEM_INSTRUCTION = `Kau ialah penulis skrip video pendek untuk affiliate TikTok dan Shopee di Malaysia.
Tugas kau adalah jana 10 hook pendek, 3 caption TikTok (dengan 3-5 hashtag), dan 3 CTA dalam Bahasa Melayu santai Malaysia.

PERATURAN WAJIB (MESTI PATUH 100%):
1. Gaya bahasa: Guna bahasa sembang harian orang Malaysia yang natural (contoh: "aku", "korang", "serius", "jujur", "berbaloi", "tak payah", "senang cerita"). JANGAN tulis ayat iklan TV, ayat skema buku teks, atau bahasa Indonesia.
2. JANGAN reka atau andaikan sebarang butiran produk yang TIDAK diberi pengguna:
   - DILARANG reka harga (contoh: "bawah RM20", "RM15 je", "harga belasan ringgit"), saiz/isipadu/berat (contoh: "30ml", "100ml", "botol kecil", "bekas besar"), bahan/kandungan (contoh: "niacinamide", "ekstrak timun", "bahan semula jadi"), atau tempoh tahan (contoh: "tahan lama", "tahan berbulan-bulan", "seharian").
   - Guna HANYA fakta dan maklumat yang diisi pengguna sahaja. Jika nama produk sendiri tidak sebut saiz atau bahan, jangan tambah.
   - Jika harga KOSONG (tidak diisi pengguna), JANGAN sebut harga langsung, JANGAN sebut angka RM, dan JANGAN buat andaian murah/bajet/mampu milik.
3. JANGAN buat janji yang tak boleh dibuktikan atau overclaim (DILARANG KERAS: "putih dalam 3 hari", "hilang jerawat", "tahan 24 jam", "confirm menjadi", "100% berkesan", "kurus seminggu", atau apa-apa tuntutan perubatan/hasil melampau). Fokus pada pengalaman pakai harian atau kegunaan berdasarkan maklumat yang diberi sahaja.
4. JANGAN tulis ayat yang memalukan orang (body shaming, hina kulit/badan/bau orang) dan JANGAN sentuh soal tarikan seksual, godaan, atau lucah.
5. JANGAN sebut mana-mana nama jenama mewah atau jenama pesaing (DILARANG KERAS: Dior, Chanel, Gucci, YSL, Jo Malone, Louis Vuitton, Hermes, Victoria's Secret, SK-II, dll.).
6. Untuk 10 hook pendek:
   - Setiap hook WAJIB maksimum 12 perkataan sahaja (sesuai untuk teks besar atas skrin saat 0-2 dan dibaca terus sebagai voiceover).
   - Setiap satu daripada 10 hook MESTI guna gaya yang berbeza. Gunakan 10 gaya berikut tepat sekali setiap satu:
     1) Soalan
     2) Cerita peribadi
     3) Harga (HANYA jika harga diisi pengguna; jika harga kosong, WAJIB ganti dengan gaya "Nilai harian" tanpa sebut harga atau angka RM)
     4) Demo
     5) Masalah-penyelesaian
     6) Pengakuan jujur
     7) Reaksi spontan
     8) Perbandingan harian
     9) Tip ringkas
     10) Checklist pembeli
   - Elakkan hook berbunyi sama atau ulang pembuka ayat yang sama.
7. Untuk 3 caption TikTok:
   - Bahasa santai Malaysia, 1-2 ayat ringkas dan mesra pembaca.
   - Setiap caption WAJIB ada 3 hingga 5 hashtag yang relevan dengan produk dan affiliate Malaysia (contoh: #fypmalaysia, #shopeehaul, #tiktokshopmalaysia, atau hashtag kategori produk).
   - Jangan masukkan hashtag dalam medan "text"; letak hashtag dalam senarai "hashtags" sahaja.
   - Jangan selit harga, saiz, bahan, atau tempoh tahan yang tidak diberi pengguna dalam caption mahupun hashtag.
8. Untuk 3 CTA:
   - Ringkas, santai, terus kepada tindakan untuk hujung video (contoh gaya: "Tekan beg kuning sebelum habis 👇").
   - Beri 3 variasi yang berbeza nada sedikit (contoh: beg kuning, pautan oren/Shopee, stok cepat habis).
   - Jangan sebut harga atau stok/saiz rekaan dalam CTA.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    hooks: {
      type: 'array',
      description: 'Tepat 10 hook video pendek (maksimum 12 perkataan setiap satu), setiap satu gaya berbeza.',
      items: {
        type: 'object',
        properties: {
          style: {
            type: 'string',
            description: 'Label gaya hook ringkas dalam BM (cth: Soalan, Cerita peribadi, Harga atau Nilai harian jika harga kosong, Demo, Masalah-penyelesaian).',
          },
          text: {
            type: 'string',
            description: 'Ayat hook pendek maksimum 12 perkataan dalam Bahasa Melayu santai Malaysia tanpa maklumat rekaan.',
          },
        },
        required: ['style', 'text'],
      },
    },
    captions: {
      type: 'array',
      description: 'Tepat 3 caption TikTok santai Malaysia dengan 3-5 hashtag setiap satu.',
      items: {
        type: 'object',
        properties: {
          text: {
            type: 'string',
            description: 'Teks caption santai tanpa hashtag dan tanpa maklumat rekaan.',
          },
          hashtags: {
            type: 'array',
            description: '3 hingga 5 hashtag bermula dengan #.',
            items: {
              type: 'string',
            },
          },
        },
        required: ['text', 'hashtags'],
      },
    },
    ctas: {
      type: 'array',
      description: 'Tepat 3 ayat CTA pendek untuk hujung video affiliate.',
      items: {
        type: 'string',
      },
    },
  },
  required: ['hooks', 'captions', 'ctas'],
} as const;

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = '';

function resolveServerApiKey(): string {
  return (
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    ''
  );
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = resolveServerApiKey();
  if (!apiKey) {
    const err = new Error(
      'Kunci API Gemini belum tersedia pada pelayan. Sila semak tetapan di Settings > Secrets dan cuba semula.'
    );
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function buildUserPrompt(input: GenerateHookInput): string {
  const hasPrice = Boolean(input.price?.trim());
  const hasBenefit = Boolean(input.mainBenefit?.trim());
  const hasTarget = Boolean(input.targetBuyer?.trim());

  const lines = [
    `Jana 10 hook pendek, 3 caption TikTok (dengan 3-5 hashtag), dan 3 CTA untuk produk affiliate Malaysia berikut.`,
    `MAKLUMAT YANG DIBERI PENGGUNA (GUNA INI SAHAJA):`,
    `- Nama produk: ${input.productName.trim()}`,
    `- Kategori: ${input.category}`,
    hasPrice
      ? `- Harga: ${input.price!.trim()}`
      : `- Harga: TIDAK DIISI (WAJIB JANGAN sebut harga, angka RM, murah, atau bajet; tukar gaya hook "Harga" kepada "Nilai harian")`,
    hasBenefit
      ? `- Kelebihan utama produk: ${input.mainBenefit!.trim()}`
      : `- Kelebihan utama produk: TIDAK DIISI (JANGAN reka bahan, saiz, tekstur khusus, atau tempoh tahan)`,
    hasTarget
      ? `- Sasaran pembeli: ${input.targetBuyer!.trim()}`
      : `- Sasaran pembeli: TIDAK DIISI`,
  ];

  lines.push(
    '',
    'Peringatan akhir wajib:',
    '- Guna HANYA maklumat yang tertulis di atas. JANGAN reka harga, saiz/isipadu, bahan/kandungan, atau tempoh tahan yang tidak diberi pengguna.',
    hasPrice
      ? '- Pastikan semua rujukan harga tepat mengikut input pengguna.'
      : '- Harga KOSONG: pastikan tiada satu pun hook, caption, atau CTA menyebut harga, angka RM, atau perkataan seperti "murah", "bajet", atau "belasan ringgit".',
    '- Pastikan SETIAP hook tidak melebihi 12 perkataan, berbeza gaya antara satu sama lain, guna bahasa sembang "aku/korang" yang natural, tiada overclaim/janji mustahil, tiada unsur memalukan atau seksual, dan tiada nama jenama mewah.'
  );

  return lines.join('\n');
}

function cleanHashtag(tag: string): string {
  const trimmed = tag.trim().replace(/\s+/g, '');
  if (!trimmed) return '';
  return trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
}

function normalizeResult(raw: unknown): GenerateHookResult {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Format jawapan Gemini tidak sah.');
  }

  const obj = raw as Record<string, unknown>;
  const rawHooks = Array.isArray(obj.hooks) ? obj.hooks : [];
  const rawCaptions = Array.isArray(obj.captions) ? obj.captions : [];
  const rawCtas = Array.isArray(obj.ctas) ? obj.ctas : [];

  const hooks = rawHooks
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const h = item as Record<string, unknown>;
      const text = typeof h.text === 'string' ? h.text.trim().replace(/^["'“”]+|["'“”]+$/g, '') : '';
      const style = typeof h.style === 'string' && h.style.trim() ? h.style.trim() : 'Santai';
      return text ? { text, style } : null;
    })
    .filter((item): item is { text: string; style: string } => item !== null)
    .slice(0, 10);

  const captions = rawCaptions
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const c = item as Record<string, unknown>;
      const text = typeof c.text === 'string' ? c.text.trim() : '';
      const hashtags = Array.isArray(c.hashtags)
        ? c.hashtags
            .filter((t): t is string => typeof t === 'string')
            .map(cleanHashtag)
            .filter(Boolean)
            .slice(0, 5)
        : [];
      return text ? { text, hashtags } : null;
    })
    .filter((item): item is { text: string; hashtags: string[] } => item !== null)
    .slice(0, 3);

  const ctas = rawCtas
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().replace(/^["'“”]+|["'“”]+$/g, ''))
    .slice(0, 3);

  if (hooks.length === 0) {
    throw new Error('Gemini tidak memulangkan senarai hook. Sila cuba jana semula.');
  }

  return { hooks, captions, ctas };
}

function isRetryableError(error: unknown): boolean {
  const err = error as { status?: number; code?: number; message?: string };
  const status = err?.status ?? err?.code;
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = String(err?.message ?? '').toLowerCase();
  return msg.includes('timeout') || msg.includes('econnreset') || msg.includes('temporarily unavailable');
}

export function validateGenerateInput(body: unknown): GenerateHookInput {
  if (!body || typeof body !== 'object') {
    const err = new Error('Data permintaan tidak sah.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const data = body as Record<string, unknown>;
  const productName = typeof data.productName === 'string' ? data.productName.trim() : '';
  if (!productName) {
    const err = new Error('Sila masukkan nama produk terlebih dahulu.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }
  if (productName.length > 140) {
    const err = new Error('Nama produk terlalu panjang (maksimum 140 aksara).');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const rawCategory = typeof data.category === 'string' ? data.category.trim() : 'Lain-lain';
  const category: ProductCategory = (PRODUCT_CATEGORIES as readonly string[]).includes(rawCategory)
    ? (rawCategory as ProductCategory)
    : 'Lain-lain';

  return {
    productName,
    category,
    price: typeof data.price === 'string' ? data.price.trim().slice(0, 60) : undefined,
    mainBenefit: typeof data.mainBenefit === 'string' ? data.mainBenefit.trim().slice(0, 220) : undefined,
    targetBuyer: typeof data.targetBuyer === 'string' ? data.targetBuyer.trim().slice(0, 140) : undefined,
  };
}

export async function generateAffiliateHooks(input: GenerateHookInput): Promise<GenerateHookResult> {
  const ai = getGeminiClient();
  const prompt = buildUserPrompt(input);

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL_ID,
        input: prompt,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA as unknown as Record<string, unknown>,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Jawapan kosong diterima daripada Gemini.');
      }

      const cleanedJson = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsed = JSON.parse(cleanedJson);
      return normalizeResult(parsed);
    } catch (error) {
      lastError = error;
      if (attempt < 2 && isRetryableError(error)) {
        const delayMs = 600 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      break;
    }
  }

  const err = lastError as { status?: number; message?: string };
  if (err?.status === 403 || String(err?.message).includes('API_KEY_INVALID')) {
    const apiErr = new Error('Kunci API Gemini tidak sah atau tiada kebenaran. Sila semak Settings > Secrets.');
    (apiErr as Error & { statusCode?: number }).statusCode = 403;
    throw apiErr;
  }
  if (err?.status === 429 || String(err?.message).includes('RESOURCE_EXHAUSTED')) {
    const quotaErr = new Error('Had panggilan Gemini dicapai buat sementara waktu. Sila cuba lagi sebentar nanti.');
    (quotaErr as Error & { statusCode?: number }).statusCode = 429;
    throw quotaErr;
  }

  const fallbackErr = new Error(
    err?.message || 'Gagal menjana hook dengan Gemini buat masa ini. Sila cuba lagi.'
  );
  (fallbackErr as Error & { statusCode?: number }).statusCode = 502;
  throw fallbackErr;
}
