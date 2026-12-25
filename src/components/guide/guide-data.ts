import type { DetailedOS } from "@/lib/device";
import type { UserRole } from "@/db/schema";

export type GuideWidgetId = "youtube-unlisted";

export interface OverviewCard {
  id: string;
  title: string;
  description: string;
  href: string;
}

export interface GuideModule {
  id: string;
  title: string;
  summary: string;
  keywords: string[];
  steps: {
    title: string;
    detail: string;
  }[];
  tip?: string;
  action?: {
    label: string;
    href: string;
  };
  widget?: GuideWidgetId;
}

export interface TroubleshootingItem {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
}

export interface RoleGuideBundle {
  intro: string;
  overview: OverviewCard[];
  guides: GuideModule[];
  faqs: TroubleshootingItem[];
}

export const OS_META: Record<DetailedOS, { label: string }> = {
  ios: { label: "iPhone / iPad" },
  android: { label: "Android" },
  macos: { label: "macOS" },
  windows: { label: "Windows" },
};

export const ROLE_LABELS: Record<UserRole, string> = {
  MENTEE: "Mentee",
  MENTOR: "Mentor",
  ADMIN: "Admin",
};

const YOUTUBE_UNLISTED_MODULE: GuideModule = {
  id: "youtube-unlisted",
  title: "Cara unggah rekaman kelas ke YouTube (Unlisted)",
  summary:
    "Supaya rekaman kelas bisa ditonton mentee di sini, tapi tidak muncul kalau dicari orang luar di YouTube.",
  keywords: [
    "youtube",
    "unlisted",
    "tidak publik",
    "video",
    "upload",
    "unggah",
    "rekaman",
    "private",
    "link video",
  ],
  steps: [
    {
      title: "Pilih Unlisted (Tidak Publik) saat mengunggah",
      detail:
        "Jangan pilih Private (Pribadi) karena nanti videonya tidak bisa diputar di kelas. Pilih Unlisted supaya aman tapi tetap bisa ditonton peserta.",
    },
    {
      title: "Tempel link videonya ke kelas",
      detail:
        "Buka Ruang Kelas → tab Video → tambah baru, lalu tempel link YouTube-nya di kolom yang tersedia.",
    },
  ],
  widget: "youtube-unlisted",
};

const COMMON_DEVICE_FAQS: TroubleshootingItem[] = [
  {
    id: "faq-ios-notif",
    question: "Kenapa notifikasi nggak masuk di iPhone?",
    answer:
      "Di iPhone, kamu memang harus menaruh EgimuLMS di layar utama (Home Screen) dulu lewat Safari (Share → Add to Home Screen). Setelah itu, buka aplikasinya dari ikon layar utama dan nyalakan notifikasi dari sana.",
    keywords: ["iphone", "ios", "safari", "notifikasi", "home screen"],
  },
  {
    id: "faq-brave-notif",
    question: "Notifikasi gagal menyala di browser Brave?",
    answer:
      "Di Brave, fitur notifikasi memang dimatikan dari sananya. Buka Settings Brave → Privacy and security → nyalakan 'Use Google services for push messaging', muat ulang halaman, lalu coba lagi.",
    keywords: ["brave", "notifikasi", "gagal"],
  },
  {
    id: "faq-calendar-delay",
    question: "Jadwal baru belum langsung muncul di kalender HP?",
    answer:
      "Aplikasi seperti Google Calendar atau Apple Calendar biasanya butuh waktu sebentar sampai beberapa jam untuk memperbarui jadwal dari link. Kalau mau lihat jadwal paling baru saat itu juga, langsung cek menu Kalender di EgimuLMS saja.",
    keywords: ["kalender", "calendar", "belum muncul", "telat"],
  },
];

