export interface StorySlide {
  speaker: string;
  title: string;
  text: string;
  mood: 'dorm' | 'awakening' | 'sigil' | 'vow' | 'revelation';
}

export interface StoryChapter {
  id: string;
  roman: string;
  title: string;
  subtitle: string;
  questIds: string[];
  hint: string;
  clueTitle: string;
  unlockedStory: string[];
}

export const PROLOGUE_SLIDES: StorySlide[] = [
  {
    speaker: 'Narator · Pukul 02.14',
    title: 'Bab Terakhir yang Tak Selesai',
    text: 'Sebagai mahasiswa tingkat akhir, malammu selalu sama: kopi dingin, layar laptop menyala, dan revisi skripsi yang tak kunjung usai. Namun malam itu, monitor mendadak memutih. Sebuah simbol lingkaran retak merayap ke pergelangan tanganmu—lalu ruang kosmu runtuh dalam sunyi.',
    mood: 'dorm',
  },
  {
    speaker: 'Kamu',
    title: 'Terbangun di Dunia Asing',
    text: 'Bau tanah basah dan angin pinus membangunkanmu. Tidak ada deru motor, tidak ada sinyal ponsel. Di sekelilingmu terbentang padang hijau luas, reruntuhan tua, dan desa asing yang disebut Elaria.',
    mood: 'awakening',
  },
  {
    speaker: 'Bisikan Segel',
    title: 'Tanda di Pergelangan Tangan',
    text: 'Tanda retak di tanganmu berdenyut hangat. Luka gores kecil di jarimu menutup dalam hitungan detik. Sebuah suara lirih bergema di benakmu: "Kau bukan tersesat. Kau dipanggil… karena aliran waktu Elaria sedang sekarat."',
    mood: 'sigil',
  },
  {
    speaker: 'Sumpahmu',
    title: 'Mencari Alasan & Keabadian',
    text: '"Aku harus tahu siapa yang menyeretku ke dunia ini—dan bagaimana cara kembali atau melampaui batas fana. Jika Elaria menyimpan rahasia hidup abadi… aku akan menemukannya sampai akhir."',
    mood: 'vow',
  },
];

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'ch_1',
    roman: 'I',
    title: 'Terbangun di Dunia Asing',
    subtitle: 'Bertahan malam pertama & mengenal Segel Waktu',
    questIds: ['q_wood_10', 'q_stone_5', 'q_campfire'],
    hint: 'Kumpulkan kayu & batu di sekitar padang awal, lalu buat Api Unggun pertama sebelum malam tiba.',
    clueTitle: 'Catatan Segel #1 — Api yang Tak Padam',
    unlockedStory: [
      'Saat api unggun pertamamu menyala, simbol di pergelangan tanganmu ikut memancarkan cahaya keemasan tipis. Aneh—rasa kantuk dan letih yang biasanya menghantui mahasiswa begadang tiba-tiba menguap.',
      'Kamu menuliskan teori pertamamu di kertas sisa: segel ini menyerap energi kehidupan murni di Elaria. Mungkin itulah sebabnya tubuhmu mulai berubah.',
    ],
  },
  {
    id: 'ch_2',
    roman: 'II',
    title: 'Jejak di Desa Elaria',
    subtitle: 'Beradaptasi & mencari saksi tentang "Pemanggilan"',
    questIds: ['q_forage_food', 'q_harvest', 'q_wall', 'q_donate'],
    hint: 'Coba pangan lokal, panen hasil kebun pertamamu, bangun tembok pengaman, dan bantu warga desa membangun.',
    clueTitle: 'Catatan Segel #2 — Rumor Jiwa dari Luar',
    unlockedStory: [
      'Seorang tetua desa sempat terdiam melihat pergelangan tanganmu. Ia membisikkan legenda lama: setiap beberapa ratus tahun, Elaria memanggil "Jiwa Tanpa Usia" dari dunia lain untuk menahan kehancuran.',
      'Lebih mengejutkan lagi, para pemanggil kuno percaya orang yang menyatukan seluruh kepingan segel tidak akan lagi menua—ia akan meraih hidup abadi.',
    ],
  },
  {
    id: 'ch_3',
    roman: 'III',
    title: 'Bisikan dari Dalam Air',
    subtitle: 'Menyelam ke masa lalu & mendirikan rumah pertamamu',
    questIds: ['q_dive', 'q_fish', 'q_house'],
    hint: 'Menyelamlah di perairan dalam, pancing ikan di sungai/danau, dan dirikan rumah pertamamu sebagai basis penelitian.',
    clueTitle: 'Catatan Segel #3 — Prasasti Tenggelam',
    unlockedStory: [
      'Di balik arus gelap dasar air, segelmu bergetar kuat terhadap kayu dan peninggalan yang telah tenggelam berabad-abad. Kayu itu masih utuh, seolah waktu berhenti menyentuhnya.',
      'Di rumah barumu, kamu menyadari satu pola besar: keabadian di Elaria bukan hadiah cuma-cuma—ia dijaga oleh sesuatu yang jauh lebih tua di reruntuhan kuno.',
    ],
  },
  {
    id: 'ch_4',
    roman: 'IV',
    title: 'Menguji Batas Fana',
    subtitle: 'Bertahan melewati malam-malam berbahaya',
    questIds: ['q_slay', 'q_survive5'],
    hint: 'Kalahkan 5 monster atau pemangsa malam, lalu bertahan hidup melewati 5 malam penuh di Elaria.',
    clueTitle: 'Catatan Segel #4 — Tubuh yang Melampaui Waktu',
    unlockedStory: [
      'Lima malam penuh telah berlalu. Di dunia asal, tubuhmu pasti sudah tumbang kelelahan. Namun di Elaria, langkahmu justru terasa semakin ringan dan indramu semakin tajam.',
      'Setiap monster malam yang tumbang membuat retakan di segel tanganmu sedikit menutup. Hanya satu ujian terakhir yang tersisa di Reruntuhan Kuno.',
    ],
  },
  {
    id: 'ch_5',
    roman: 'V',
    title: 'Kunci Keabadian',
    subtitle: 'Mengungkap alasan pemanggilanmu & meraih Hidup Abadi',
    questIds: ['q_boss'],
    hint: 'Siapkan senjata & ramuan terbaik, temukan Reruntuhan Kuno, lalu kalahkan Ancient Ruin Guardian.',
    clueTitle: 'Catatan Segel #5 — Kebenaran Elaria',
    unlockedStory: [
      'Ketika Ancient Ruin Guardian jatuh berlutut, kabut perak keluar dari jantung reruntuhan dan menyatu dengan segel di pergelangan tanganmu. Untuk pertama kalinya, semua pertanyaanmu terjawab.',
      'Elaria tidak memilih seorang pahlawan pedang—ia memilih seorang mahasiswa yang haus akan jawaban dan tak mau menyerah pada batas waktu. Kini Segel Keabadian telah utuh… dan perjalanan abadi barumu di Elaria baru saja dimulai.',
    ],
  },
];

