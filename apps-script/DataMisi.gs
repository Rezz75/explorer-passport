// ===== Misi contoh (12 misi, 4 per kategori), dua bahasa =====
// Format: [kategori, kesulitan, menit, judulId, judulEn, ringkasId, ringkasEn, tujuanId, tujuanEn, [[langkahId, langkahEn], ...]]
// Poin ditentukan kesulitan: MUDAH 10, SEDANG 20, SULIT 35.

var POIN_KESULITAN = { MUDAH: 10, SEDANG: 20, SULIT: 35 };

function dataMisi() {
  return [
    ["Technology", "MUDAH", 20,
      "Jelajahi situs sekolahmu hanya dengan keyboard", "Explore your school's website using only a keyboard",
      "Coba pakai Tab, Enter, dan Esc saja, lalu catat apa yang menghalangimu.", "Use Tab, Enter and Esc only, then note what gets in your way.",
      "Merasakan sendiri bagaimana pengguna tanpa mouse memakai web, supaya kamu bisa membangun situs yang lebih inklusif.",
      "Feel how people who can't use a mouse use the web, so you can build more inclusive sites.",
      [["Buka situs sekolah atau situs favoritmu, lalu simpan mouse.", "Open your school's site or a favorite site, then put the mouse away."],
       ["Pindah antar tautan dengan Tab. Catat tiga tempat di mana fokusnya tidak terlihat atau macet.", "Move between links with Tab. Note three places where focus is invisible or stuck."],
       ["Buka satu menu dan satu formulir hanya dengan keyboard.", "Open one menu and one form with the keyboard only."],
       ["Tulis satu saran perbaikan untuk tiap masalah yang kamu temukan.", "Write one suggested fix for each problem you found."]]],
    ["Technology", "SEDANG", 45,
      "Bangun kartu profil satu halaman", "Build a one-page profile card",
      "Satu file HTML dan CSS yang tampil rapi di ponsel maupun laptop.", "One HTML and CSS file that looks right on a phone and a laptop.",
      "Berlatih struktur HTML yang benar dan tata letak responsif dari nol, tanpa pustaka.",
      "Practice correct HTML structure and responsive layout from scratch, with no libraries.",
      [["Tulis kerangka HTML dengan heading, foto, dan daftar minatmu.", "Write the HTML skeleton with a heading, photo and a list of your interests."],
       ["Beri gaya dengan CSS. Pakai flexbox atau grid, bukan posisi absolut.", "Style it with CSS. Use flexbox or grid, not absolute positioning."],
       ["Tambahkan satu media query agar kartu tetap nyaman di lebar 360 px.", "Add one media query so the card stays comfortable at 360 px wide."],
       ["Cek kontras warna teks dengan alat pemeriksa kontras.", "Check text colour contrast with a contrast checker."],
       ["Kirim tautan atau tangkapan layarnya ke satu teman dan minta pendapatnya.", "Send the link or a screenshot to a friend and ask what they think."]]],
    ["Technology", "SULIT", 60,
      "Percepat satu halaman web", "Speed up one web page",
      "Ukur dengan Lighthouse, perbaiki gambar dan skrip, lalu ukur lagi.", "Measure with Lighthouse, fix images and scripts, then measure again.",
      "Membuktikan dengan angka bahwa halaman yang ringan lebih adil bagi pelajar dengan sinyal lemah.",
      "Show with numbers that a lighter page is fairer to students on weak connections.",
      [["Pilih satu halaman, jalankan Lighthouse di Chrome, dan simpan skor Performance-nya.", "Pick one page, run Lighthouse in Chrome and save its Performance score."],
       ["Kecilkan atau ubah format tiga gambar terberat (WebP, ukuran sesuai tampilan).", "Shrink or convert the three heaviest images (WebP, sized for display)."],
       ["Tambahkan loading=\"lazy\" pada gambar di bawah layar dan tunda satu skrip yang tidak penting.", "Add loading=\"lazy\" to below-the-fold images and defer one non-essential script."],
       ["Jalankan Lighthouse lagi dengan pengaturan yang sama dan bandingkan hasilnya.", "Run Lighthouse again with the same settings and compare."],
       ["Tulis tiga kalimat: apa yang paling berpengaruh dan apa yang belum sempat kamu perbaiki.", "Write three sentences: what mattered most and what you haven't fixed yet."]]],
    ["Technology", "MUDAH", 15,
      "Amankan tiga akun pentingmu", "Secure your three most important accounts",
      "Kata sandi unik dan verifikasi dua langkah untuk email, media sosial, dan sekolah.", "Unique passwords and two-step verification for email, social media and school.",
      "Menutup kebiasaan paling berisiko: memakai kata sandi yang sama di banyak tempat.",
      "Close off the riskiest habit: reusing one password everywhere.",
      [["Pilih tiga akun yang paling merugikan kalau diambil orang.", "Pick the three accounts that would hurt most if someone took them."],
       ["Ganti kata sandi tiap akun menjadi frasa panjang yang berbeda-beda.", "Change each password to a different long passphrase."],
       ["Nyalakan verifikasi dua langkah di setidaknya dua akun.", "Turn on two-step verification on at least two of them."]]],

    ["Language", "MUDAH", 15,
      "Perkenalkan dirimu dalam bahasa kedua", "Introduce yourself in a second language",
      "Rekam perkenalan 30 detik dan kirim ke seorang teman.", "Record a 30-second introduction and send it to a friend.",
      "Berani bicara lebih dulu, karena kelancaran datang dari memakai bahasa itu, bukan dari menunggu siap.",
      "Speak first. Fluency comes from using the language, not from waiting until you feel ready.",
      [["Tulis lima kalimat: nama, sekolah, kota, satu hobi, satu tujuan belajar.", "Write five sentences: name, school, city, one hobby, one learning goal."],
       ["Baca keras-keras dua kali sampai tidak tersendat.", "Read it aloud twice until you stop stumbling."],
       ["Rekam suaramu sekitar 30 detik dan kirim ke teman, lebih baik teman dari sekolah lain.", "Record about 30 seconds and send it to a friend, ideally from another school."]]],
    ["Language", "SEDANG", 30,
      "Susun kamus mini dari budaya temanmu", "Build a mini dictionary from a friend's culture",
      "Kumpulkan 15 kata dan ungkapan dari teman yang bahasanya berbeda.", "Collect 15 words and phrases from a friend who speaks a different language.",
      "Belajar bahwa satu kata sering membawa kebiasaan di baliknya, bukan hanya terjemahan.",
      "Learn that a word often carries a custom behind it, not just a translation.",
      [["Tanya seorang teman dari daerah atau negara lain tentang kata sehari-harinya.", "Ask a friend from another region or country for their everyday words."],
       ["Catat 15 kata atau ungkapan beserta cara membacanya dan contoh kalimat.", "Write down 15 words or phrases with pronunciation and an example sentence."],
       ["Tandai tiga yang tidak punya padanan langsung dan minta temanmu menjelaskan latarnya.", "Mark three with no direct equivalent and ask your friend to explain the context."],
       ["Ucapkan seluruh daftar ke temanmu dan minta dikoreksi.", "Say the whole list back to your friend and ask to be corrected."]]],
    ["Language", "SEDANG", 30,
      "Tulis pesan sambutan dua bahasa untuk anggota baru", "Write a bilingual welcome message for a new member",
      "Satu pesan pendek yang ramah, dalam Bahasa Indonesia dan Inggris.", "One short, friendly message in both Indonesian and English.",
      "Membuat orang baru merasa diterima sejak pesan pertama, apa pun bahasa yang mereka kuasai.",
      "Make newcomers feel welcome from the first message, whatever language they speak best.",
      [["Tentukan siapa penerimanya dan apa satu hal yang ingin mereka ketahui pertama kali.", "Decide who the reader is and the one thing they need to know first."],
       ["Tulis versi pertama dalam bahasa yang kamu kuasai.", "Write a first version in the language you know best."],
       ["Terjemahkan sendiri, lalu minta satu penutur asli memeriksa nadanya.", "Translate it yourself, then ask a native speaker to check the tone."],
       ["Pasang kedua versi berdampingan dan pastikan isinya setara, bukan sekadar mirip.", "Put the two versions side by side and make sure they say the same thing, not just something similar."]]],
    ["Language", "SULIT", 45,
      "Pandu percakapan 15 menit lintas bahasa", "Host a 15-minute cross-language conversation",
      "Ajak dua teman bertukar bahasa dengan topik yang kamu siapkan.", "Invite two friends to swap languages around a topic you prepare.",
      "Memimpin percakapan yang adil: semua orang mendapat giliran bicara, termasuk yang masih ragu.",
      "Lead a fair conversation where everyone gets a turn, including those who still hesitate.",
      [["Pilih topik yang bisa dijawab siapa saja, misalnya makanan favorit atau hari libur.", "Pick a topic anyone can answer, like favorite food or holidays."],
       ["Siapkan lima pertanyaan sederhana dan satu aturan: tiap orang berbicara dua bahasa secara bergantian.", "Prepare five simple questions and one rule: everyone alternates between two languages."],
       ["Jalankan percakapan 15 menit dan atur giliran supaya tidak ada yang mendominasi.", "Run the 15-minute conversation and manage turns so nobody dominates."],
       ["Tanyakan pada peserta apa yang terasa sulit dan catat tiga ungkapan baru.", "Ask participants what felt hard and note three new phrases."],
       ["Tulis satu hal yang akan kamu ubah kalau memandu lagi.", "Write one thing you would change if you hosted again."]]],

    ["Leadership", "MUDAH", 20,
      "Temukan satu masalah kecil di sekolah dan usulkan perbaikannya", "Spot one small problem at school and propose a fix",
      "Foto masalahnya, tulis tiga kalimat usulan, tunjukkan ke seorang guru.", "Photograph it, write a three-sentence proposal and show a teacher.",
      "Berlatih melihat masalah sebagai sesuatu yang bisa kamu mulai selesaikan, bukan hanya dikeluhkan.",
      "Practice seeing a problem as something you can start fixing, not just complain about.",
      [["Jalan keliling sekolah dan pilih satu masalah kecil yang bisa diperbaiki dalam seminggu.", "Walk around school and pick one small problem fixable within a week."],
       ["Foto masalahnya dan tulis: apa yang salah, siapa yang terdampak, apa usulanmu.", "Photograph it and write: what is wrong, who it affects, what you propose."],
       ["Tunjukkan ke seorang guru atau pengurus OSIS dan catat tanggapannya.", "Show it to a teacher or student council member and note their reply."]]],
    ["Leadership", "SEDANG", 30,
      "Pimpin rapat 15 menit yang berujung tindakan", "Lead a 15-minute meeting that ends in action",
      "Agenda tertulis, notulen singkat, dan siapa mengerjakan apa sebelum selesai.", "A written agenda, brief notes and who does what before it ends.",
      "Rapat yang baik berakhir dengan nama dan tenggat, bukan dengan 'nanti kita bahas lagi'.",
      "A good meeting ends with names and deadlines, not with \"let's discuss it later\".",
      [["Kumpulkan dua sampai empat teman dan tulis agenda tiga poin.", "Gather two to four friends and write a three-point agenda."],
       ["Buka dengan tujuan rapat dalam satu kalimat dan pasang batas waktu 15 menit.", "Open with the meeting's goal in one sentence and set a 15-minute limit."],
       ["Catat keputusan dan tiap tugas lengkap dengan nama penanggung jawab.", "Record decisions and each task with an owner's name."],
       ["Kirim notulen ke semua peserta dalam satu jam setelah rapat.", "Send the notes to everyone within an hour of the meeting."]]],
    ["Leadership", "SEDANG", 60,
      "Ajak tim membersihkan satu sudut lingkungan", "Rally a team to clean up one corner of your neighborhood",
      "Aksi nyata bersama minimal tiga orang, sebelum dan sesudahnya difoto.", "A real action with at least three people, photographed before and after.",
      "Menggerakkan orang lain untuk aksi kecil yang terlihat hasilnya dan dilakukan bersama.",
      "Move other people to a small action with a visible result, done together.",
      [["Pilih satu lokasi, minta izin pengelolanya bila perlu, dan tentukan waktunya.", "Choose a location, ask the owner for permission if needed, and set a time."],
       ["Ajak minimal dua orang lain dan bagi tugas: pungut, kumpulkan, dokumentasi.", "Invite at least two others and split the jobs: collecting, sorting, documenting."],
       ["Foto lokasinya sebelum dan sesudah, lalu bersihkan bersama-sama.", "Photograph the spot before and after, and clean it up together."],
       ["Tanyakan ke tiap orang apa yang membuat mereka mau ikut dan catat jawabannya.", "Ask each person why they joined and note their answers."]]],
    ["Leadership", "SULIT", 90,
      "Rancang proyek kecil dengan ukuran keberhasilan", "Design a small project with a measure of success",
      "Rencana satu halaman: tujuan, peran, jadwal, dan angka yang menandai berhasil.", "A one-page plan: goal, roles, schedule and the number that shows it worked.",
      "Belajar bahwa gagasan baru menjadi proyek ketika ada peran, tenggat, dan cara mengukur hasilnya.",
      "Learn that an idea becomes a project when it has roles, deadlines and a way to measure the result.",
      [["Tuliskan satu masalah di komunitasmu dan siapa yang paling terdampak.", "State one problem in your community and who it affects most."],
       ["Tetapkan tujuan yang terukur, misalnya jumlah orang atau barang dalam batas waktu tertentu.", "Set a measurable goal, such as a number of people or items by a set date."],
       ["Bagi peran untuk tiga sampai lima orang dan susun jadwal mingguan.", "Assign roles for three to five people and draft a weekly schedule."],
       ["Tulis tiga risiko terbesar dan satu langkah antisipasi untuk masing-masing.", "List the three biggest risks and one counter-step for each."],
       ["Presentasikan rencananya ke guru pendamping atau orang dewasa yang kamu percaya dan catat masukannya.", "Present the plan to a mentor or trusted adult and note their feedback."]]],
  ];
}

// isi sheet Misi bila masih kosong; aman dijalankan berulang
function isiMisiAwal() {
  dbReset();
  return dbSistem(function () {
    if (dbSemua("Misi").length > 0) return 0;
    var n = 0;
    dataMisi().forEach(function (m, i) {
      dbTambah("Misi", {
        kategori: m[0],
        kesulitan: m[1],
        menit: m[2],
        poin: POIN_KESULITAN[m[1]],
        judulId: m[3],
        judulEn: m[4],
        ringkasId: m[5],
        ringkasEn: m[6],
        tujuanId: m[7],
        tujuanEn: m[8],
        langkah: JSON.stringify(
          m[9].map(function (l) {
            return { id: l[0], en: l[1] };
          })
        ),
        aktif: true,
        urutan: i + 1,
      });
      n++;
    });
    return n;
  });
}
