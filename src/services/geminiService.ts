import { GenerateHookInput, GenerateHookResult } from '../types';

export async function generateHooksWithGemini(
  input: GenerateHookInput
): Promise<GenerateHookResult> {
  const response = await fetch('/api/gemini/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  const payload = (await response.json().catch(() => null)) as
    | (GenerateHookResult & { error?: string })
    | null;

  if (!response.ok) {
    throw new Error(
      payload?.error || 'Gagal berhubung dengan Gemini. Sila cuba lagi sebentar.'
    );
  }

  if (!payload || !Array.isArray(payload.hooks)) {
    throw new Error('Hasil tidak sah diterima daripada pelayan.');
  }

  return {
    hooks: payload.hooks,
    captions: Array.isArray(payload.captions) ? payload.captions : [],
    ctas: Array.isArray(payload.ctas) ? payload.ctas : [],
  };
}