export const ROLE_GUIDES: Record<UserRole, RoleGuideBundle> = {
  MENTEE: {
    intro:
      "Baru pertama kali pakai EgimuLMS? Tenang, semua cara belajar, kumpulkan tugas, sampai atur notifikasi di HP ada di sini.",
    overview: [
      {
        id: "ov-dashboard",
        title: "Dashboard",
        description:
          "Halaman depanmu. Di sini kamu bisa langsung lihat kelas hari ini, tugas yang belum beres, dan jadwal terdekat.",
        href: "/dashboard",
      },
      {
        id: "ov-classes",
        title: "Ruang Kelas",
        description:
          "Tempat khusus buat kelasmu sendiri. Isinya jadwal & link Google Meet, materi kelas, rekaman video, tugas, dan daftar teman sekelas.",
        href: "/classes",
      },
      {
        id: "ov-library",
        title: "Resource Library",
        description:
          "Beda sama Ruang Kelas, di sini isinya materi umum yang bisa dibuka semua peserta—seperti panduan berkas dan contoh esai.",
        href: "/library",
      },
      {
        id: "ov-calendar",
        title: "Kalender",
        description:
          "Lihat semua jadwal kelasmu dalam satu kalender, dan masukkan ke kalender HP atau laptop biar tidak kelewat.",
        href: "/calendar",
      },
    ],
    guides: [
      {
        id: "mentee-writing-review",
        title: "Cara mengerjakan tugas menulis (LoI / esai motivasi) & minta review mentor",
        summary:
          "Tulis langsung di sini, klik kumpulkan kalau sudah siap diperiksa, lalu perbaiki bagian yang diberi catatan mentor.",
        keywords: [
          "tugas",
          "menulis",
          "loi",
          "letter of intent",
          "esai",
          "essay",
          "review",
          "mentor",
          "revisi",
          "kumpulkan",
          "draft",
          "dikumpulkan",
          "perlu revisi",
          "disetujui",
          "komentar",
        ],
        steps: [
          {
            title: "Buka tugas dari Dashboard atau Ruang Kelas → tab Tugas",
            detail:
              "Di bagian atas halaman ada tombol Instruksi Tugas kalau kamu mau baca arahan dari mentor. Kalau mentor menyiapkan template, isinya sudah langsung muncul di halaman tulismu.",
          },
          {
            title: "Ketik seperti biasa, tidak perlu cari tombol simpan",
            detail:
              "Setiap kali kamu berhenti mengetik, tulisanmu langsung tersimpan sendiri. Selama belum dikirim ke mentor, statusnya masih Draft.",
          },
          {
            title: "Klik 'Kumpulkan untuk Review' kalau sudah siap diperiksa",
            detail:
              "Tombolnya ada di kanan atas. Begitu diklik, statusmu berubah jadi Dikumpulkan dan mentor bakal dapat kabar kalau tulisanmu siap dicek.",
          },
          {
            title: "Baca catatan mentor, perbaiki, lalu kirim ulang",
            detail:
              "Kalau mentor memberi masukan, statusnya berubah jadi Perlu Revisi dan kalimat yang dikomentari bakal berwarna kuning. Klik bagian kuning itu buat baca catatannya. Setelah diperbaiki, klik Kirim Pembaruan sampai nanti statusnya Disetujui.",
          },
        ],
        tip: "Catatan mentor memang tidak bisa kamu hapus atau tandai selesai sendiri—biarkan saja setelah diperbaiki supaya mentor gampang mengecek ulang.",
        action: {
          label: "Lihat Tugas di Dashboard",
          href: "/dashboard",
        },
      },
      {
        id: "mentee-checklist",
        title: "Cara mengisi checklist berkas",
        summary:
          "Centang berkas yang sudah kamu siapkan supaya progresmu rapi dan gampang dipantau.",
        keywords: ["checklist", "berkas", "dokumen", "tugas", "centang"],
        steps: [
          {
            title: "Buka tugas Checklist di Ruang Kelas → tab Tugas",
            detail:
              "Semua berkas atau langkah yang perlu kamu siapkan sudah disusun berurutan di sana.",
          },
          {
            title: "Klik kotak di samping berkas yang sudah beres",
            detail:
              "Centangnya langsung tersimpan. Di sebelah kanan tiap baris, kamu juga bisa lihat berapa teman sekelas yang sudah menyelesaikan berkas yang sama.",
          },
        ],
        action: {
          label: "Buka Ruang Kelas",
          href: "/classes",
        },
      },
      {
        id: "mentee-class-meet",
        title: "Cara ikut kelas live & nonton ulang rekaman",
        summary:
          "Di mana cari link Google Meet saat kelas mulai, cara pindah link kalau lebih dari 1 jam, dan tempat rekaman kelas.",
        keywords: [
          "kelas",
          "live",
          "google meet",
          "meet",
          "sesi",
          "absensi",
          "video",
          "rekaman",
          "jeda",
        ],
        steps: [
          {
            title: "Klik tombol Google Meet dari Dashboard atau tab Sesi & Absensi",
            detail:
              "Kalau kelas sedang berjalan atau mau mulai hari ini, tombol masuk Meet langsung muncul paling atas di Dashboard. Di tab Sesi & Absensi kamu juga bisa cek daftar kehadiranmu.",
          },
          {
            title: "Pindah link Meet di jeda 15 menit (kalau kelas lebih dari 1 jam)",
            detail:
              "Setiap 1 jam kelas terdiri dari 45 menit belajar dan 15 menit jeda. Kalau kelasnya 2 jam, keluar dulu dari Meet pertama saat jeda, lalu klik link Jam ke-2.",
          },
          {
            title: "Cari rekaman kelas di tab Video",
            detail:
              "Kalau mau mengulang pelajaran atau sempat berhalangan hadir, semua rekaman kelas dikumpulkan di Ruang Kelas → tab Video.",
          },
        ],
        action: {
          label: "Buka Ruang Kelas",
          href: "/classes",
        },
      },
      {
        id: "mentee-qa-library",
        title: "Cara bertanya ke mentor & cari materi di Resource Library",
        summary:
          "Tanya langsung di bawah materi atau cari bahan belajar umum untuk semua kelas.",
        keywords: [
          "tanya",
          "diskusi",
          "komentar",
          "mention",
          "materi",
          "resource library",
          "perpustakaan",
          "tag",
          "cari",
        ],
        steps: [
          {
            title: "Tulis pertanyaan di kolom komentar bawah Materi, Video, atau Checklist",
            detail:
              "Kalau mau membalas komentar seseorang, klik Balas biar namanya langsung kesebut (@nama). Jawaban dari mentor ada tanda Mentor-nya.",
          },
          {
            title: "Cari materi umum di menu Resource Library",
            detail:
              "Kalau kamu cari panduan berkas, contoh esai, atau materi yang berlaku buat semua kelas, buka Resource Library di menu sebelah kiri. Kamu bisa ketik di kotak cari atau pilih tag seperti YTB atau TDV.",
          },
        ],
        action: {
          label: "Buka Resource Library",
          href: "/library",
        },
      },
    ],
    faqs: [
      ...COMMON_DEVICE_FAQS,
      {
        id: "faq-mentee-video",
        question: "Videonya muncul tulisan 'Video tidak tersedia'?",
        answer:
          "Kabari saja mentor atau admin kelasmu supaya mereka ubah pengaturan video YouTube-nya jadi Unlisted.",
        keywords: ["youtube", "video", "tidak tersedia", "error", "gabisa diputar"],
      },
      {
        id: "faq-mentee-login",
        question: "Kok tidak bisa login pakai akun Google?",
        answer:
          "Cek lagi apakah akun Gmail yang kamu pilih sama persis dengan yang kamu daftarkan ke program. Kalau masih ditolak, kabari Admin supaya emailmu dicek.",
        keywords: ["login", "masuk", "google", "ditolak", "email"],
      },
    ],
  },

  MENTOR: {
    intro:
      "Ini panduan singkat buat bikin sesi dan absensi, periksa tulisan mentee, unggah rekaman video, serta atur notifikasi di perangkatmu.",
    overview: [
      {
        id: "ov-mentor-dashboard",
        title: "Dashboard",
        description:
          "Tempat cepat buat lihat jadwal ngajar terdekat, daftar tulisan mentee yang nunggu diperiksa, dan total jam mengajarmu.",
        href: "/dashboard",
      },
      {
        id: "ov-mentor-classes",
        title: "Ruang Kelas",
        description:
          "Semua urusan kelasmu ada di sini: bikin sesi & isi absensi, tambah materi/video, buat tugas, dan cek profil tiap mentee.",
        href: "/classes",
      },
      {
        id: "ov-mentor-library",
        title: "Resource Library",
        description:
          "Kumpulan materi bersama untuk semua kelas. Materi yang kamu tandai 'Bagikan' bakal muncul di sini dan bisa dipakai lagi di kelas lain.",
        href: "/library",
      },
      {
        id: "ov-mentor-calendar",
        title: "Kalender",
        description:
          "Lihat semua jadwal ngajarmu dari berbagai kelas, lalu masukkan ke Google Calendar atau Apple Calendar.",
        href: "/calendar",
      },
    ],
    guides: [
      {
        id: "mentor-session-attendance",
        title: "Cara buat sesi, isi absensi & kunci jam mengajar",
        summary:
          "Bikin jadwal pertemuan, klik kehadiran mentee saat kelas jalan, lalu tandai selesai supaya jam mengajarmu tercatat.",
        keywords: [
          "sesi",
          "jadwal",
          "absensi",
          "absen",
          "hadir",
          "telat",
          "izin",
          "alpha",
          "jam mengajar",
          "selesaikan sesi",
          "kunci",
          "google meet",
        ],
        steps: [
          {
            title: "Buat sesi baru di Ruang Kelas → tab Sesi & Absensi",
            detail:
              "Isi judul sesi, tanggal, jam mulai, dan link Google Meet untuk tiap jam (1 jam = 45 menit belajar + 15 menit jeda).",
          },
          {
            title: "Klik status kehadiran mentee saat kelas berjalan",
            detail:
              "Buka daftar mentee di tiap jam lalu pilih Hadir, Telat, Izin, atau Alpha—atau klik Tandai Semua Hadir. Perubahan langsung tersimpan sendiri setelah 1 detik.",
          },
          {
            title: "Klik 'Selesaikan Sesi' kalau kelas sudah beres",
            detail:
              "Ini buat mengunci hitungan jam mengajarmu agar masuk ke catatan Admin. Kalau nanti ada mentee yang baru masuk belakangan, absensinya masih tetap bisa kamu ubah.",
          },
        ],
        tip: "Kalau kamu menggantikan sesi mentor lain, kabari Admin supaya mentor di sesi tersebut dialihkan ke namamu dan jam mengajarnya ikut tercatat.",
        action: {
          label: "Buka Ruang Kelas",
          href: "/classes",
        },
      },
      {
        id: "mentor-review-loi",
        title: "Cara periksa (review) tulisan LoI mentee",
        summary:
          "Blok kalimat untuk beri catatan langsung, lihat profil mentee di halaman yang sama, lalu ubah statusnya.",
        keywords: [
          "review",
          "loi",
          "esai",
          "komentar",
          "highlight",
          "revisi",
          "disetujui",
          "approved",
          "done",
          "profil mentee",
        ],
        steps: [
          {
            title: "Buka tulisan yang statusnya Dikumpulkan",
            detail:
              "Daftar tulisan yang menunggu diperiksa ada di Dashboard atau di Ruang Kelas → tab Tugas. Kamu bisa pindah dari satu mentee ke mentee lain lewat pilihan nama di kiri atas.",
          },
          {
            title: "Blok kalimat yang mau dikomentari lalu klik ikon komentar",
            detail:
              "Tulis masukanmu di sana. Kalaupun mentee nanti mengubah atau menghapus kalimat itu, kutipan aslinya tetap tersimpan supaya kamu nggak lupa konteksnya.",
          },
          {
            title: "Cek profil mentee & ubah status di kanan atas",
            detail:
              "Di atas dokumen ada kartu profil mentee (jurusan, nilai, kampus tujuan) biar kamu tidak perlu bolak-balik tab. Klik Done kalau satu catatan sudah diperbaiki, lalu ganti status ke Perlu Revisi atau Disetujui.",
          },
        ],
        tip: "Begitu status diubah ke Perlu Revisi atau Disetujui, mentee langsung mendapat notifikasi.",
        action: {
          label: "Buka Dashboard",
          href: "/dashboard",
        },
      },
      {
        id: "mentor-materials-assignments",
        title: "Cara tambah materi, video & buat tugas",
        summary:
          "Tulis materi baru, pakai ulang materi dari Resource Library, atau buat tugas Menulis dan Checklist.",
        keywords: [
          "materi",
          "video",
          "tugas",
          "checklist",
          "menulis",
          "template",
          "resource library",
          "bagikan",
        ],
        steps: [
          {
            title: "Buat materi baru atau ambil dari Resource Library",
            detail:
              "Di tab Materi atau Video, kamu bisa tulis dari awal atau tinggal tautkan materi yang sudah ada di Resource Library supaya tidak kerja dua kali.",
          },
          {
            title: "Centang bagikan ke Resource Library kalau materinya untuk umum",
            detail:
              "Kalau materinya cuma relevan buat kelas itu saja, biarkan tidak dicentang.",
          },
          {
            title: "Buat tugas Menulis atau Checklist di tab Tugas",
            detail:
              "Untuk tugas Menulis, kamu bisa kasih instruksi dan template awal yang otomatis masuk ke halaman tulis tiap mentee. Untuk Checklist, tinggal masukkan daftar berkasnya.",
          },
        ],
        action: {
          label: "Buka Resource Library",
          href: "/library",
        },
      },
      YOUTUBE_UNLISTED_MODULE,
    ],
    faqs: [
      ...COMMON_DEVICE_FAQS,
      {
        id: "faq-mentor-youtube",
        question: "Video YouTube muncul 'Video tidak tersedia' di kelas?",
        answer:
          "Cek di YouTube Studio, pastikan videonya bukan Private tapi Unlisted (Tidak Publik), dan izin 'Allow embedding' dalam keadaan aktif.",
        keywords: ["youtube", "video", "tidak tersedia", "private", "unlisted"],
      },
      {
        id: "faq-mentor-sub",
        question: "Gimana kalau saya menggantikan sesi mentor lain?",
        answer:
          "Minta Admin mengganti nama mentor di sesi tersebut lewat menu Kelas & Sesi, supaya jam mengajarnya masuk ke akunmu.",
        keywords: ["pengganti", "ganti mentor", "sesi", "jam mengajar"],
      },
    ],
  },

  ADMIN: {
    intro:
      "Panduan singkat buat undang peserta, atur kelas dan mentor pengganti, serta pakai Inspect Mode. Kamu juga bisa intip panduan versi Mentor atau Mentee di bawah.",
    overview: [
      {
        id: "ov-admin-users",
        title: "Direktori Pengguna & Undang Email",
        description:
          "Daftarkan email peserta secara massal, ganti peran (Mentee/Mentor/Admin), tambah Admin baru, dan cek tampilan akun peserta.",
        href: "/admin/users",
      },
      {
        id: "ov-admin-classes",
        title: "Kelas & Sesi",
        description:
          "Bikin kelas baru, atur anggotanya, ganti mentor pengganti di sesi tertentu, pantau jam mengajar, dan buka kunci sesi.",
        href: "/admin/classes",
      },
      {
        id: "ov-admin-library",
        title: "Resource Library",
        description:
          "Atur materi dan panduan bersama yang tampil untuk semua peserta lintas kelas.",
        href: "/library",
      },
      {
        id: "ov-admin-calendar",
        title: "Kalender",
        description:
          "Lihat jadwal semua kelas di satu tempat dan masukkan ke kalender perangkatmu.",
        href: "/calendar",
      },
    ],
    guides: [
      {
        id: "admin-whitelist-roles",
        title: "Cara undang peserta (whitelist) & ganti peran",
        summary:
          "Daftarkan alamat Gmail peserta sekaligus supaya mereka bisa masuk dan langsung tergabung di kelasnya.",
        keywords: [
          "whitelist",
          "undang",
          "email",
          "peserta",
          "peran",
          "role",
          "admin",
          "tambah",
        ],
        steps: [
          {
            title: "Tempel daftar Gmail di menu Undang Email Massal",
            detail:
              "Buka Undang Email Massal, tempel email peserta (satu per baris), pilih perannya (Mentee/Mentor/Admin), dan kalau mau langsung masukkan ke kelas tertentu.",
          },
          {
            title: "Ganti peran atau tambah Admin di Direktori Pengguna",
            detail:
              "Kalau ada yang salah peran atau mau angkat Admin baru, tinggal ubah langsung dari baris namanya di Direktori Pengguna.",
          },
        ],
        tip: "Hanya akun Google yang emailnya terdaftar di sini yang bisa masuk ke EgimuLMS.",
        action: {
          label: "Buka Undang Email Massal",
          href: "/admin/whitelist",
        },
      },
      {
        id: "admin-classes-sessions",
        title: "Cara atur kelas, mentor pengganti & buka kunci sesi",
        summary:
          "Kelola anggota kelas, ganti mentor untuk satu pertemuan saja, dan buka lagi sesi yang sudah terkunci.",
        keywords: [
          "kelas",
          "sesi",
          "mentor pengganti",
          "kunci",
          "unlock",
          "jam mengajar",
        ],
        steps: [
          {
            title: "Buat kelas dan atur anggotanya di Kelas & Sesi",
            detail:
              "Kelas grup maupun privat sama saja—bedanya cuma jumlah mentee yang kamu masukkan ke dalamnya.",
          },
          {
            title: "Ganti mentor di level sesi kalau ada yang berhalangan",
            detail:
              "Cukup ubah mentor pada sesi tersebut tanpa perlu mengubah mentor utama kelas, supaya hitungan jam mengajarnya tetap pas.",
          },
          {
            title: "Buka kunci sesi kalau perlu diedit lagi",
            detail:
              "Sesi yang sudah ditandai selesai oleh mentor bisa kamu buka lagi kuncinya kapan saja dari sini.",
          },
        ],
        action: {
          label: "Buka Kelas & Sesi",
          href: "/admin/classes",
        },
      },
      {
        id: "admin-inspect-mode",
        title: "Cara cek tampilan akun peserta (Inspect Mode)",
        summary:
          "Lihat Dashboard dan Kalender persis seperti yang dilihat peserta tanpa perlu pinjam akunnya.",
        keywords: ["inspect", "mode pantau", "cek akun", "bantu peserta"],
        steps: [
          {
            title: "Buka Direktori Pengguna lalu klik Inspect",
            detail:
              "Pilih tab Mentor atau Mentee, lalu klik Inspect di baris nama orang yang mau dibantu.",
          },
          {
            title: "Kembali ke akun Admin lewat tombol di banner atas",
            detail:
              "Selama Inspect aktif, ada tanda di bagian atas layar. Klik tombol keluar di sana kalau sudah selesai.",
          },
        ],
        action: {
          label: "Buka Direktori Pengguna",
          href: "/admin/users",
        },
      },
      YOUTUBE_UNLISTED_MODULE,
    ],
    faqs: [
      ...COMMON_DEVICE_FAQS,
      {
        id: "faq-admin-youtube",
        question: "Video YouTube muncul 'Video tidak tersedia' di kelas?",
        answer:
          "Cek di YouTube Studio, pastikan pengaturannya Unlisted (bukan Private) dan opsi 'Allow embedding' menyala.",
        keywords: ["youtube", "video", "tidak tersedia", "private", "unlisted"],
      },
      {
        id: "faq-admin-login",
        question: "Peserta bilang nggak bisa login (akses ditolak)?",
        answer:
          "Cek tab Whitelist di Direktori Pengguna dan pastikan alamat Gmail yang didaftarkan sama persis (tidak typo atau beda akun) dengan yang dipakai peserta saat login.",
        keywords: ["login", "ditolak", "whitelist", "email", "peserta"],
      },
    ],
  },
};
