import type { DetailedOS } from "@/lib/device";
import type { UserRole } from "@/db/schema";

export type GuideWidgetId =
  | "youtube-unlisted"
  | "review-flow-mentee"
  | "review-flow-mentor";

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
  title: "Cara mengunggah video Unlisted di YouTube",
  summary:
    "Agar rekaman kelas dapat diputar di ruang kelas tanpa muncul di pencarian umum YouTube.",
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
      title: "Pilih pengaturan Unlisted (Tidak Publik)",
      detail:
        "Hindari memilih Private (Pribadi) karena video tidak akan bisa diputar di ruang kelas. Pilih Unlisted agar aman dari pencarian umum namun tetap dapat ditonton peserta.",
    },
    {
      title: "Tempel tautan video ke ruang kelas",
      detail:
        "Buka Ruang Kelas → tab Video → tambah baru, lalu tempel tautan YouTube pada kolom yang tersedia.",
    },
  ],
  widget: "youtube-unlisted",
};

const COMMON_DEVICE_FAQS: TroubleshootingItem[] = [
  {
    id: "faq-ios-notif",
    question: "Mengapa notifikasi tidak masuk di iPhone?",
    answer:
      "Di iPhone, Safari mengharuskan EgimuLMS ditambahkan ke Home Screen terlebih dahulu agar notifikasi dapat berjalan. Buka lms.egimu.com di Safari → ketuk Share → pilih Add to Home Screen → lalu buka aplikasi dari ikon di Home Screen dan aktifkan notifikasi.",
    keywords: ["iphone", "ios", "safari", "notifikasi", "home screen"],
  },
  {
    id: "faq-brave-notif",
    question: "Notifikasi gagal diaktifkan di browser Brave?",
    answer:
      "Di Brave, layanan notifikasi dinonaktifkan secara bawaan. Buka Settings Brave → Privacy and security → aktifkan 'Use Google services for push messaging', muat ulang halaman, lalu coba aktifkan kembali.",
    keywords: ["brave", "notifikasi", "gagal"],
  },
  {
    id: "faq-calendar-delay",
    question: "Jadwal baru belum langsung muncul di kalender HP?",
    answer:
      "Google Calendar dan Apple Calendar memperbarui jadwal dari tautan secara berkala, sehingga kadang memerlukan waktu beberapa menit hingga beberapa jam. Untuk melihat jadwal paling baru secara langsung, cek menu Kalender di EgimuLMS.",
    keywords: ["kalender", "calendar", "belum muncul", "telat"],
  },
];

