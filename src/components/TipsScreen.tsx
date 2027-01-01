import React from 'react';

interface TipItem {
  number: string;
  timing: string;
  title: string;
  detail: string;
}

const AFFILIATE_TIPS: TipItem[] = [
  {
    number: '01',
    timing: 'Saat 0–2',
    title: 'Teks besar atas skrin saat 0–2',
    detail:
      'Letak ayat hook dengan saiz font besar, kontras jelas, dan berada di zon selamat tengah-atas skrin dalam 2 saat pertama supaya penonton berhenti scroll.',
  },
  {
    number: '02',
    timing: 'Audio',
    title: 'Voiceover sebut ayat sama',
    detail:
      'Sebut bulat-bulat ayat hook yang terpapar atas skrin dengan nada sembang biasa. Bila mata baca dan telinga dengar ayat yang sama, penonton lebih mudah terus tonton.',
  },
  {
    number: '03',
    timing: 'Sepanjang video',
    title: 'Sari kata sepanjang video',
    detail:
      'Aktifkan sari kata atau auto-caption dari awal sampai habis video. Ramai pengguna TikTok dan Shopee tonton video dalam keadaan senyap di tempat kerja atau sebelum tidur.',
  },
  {
    number: '04',
    timing: 'Penutup',
    title: 'CTA di scene akhir sekali sahaja',
    detail:
      'Elakkan terus suruh beli pada awal video. Tunjuk demo, tekstur atau pengalaman pakai dulu, kemudian baru masukkan CTA beg kuning di penghujung video.',
  },
  {
    number: '05',
    timing: 'Pematuhan',
    title: 'Hidupkan label AI-generated di TikTok',
    detail:
      'Jika video menggunakan suara AI, visual janaan AI atau suntingan berasaskan AI, pastikan tetapan label AI-generated dihidupkan sebelum muat naik agar akaun kekal patuh polisi.',
  },
  {
    number: '06',
    timing: 'Ujian A/B',
    title: 'Tukar-tukar hook antara video',
    detail:
      'Untuk produk yang sama, gunakan klip demo yang sama tetapi tukar hook saat 0–2 (contoh: satu gaya soalan, satu gaya harga, satu cerita peribadi) untuk kenal pasti hook paling perform.',
  },
];

export const TipsScreen: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#111318] text-balance">
          Panduan Guna Hook
        </h1>
        <p className="text-sm text-[#5C6474] mt-1.5 leading-relaxed">
          Enam langkah ringkas sebelum rakam dan muat naik video affiliate TikTok atau Shopee supaya hook lebih berkesan dan selamat.
        </p>
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {AFFILIATE_TIPS.map((tip) => (
          <li
            key={tip.number}
            className="bg-white rounded-2xl border border-[#E6E8EE] p-5 sm:p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                <span className="font-mono tabular-nums font-medium text-[#E11D48]">
                  {tip.number}
                </span>
                <span aria-hidden="true">·</span>
                <span>{tip.timing}</span>
              </div>
              <h2 className="font-display text-base sm:text-[17px] font-bold text-[#111318] mt-2 leading-snug">
                {tip.title}
              </h2>
              <p className="text-sm text-[#5C6474] mt-2 leading-relaxed">
                {tip.detail}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};
