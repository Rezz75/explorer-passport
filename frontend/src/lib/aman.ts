// Hanya alamat di situs ini yang boleh dipakai untuk kembali setelah masuk (mencegah pengalihan ke situs lain).
export function tujuanAman(lanjut: string | null, bawaan: string): string {
  return lanjut && /^\/(?!\/)[A-Za-z0-9\-._~/?=&%]*$/.test(lanjut) ? lanjut : bawaan;
}
