/* Pengaturan utama situs.
   Aturan resmi SKD CASN 2026 bisa berbeda dari angka di bawah ini.
   Ubah nilai pada objek ini saat pengumuman resmi BKN keluar:
   - examDate: tanggal ujian, format YYYY-MM-DD.
   - durationMinutes: durasi tryout dalam menit.
   - sections.<kode>.count: jumlah soal yang diambil untuk tryout.
   - sections.<kode>.passing dan totalPassing: ambang batas kelulusan.
   Skor TWK/TIU adalah 5 poin per jawaban benar. Skor TKP memakai skor
   pada opsi yang dipilih (1 sampai 5). */
window.SKD_CONFIG = {
  // Tanggal contoh untuk hitung mundur. Jadwal resmi belum diumumkan,
  // jadi ganti lewat dasbor atau ubah nilai ini.
  examDate: "2027-01-12",
  // Jumlah soal tryout: 30 + 35 + 45 = 110 soal (format SKD 110 soal).
  // Bila ingin memakai format 100 soal, ubah sections.TKP.count menjadi 35
  // lalu sesuaikan passing dan totalPassing dengan aturan resmi.
  durationMinutes: 100,
  pointsPerCorrect: 5,
  totalPassing: 311,
  practiceCounts: [10, 20, 40],
  sections: {
    TWK: { name: "Tes Wawasan Kebangsaan", count: 30, passing: 65 },
    TIU: { name: "Tes Intelegensia Umum", count: 35, passing: 80 },
    TKP: { name: "Tes Karakteristik Pribadi", count: 45, passing: 166 }
  }
};
