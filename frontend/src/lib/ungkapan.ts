// Kartu ungkapan harian: pasangan Indonesia dan Inggris, cara baca, dan kapan dipakai.
export interface Ungkapan {
  id: string;
  en: string;
  bacaId: string; // cara baca kalimat Indonesia bagi penutur Inggris
  bacaEn: string; // cara baca kalimat Inggris bagi penutur Indonesia
  konteksId: string;
  konteksEn: string;
}

export const UNGKAPAN: Ungkapan[] = [
  { id: "Selamat pagi!", en: "Good morning!", bacaId: "seh-LAH-maht PAH-gee", bacaEn: "gud MOR-ning", konteksId: "Menyapa teman atau guru di awal hari.", konteksEn: "Greeting a friend or teacher at the start of the day." },
  { id: "Terima kasih banyak.", en: "Thank you very much.", bacaId: "tuh-REE-mah KAH-see BAH-nyak", bacaEn: "thenk yu VE-ri mach", konteksId: "Setelah seseorang membantumu.", konteksEn: "After someone helps you." },
  { id: "Maaf, boleh diulang?", en: "Sorry, could you repeat that?", bacaId: "MAH-af, BOH-leh dee-OO-lang", bacaEn: "SO-ri, kud yu ri-PIT dhet", konteksId: "Ketika kamu belum menangkap kalimat lawan bicara.", konteksEn: "When you didn't catch what the other person said." },
  { id: "Namaku Dewi.", en: "My name is Dewi.", bacaId: "NAH-mah-koo DEH-wee", bacaEn: "mai neim iz DE-wi", konteksId: "Memperkenalkan diri. Ganti nama sesuai namamu.", konteksEn: "Introducing yourself. Swap in your own name." },
  { id: "Senang bertemu denganmu.", en: "Nice to meet you.", bacaId: "suh-NAHNG ber-TUH-moo DUH-ngan-moo", bacaEn: "nais tu mit yu", konteksId: "Pertemuan pertama dengan teman baru.", konteksEn: "First meeting with a new friend." },
  { id: "Aku masih belajar.", en: "I'm still learning.", bacaId: "AH-koo MAH-seeh buh-LAH-jar", bacaEn: "aim stil LER-ning", konteksId: "Memberi tahu lawan bicara bahwa bahasamu belum lancar.", konteksEn: "Letting someone know your language is still developing." },
  { id: "Bisa bicara lebih pelan?", en: "Could you speak more slowly?", bacaId: "BEE-sah bee-CHAH-rah LUH-beeh PUH-lan", bacaEn: "kud yu spik mor SLOH-li", konteksId: "Saat lawan bicara terlalu cepat.", konteksEn: "When the other person is going too fast." },
  { id: "Apa artinya?", en: "What does that mean?", bacaId: "AH-pah ar-TEE-nyah", bacaEn: "wot daz dhet min", konteksId: "Saat menemukan kata yang belum kamu kenal.", konteksEn: "When you meet a word you don't know." },
  { id: "Bagaimana cara mengucapkannya?", en: "How do you pronounce it?", bacaId: "bah-gai-MAH-nah CHAH-rah muh-ngoo-chahp-KAHN-nyah", bacaEn: "hau du yu pruh-NAUNS it", konteksId: "Untuk belajar cara membaca sebuah kata.", konteksEn: "To learn how to say a word." },
  { id: "Ayo kerjakan bersama.", en: "Let's work on it together.", bacaId: "AH-yoh kehr-JAHK-an buhr-SAH-mah", bacaEn: "lets werk on it tu-GE-dher", konteksId: "Mengajak teman satu tim memulai misi.", konteksEn: "Inviting a teammate to start a mission." },
  { id: "Ide bagus!", en: "Great idea!", bacaId: "EE-deh BAH-goos", bacaEn: "greit ai-DI-uh", konteksId: "Menanggapi usul yang kamu suka.", konteksEn: "Reacting to a suggestion you like." },
  { id: "Aku setuju.", en: "I agree.", bacaId: "AH-koo suh-TOO-joo", bacaEn: "ai uh-GRI", konteksId: "Saat rapat atau diskusi tim.", konteksEn: "In a meeting or team discussion." },
  { id: "Aku punya usul.", en: "I have a suggestion.", bacaId: "AH-koo POO-nyah OO-sool", bacaEn: "ai hev uh suh-JES-chun", konteksId: "Sebelum menyampaikan gagasan di rapat.", konteksEn: "Before sharing an idea in a meeting." },
  { id: "Tolong bantu aku.", en: "Could you help me, please?", bacaId: "TOH-long BAHN-too AH-koo", bacaEn: "kud yu help mi pliz", konteksId: "Meminta bantuan dengan sopan.", konteksEn: "Asking for help politely." },
  { id: "Sekarang giliranmu bicara.", en: "It's your turn to speak.", bacaId: "suh-KAH-rang gee-LEE-ran-moo bee-CHAH-rah", bacaEn: "its yor tern tu spik", konteksId: "Memberi ruang bagi teman yang masih ragu.", konteksEn: "Making room for a friend who is hesitating." },
  { id: "Kamu berasal dari mana?", en: "Where are you from?", bacaId: "KAH-moo buh-RAH-sal DAH-ree MAH-nah", bacaEn: "wer ar yu from", konteksId: "Mengenal asal teman baru.", konteksEn: "Getting to know where a new friend comes from." },
  { id: "Sampai jumpa besok.", en: "See you tomorrow.", bacaId: "SAHM-pai JOOM-pah BEH-sohk", bacaEn: "si yu tuh-MO-roh", konteksId: "Berpisah setelah kegiatan.", konteksEn: "Saying goodbye after an activity." },
  { id: "Selamat! Kamu berhasil.", en: "Congratulations! You did it.", bacaId: "seh-LAH-maht KAH-moo buhr-HAH-seel", bacaEn: "kun-grat-yu-LEI-shunz yu did it", konteksId: "Merayakan teman yang menyelesaikan misi.", konteksEn: "Celebrating a friend who finished a mission." },
  { id: "Tidak apa-apa, coba lagi.", en: "That's okay, try again.", bacaId: "TEE-dahk AH-pah AH-pah CHOH-bah LAH-gee", bacaEn: "dhets oh-KEI trai uh-GEN", konteksId: "Menyemangati teman yang salah mengucapkan.", konteksEn: "Encouraging a friend who made a mistake." },
  { id: "Boleh aku bergabung?", en: "May I join you?", bacaId: "BOH-leh AH-koo buhr-GAH-boong", bacaEn: "mei ai join yu", konteksId: "Menghampiri kelompok yang sedang berdiskusi.", konteksEn: "Approaching a group that is mid-discussion." },
  { id: "Kita mulai dari mana?", en: "Where should we start?", bacaId: "KEE-tah MOO-lai DAH-ree MAH-nah", bacaEn: "wer shud wi start", konteksId: "Di awal pengerjaan misi tim.", konteksEn: "At the start of a team mission." },
  { id: "Terima kasih sudah menunggu.", en: "Thanks for waiting.", bacaId: "tuh-REE-mah KAH-see SOO-dah muh-NOONG-goo", bacaEn: "thenks for WEI-ting", konteksId: "Saat kamu terlambat membalas atau datang.", konteksEn: "When you've been slow to reply or arrive." },
  { id: "Aku belum paham.", en: "I haven't understood yet.", bacaId: "AH-koo BUH-loom PAH-ham", bacaEn: "ai HE-vunt un-der-STUD yet", konteksId: "Jujur saat penjelasan belum jelas bagimu.", konteksEn: "Being honest when an explanation isn't clear yet." },
  { id: "Bisa kirim tautannya?", en: "Could you send the link?", bacaId: "BEE-sah KEE-rim TAU-tahn-nyah", bacaEn: "kud yu send dhuh link", konteksId: "Meminta tautan materi atau dokumen.", konteksEn: "Asking for the link to a document or material." },
];

// Kartu hari ini bergilir menurut tanggal kalender WIB, jadi semua pelajar melihat kartu yang sama pada hari yang sama.
export function indeksHariIni(sekarang = Date.now()): number {
  const hariWib = Math.floor((sekarang + 7 * 3_600_000) / 86_400_000);
  return hariWib % UNGKAPAN.length;
}