export const ROLE_GUIDES: Record<UserRole, RoleGuideBundle> = {
  MENTEE: {
    intro:
      "Di halaman ini tersedia panduan singkat untuk mengikuti kelas, mengerjakan tugas, meminta review mentor, serta mengatur notifikasi dan kalender.",
    overview: [
      {
        id: "ov-dashboard",
        title: "Dashboard",
        description:
          "Halaman utama untuk melihat kelas hari ini, daftar tugas yang belum selesai, dan jadwal terdekat.",
        href: "/dashboard",
      },
      {
        id: "ov-classes",
        title: "Ruang Kelas",
        description:
          "Halaman khusus kelasmu. Berisi jadwal dan tautan Google Meet, materi kelas, rekaman video, tugas, serta daftar teman sekelas.",
        href: "/classes",
      },
      {
        id: "ov-library",
        title: "Resource Library",
        description:
          "Berbeda dari Ruang Kelas, halaman ini berisi materi umum yang dapat diakses semua peserta—seperti panduan pendaftaran dan contoh esai.",
        href: "/library",
      },
      {
        id: "ov-calendar",
        title: "Kalender",
        description:
          "Menampilkan seluruh jadwal kelasmu dan menyediakan tautan untuk menyambungkannya ke kalender HP atau laptop.",
        href: "/calendar",
      },
    ],
    guides: [
      {
        id: "mentee-writing-review",
        title: "Mengerjakan tugas menulis & meminta review mentor",
        summary:
          "Tulis esai, CV, proposal, atau dokumen lainnya langsung di portal, kumpulkan saat siap diperiksa, lalu perbaiki bagian yang diberi catatan mentor.",
        keywords: [
          "tugas",
          "menulis",
          "cv",
          "proposal",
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
              "Buka bagian Instruksi Tugas di atas halaman jika ingin membaca arahan mentor. Apabila mentor menyediakan template, isinya akan langsung tampil di halaman tulismu.",
          },
          {
            title: "Tulis draf seperti biasa (tersimpan otomatis)",
            detail:
              "Setiap perubahan tersimpan otomatis tanpa perlu menekan tombol simpan. Selama belum dikirim, status tugasmu masih Draft.",
          },
          {
            title: "Klik 'Kumpulkan untuk Review' jika sudah siap diperiksa",
            detail:
              "Tombol ini berada di kanan atas. Setelah diklik, status berubah menjadi Dikumpulkan dan mentor akan menerima pemberitahuan.",
          },
          {
            title: "Perbaiki bagian yang disorot kuning, lalu kirim ulang",
            detail:
              "Jika mentor memberi catatan, status berubah menjadi Perlu Revisi dan kalimat terkait akan disorot kuning. Klik sorotan kuning untuk membaca catatan, perbaiki tulisanmu, lalu klik Kirim Pembaruan hingga statusnya Disetujui.",
          },
        ],
        tip: "Hanya mentor yang dapat menandai catatan sebagai selesai (Done). Biarkan komentar yang sudah kamu perbaiki agar mentor mudah memeriksa ulang.",
        action: {
          label: "Lihat Tugas di Dashboard",
          href: "/dashboard",
        },
        widget: "review-flow-mentee",
      },
      {
        id: "mentee-checklist",
        title: "Mengisi tugas checklist",
        summary:
          "Tandai poin yang sudah selesai agar progresmu tertata rapi dan mudah dipantau.",
        keywords: ["checklist", "daftar", "poin", "tugas", "centang"],
        steps: [
          {
            title: "Buka tugas Checklist di Ruang Kelas → tab Tugas",
            detail:
              "Seluruh poin atau langkah yang perlu kamu kerjakan tersusun berurutan di halaman tersebut.",
          },
          {
            title: "Klik kotak di sebelah kiri poin yang sudah selesai",
            detail:
              "Tanda centang langsung tersimpan. Di sisi kanan setiap baris, kamu juga dapat melihat berapa teman sekelas yang sudah menyelesaikan poin yang sama.",
          },
        ],
        action: {
          label: "Buka Ruang Kelas",
          href: "/classes",
        },
      },
      {
        id: "mentee-class-meet",
        title: "Mengikuti kelas live & menonton rekaman",
        summary:
          "Cara mengakses tautan Google Meet saat kelas berlangsung, berpindah tautan pada sesi multi-jam, dan membuka rekaman kelas.",
        keywords: [
          "kelas",
          "live",
          "google meet",
          "meet",
          "sesi",
          "absensi",
          "video",
          "rekaman",
        ],
        steps: [
          {
            title: "Masuk melalui banner di Dashboard atau tab Sesi & Absensi",
            detail:
              "Saat kelas berlangsung atau akan dimulai hari ini, tombol Google Meet langsung tampil di bagian atas Dashboard. Riwayat kehadiranmu juga dapat dilihat di tab Sesi & Absensi.",
          },
          {
            title: "Pindah tautan Meet jika sesi berlangsung lebih dari 1 jam",
            detail:
              "Apabila satu sesi memiliki lebih dari 1 jam, tiap jam memiliki tautan Google Meet masing-masing. Saat berganti jam, keluar dari ruang sebelumnya lalu klik tautan jam berikutnya.",
          },
          {
            title: "Tonton ulang rekaman di tab Video",
            detail:
              "Seluruh rekaman kelas dikumpulkan di Ruang Kelas → tab Video, sedangkan materi bacaan khusus kelas berada di tab Materi.",
          },
        ],
        action: {
          label: "Buka Ruang Kelas",
          href: "/classes",
        },
      },
      {
        id: "mentee-qa-library",
        title: "Bertanya ke mentor & mencari materi di Resource Library",
        summary:
          "Gunakan kolom diskusi di bawah materi atau cari bahan belajar umum untuk semua kelas.",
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
            title: "Tulis pertanyaan di bawah Materi, Video, atau Checklist",
            detail:
              "Setiap halaman materi dan checklist dilengkapi kolom komentar. Klik Balas untuk membalas komentar tertentu dengan @nama secara otomatis. Jawaban dari mentor ditandai label Mentor.",
          },
          {
            title: "Cari materi umum di menu Resource Library",
            detail:
              "Untuk mencari panduan pendaftaran, contoh esai, atau materi lintas kelas, buka Resource Library di menu samping. Gunakan kolom pencarian atau filter tag seperti YTB dan TDV.",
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
        question: "Video menampilkan tulisan 'Video tidak tersedia'?",
        answer:
          "Hubungi mentor atau admin kelasmu agar mereka mengubah pengaturan video YouTube tersebut menjadi Unlisted.",
        keywords: ["youtube", "video", "tidak tersedia", "error"],
      },
      {
        id: "faq-mentee-login",
        question: "Tidak dapat masuk menggunakan akun Google?",
        answer:
          "Pastikan alamat Gmail yang dipilih sama persis dengan yang didaftarkan ke program. Jika tetap ditolak, hubungi Admin agar emailmu diperiksa di daftar peserta.",
        keywords: ["login", "masuk", "google", "ditolak", "email"],
      },
    ],
  },

  MENTOR: {
    intro:
      "Panduan singkat untuk membuat sesi dan absensi, memeriksa tulisan mentee, mengunggah materi atau video, serta mengatur notifikasi dan kalender.",
    overview: [
      {
        id: "ov-mentor-dashboard",
        title: "Dashboard",
        description:
          "Menampilkan jadwal mengajar terdekat, daftar tulisan mentee yang menunggu diperiksa, dan ringkasan jam mengajarmu.",
        href: "/dashboard",
      },
      {
        id: "ov-mentor-classes",
        title: "Ruang Kelas",
        description:
          "Tempat mengelola sesi dan absensi, menambah materi atau video, membuat tugas, serta melihat profil mentee di kelasmu.",
        href: "/classes",
      },
      {
        id: "ov-mentor-library",
        title: "Resource Library",
        description:
          "Kumpulan materi bersama lintas kelas. Materi yang ditandai 'Bagikan' akan muncul di sini dan dapat digunakan kembali di kelas lain.",
        href: "/library",
      },
      {
        id: "ov-mentor-calendar",
        title: "Kalender",
        description:
          "Menampilkan seluruh jadwal mengajar dari semua kelasmu dan dapat disambungkan ke Google Calendar atau Apple Calendar.",
        href: "/calendar",
      },
    ],
    guides: [
      {
        id: "mentor-review-loi",
        title: "Memeriksa (review) tugas menulis mentee",
        summary:
          "Beri catatan langsung pada tulisan mentee (esai, CV, proposal, dll.), lihat profil akademiknya di halaman yang sama, lalu perbarui status review.",
        keywords: [
          "review",
          "cv",
          "proposal",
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
            title: "Buka tulisan berstatus Dikumpulkan",
            detail:
              "Daftar tulisan yang siap diperiksa tampil di Dashboard atau di Ruang Kelas → tab Tugas. Kamu dapat berpindah antar-mentee melalui pilihan nama di kiri atas.",
          },
          {
            title: "Blok kalimat yang ingin dikomentari, lalu klik ikon komentar",
            detail:
              "Tulis masukanmu di kolom komentar. Meskipun mentee kemudian mengubah atau menghapus kalimat tersebut, kutipan aslinya tetap tersimpan di panel komentar.",
          },
          {
            title: "Cek profil mentee & ubah status di kanan atas",
            detail:
              "Kartu profil mentee (jurusan, nilai, kampus tujuan) dapat dibuka langsung di atas dokumen. Klik Done jika satu catatan sudah selesai diperbaiki, lalu ubah status ke Perlu Revisi atau Disetujui.",
          },
        ],
        tip: "Mengubah status menjadi Perlu Revisi atau Disetujui akan otomatis mengirim pemberitahuan ke mentee.",
        action: {
          label: "Buka Dashboard",
          href: "/dashboard",
        },
        widget: "review-flow-mentor",
      },
      {
        id: "mentor-session-attendance",
        title: "Membuat sesi, mengisi absensi & mengunci jam mengajar",
        summary:
          "Jadwalkan sesi pertemuan, catat kehadiran mentee yang tersimpan otomatis, lalu tandai sesi selesai agar jam mengajarmu tercatat.",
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
              "Isi judul sesi, tanggal, jam mulai, dan tautan Google Meet untuk setiap jam yang dibutuhkan.",
          },
          {
            title: "Catat kehadiran mentee saat kelas berlangsung",
            detail:
              "Buka daftar mentee di tiap jam lalu pilih Hadir, Telat, Izin, atau Alpha—atau gunakan tombol Tandai Semua Hadir. Perubahan tersimpan otomatis setelah 1 detik.",
          },
          {
            title: "Klik 'Selesaikan Sesi' setelah kelas berakhir",
            detail:
              "Tindakan ini mengunci jumlah jam mengajarmu untuk pencatatan Admin. Status kehadiran mentee tetap dapat kamu koreksi apabila diperlukan.",
          },
        ],
        tip: "Jika kamu menggantikan sesi mentor lain, beri tahu Admin agar mentor pada sesi tersebut dialihkan ke namamu sehingga jam mengajarnya ikut tercatat.",
        action: {
          label: "Buka Ruang Kelas",
          href: "/classes",
        },
      },
      {
        id: "mentor-materials-assignments",
        title: "Menambah materi, video & membuat tugas",
        summary:
          "Buat materi baru, tautkan materi dari Resource Library, atau buat tugas Menulis dan Checklist.",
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
              "Di tab Materi atau Video, kamu dapat menulis materi baru atau langsung menautkan materi yang sudah tersedia di Resource Library.",
          },
          {
            title: "Centang bagikan ke Resource Library jika berlaku untuk umum",
            detail:
              "Materi khusus kelas cukup dibiarkan tidak dicentang agar hanya tampil di kelas tersebut.",
          },
          {
            title: "Buat tugas Menulis atau Checklist di tab Tugas",
            detail:
              "Untuk tugas Menulis, kamu dapat menambahkan instruksi dan template awal yang otomatis masuk ke halaman tulis tiap mentee. Untuk Checklist, masukkan daftar poin yang perlu dicentang mentee.",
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
        question: "Video YouTube menampilkan 'Video tidak tersedia' di kelas?",
        answer:
          "Periksa pengaturan video di YouTube Studio, pastikan statusnya Unlisted (bukan Private) dan izin 'Allow embedding' dalam keadaan aktif.",
        keywords: ["youtube", "video", "tidak tersedia", "private", "unlisted"],
      },
      {
        id: "faq-mentor-sub",
        question: "Bagaimana jika saya menggantikan sesi mentor lain?",
        answer:
          "Hubungi Admin untuk mengalihkan mentor pada sesi tersebut melalui menu Kelas & Sesi, agar jam mengajarnya tercatat ke akunmu.",
        keywords: ["pengganti", "ganti mentor", "sesi", "jam mengajar"],
      },
    ],
  },

  ADMIN: {
    intro:
      "Panduan singkat untuk mengundang peserta, mengelola kelas dan mentor pengganti, serta menggunakan Inspect Mode. Kamu juga dapat melihat panduan versi Mentor atau Mentee di bawah.",
    overview: [
      {
        id: "ov-admin-users",
        title: "Direktori Pengguna & Undang Email",
        description:
          "Daftarkan email peserta secara massal, ubah peran (Mentee/Mentor/Admin), tambah Admin baru, dan buka Inspect Mode.",
        href: "/admin/users",
      },
      {
        id: "ov-admin-classes",
        title: "Kelas & Sesi",
        description:
          "Buat kelas baru, atur anggota, alihkan mentor pengganti pada sesi tertentu, pantau jam mengajar, dan buka kunci sesi.",
        href: "/admin/classes",
      },
      {
        id: "ov-admin-library",
        title: "Resource Library",
        description:
          "Kelola materi dan panduan bersama yang tampil untuk seluruh peserta lintas kelas.",
        href: "/library",
      },
      {
        id: "ov-admin-calendar",
        title: "Kalender",
        description:
          "Lihat seluruh jadwal kelas dalam satu tampilan dan sambungkan ke kalender perangkatmu.",
        href: "/calendar",
      },
    ],
    guides: [
      {
        id: "admin-whitelist-roles",
        title: "Mengundang peserta (whitelist) & mengatur peran",
        summary:
          "Daftarkan alamat Gmail peserta sekaligus agar mereka dapat masuk dan langsung tergabung di kelasnya.",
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
              "Buka Undang Email Massal, masukkan alamat email peserta (satu per baris), pilih peran awal (Mentee/Mentor/Admin), dan pilih kelas bawaan jika diperlukan.",
          },
          {
            title: "Ubah peran atau tambah Admin di Direktori Pengguna",
            detail:
              "Peran pengguna dapat diubah kapan saja langsung dari baris namanya di Direktori Pengguna.",
          },
        ],
        tip: "Hanya akun Google yang emailnya terdaftar di whitelist yang dapat masuk ke EgimuLMS.",
        action: {
          label: "Buka Undang Email Massal",
          href: "/admin/whitelist",
        },
      },
      {
        id: "admin-classes-sessions",
        title: "Mengelola kelas, mentor pengganti & membuka kunci sesi",
        summary:
          "Atur anggota kelas, ganti mentor untuk satu pertemuan tertentu, dan buka kembali sesi yang sudah terkunci.",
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
              "Kelas grup maupun privat menggunakan halaman yang sama—perbedaannya hanya pada jumlah mentee di dalamnya.",
          },
          {
            title: "Alihkan mentor di level sesi jika ada mentor pengganti",
            detail:
              "Ubah mentor khusus pada sesi tersebut tanpa mengubah mentor utama kelas, agar perhitungan jam mengajar tetap akurat.",
          },
          {
            title: "Buka kunci sesi apabila perlu diedit kembali",
            detail:
              "Sesi yang sudah ditandai selesai oleh mentor dapat dibuka kembali kuncinya oleh Admin kapan saja.",
          },
        ],
        action: {
          label: "Buka Kelas & Sesi",
          href: "/admin/classes",
        },
      },
      {
        id: "admin-inspect-mode",
        title: "Mengecek tampilan akun peserta (Inspect Mode)",
        summary:
          "Lihat Dashboard dan Kalender persis seperti yang dilihat peserta tanpa perlu meminjam akunnya.",
        keywords: ["inspect", "mode pantau", "cek akun", "bantu peserta"],
        steps: [
          {
            title: "Buka Direktori Pengguna lalu klik Inspect",
            detail:
              "Pilih tab Mentor atau Mentee, lalu klik Inspect pada baris nama pengguna yang ingin diperiksa.",
          },
          {
            title: "Kembali ke akun Admin melalui banner di bagian atas",
            detail:
              "Selama Inspect aktif, penanda akan tampil di bagian atas layar. Klik tombol keluar di sana setelah selesai.",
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
        question: "Video YouTube menampilkan 'Video tidak tersedia' di kelas?",
        answer:
          "Periksa di YouTube Studio, pastikan pengaturannya Unlisted (bukan Private) dan opsi 'Allow embedding' dalam keadaan aktif.",
        keywords: ["youtube", "video", "tidak tersedia", "private", "unlisted"],
      },
      {
        id: "faq-admin-login",
        question: "Peserta melaporkan tidak dapat masuk (akses ditolak)?",
        answer:
          "Periksa tab Whitelist di Direktori Pengguna dan pastikan penulisan alamat Gmail sama persis dengan akun Google yang digunakan peserta saat login.",
        keywords: ["login", "ditolak", "whitelist", "email", "peserta"],
      },
    ],
  },
};
