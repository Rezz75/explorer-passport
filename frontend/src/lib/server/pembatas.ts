import "server-only";

// Pembatas laju sederhana per alamat IP (di memori). Ini lapisan kasar di depan saja;
// penguncian login 4x gagal / 10 menit yang sebenarnya ada di Apps Script dan tersimpan di Spreadsheet,
// jadi tetap berlaku walau server Next.js (serverless) memulai ulang.
const ember = new Map<string, { n: number; reset: number }>();

export function terlaluBanyak(kunci: string, maks: number, jendelaMs: number): boolean {
  const kini = Date.now();
  if (ember.size > 5000) for (const [k, v] of ember) if (v.reset < kini) ember.delete(k);
  const e = ember.get(kunci);
  if (!e || e.reset < kini) {
    ember.set(kunci, { n: 1, reset: kini + jendelaMs });
    return false;
  }
  e.n += 1;
  return e.n > maks;
}