export const ENDING_SLIDES: StorySlide[] = [
  {
    speaker: 'Ancient Ruin Guardian',
    title: 'Akhir Ujian Penjaga',
    text: '"Akhirnya kau tiba, Jiwa dari Dunia Sebrang. Selama ribuan musim aku menunggu seseorang yang tidak hanya mencari kekuatan… melainkan mencari alasan mengapa dunia ini terus berputar."',
    mood: 'revelation',
  },
  {
    speaker: 'Gema Elaria',
    title: 'Alasan Kau Dipanggil',
    text: 'Dunia Elaria retak oleh perang faksi, kegelapan malam, dan hilangnya para penjaga lama. Karena itu, Elaria memanggil satu pikiran tajam dari dunia lain—seseorang yang terbiasa bertahan dari malam-malam panjang dan mencari kebenaran di balik teka-teki.',
    mood: 'sigil',
  },
  {
    speaker: 'Kamu · Sang Abadi',
    title: 'Segel Keabadian Utuh',
    text: 'Simbol retak di pergelangan tanganmu kini bercahaya utuh. Waktu tak lagi mengikatmu. Kau bebas menulis sejarahmu sendiri di Elaria—membangun desa, menaklukkan kerajaan, menjelajahi alam roh dan iblis… untuk selamanya.',
    mood: 'vow',
  },
];

export const STORY_PROLOGUE_KEY = 'elaria_prologue_seen_v1';
export const STORY_ENDING_KEY = 'elaria_ending_seen_v1';
