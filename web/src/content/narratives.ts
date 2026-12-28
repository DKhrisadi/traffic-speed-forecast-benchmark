/**
 * Narasi tetap (fixed editorial copy) untuk FlowCast Benchmark Report.
 * Seluruh teks di bawah ditulis tetap agar mudah dibaca, diedit, dan di-host statis di GitHub Pages.
 */

export const REPORT_COPY = {
  hero: {
    eyebrow: "Laporan Benchmark Peramalan Lalu Lintas · FlowCast",
    title: "Framework, Custom, atau Hybrid",
    subtitle:
      "Perbandingan terkontrol antara sistem framework siap pakai, model buatan sendiri, dan pendekatan hybrid yang menyelipkan model custom ke dalam sistem framework — diuji pada data, potongan waktu, dan horizon prediksi yang persis sama.",
  },

  threePillars: [
    {
      key: "framework" as const,
      tag: "Pendekatan 1 · Framework",
      name: "StatsForecast AutoTheta",
      accent: "#5ea3c9",
      howItWorks:
        "Menggunakan pustaka peramalan statistik siap pakai tanpa rekayasa fitur manual. Setiap ruas jalan dimodelkan sebagai deret waktu terpisah menggunakan model state-space musiman.",
      strength:
        "Paling cepat diimplementasikan dan menghasilkan rentang ketidakpastian 80% paling konservatif (cakupan 91,1%).",
      tradeoff:
        "Kurang peka terhadap pola lintas ruas dan kalender jam sibuk, serta paling lambat saat prediksi (763 ms) karena perlu menyesuaikan tiap sensor satu per satu.",
    },
    {
      key: "custom" as const,
      tag: "Pendekatan 2 · Custom",
      name: "LightGBM Global (Pipeline Sendiri)",
      accent: "#ededed",
      howItWorks:
        "Dibangun dari awal menggunakan fitur yang hanya melihat masa lalu: kecepatan beberapa menit terakhir, rata-rata dan volatilitas bergerak, serta siklus jam dan hari, lalu dilatih dalam satu model global lintas seluruh ruas.",
      strength:
        "Memangkas rata-rata kesalahan hingga 34,2% dibanding Framework (3,580 vs 5,442 km/h) dengan waktu prediksi 4× lebih cepat (186 ms).",
      tradeoff:
        "Memerlukan perawatan kode fitur sendiri dan pita prediksi 80%-nya sedikit lebih ketat (75,5%) saat terjadi kemacetan mendadak.",
    },
    {
      key: "hybrid" as const,
      tag: "Pendekatan 3 · Hybrid (Framework + Custom)",
      name: "Fusion & Residual Correction",
      accent: "#e5a024",
      howItWorks:
        "Mempertahankan sistem Framework lalu menyelipkan model Custom ke dalamnya lewat dua mekanisme: Fusion (menggabungkan prediksi keduanya dengan bobot optimal dari data validasi) dan Residual (melatih Custom memperbaiki sisa error Framework).",
      strength:
        "Hybrid Fusion mencetak akurasi terbaik secara keseluruhan (MAE 3,576 km/h, RMSE 7,935 km/h), unggul signifikan atas Framework murni.",
      tradeoff:
        "Selisih akurasinya atas Custom murni sangat tipis (0,004 km/h) namun biaya prediksinya lebih tinggi (467 ms). Sementara versi Residual justru rentan overfit (5,832 km/h).",
    },
  ],

  verdict: {
    heading: "Kesimpulan utama: model mana yang paling bagus?",
    paragraphs: [
      "Secara angka akurasi murni, Hybrid Fusion (Framework + Custom) menempati peringkat pertama dengan rata-rata kesalahan 3,576 km/h dan RMSE 7,935 km/h — turun 34,3% dibanding Framework murni (5,442 km/h) dengan signifikansi statistik kuat (p < 0,001).",
      "Namun jika melihat hasil secara jujur, hampir seluruh kekuatan Hybrid Fusion berasal dari komponen Custom di dalamnya: saat bobot dioptimasi di data validasi, sistem memberi porsi 98,6% untuk Custom dan 1,4% untuk Framework. Artinya, Custom murni (LightGBM Global, MAE 3,580 km/h) memberikan akurasi yang praktis setara sambil berjalan 2,5× lebih cepat saat prediksi.",
      "Temuan penting lain datang dari perbandingan dua cara membangun Hybrid. Ketika model Custom diselipkan lewat penggabungan prediksi (Fusion), hasilnya stabil dan menjadi yang terbaik. Sebaliknya, ketika Custom diselipkan untuk menambal error sisa Framework (Residual Correction), nilai MAE justru naik menjadi 5,832 km/h meski error ekstremnya (RMSE) sedikit turun. Ini membuktikan bahwa arsitektur hybrid tidak otomatis unggul — cara integrasinya menentukan apakah model makin tangguh atau justru overfit.",
    ],
  },

  benchmarkSection: {
    title: "Performa lintas horizon & biaya komputasi",
    intro:
      "Model diuji memprediksi 15 menit, 30 menit, 60 menit, dan 120 menit ke depan. Pengujian multi-horizon penting karena model sederhana sering terlihat bagus di jarak 15 menit, tetapi mulai meleset jauh ketika memprediksi kondisi jalan 1 hingga 2 jam berikutnya.",
    horizonNarrative:
      "Pada jarak pendek 15 menit, hampir semua pendekatan berada cukup rapat karena arus jalan belum banyak berubah dari kondisi terakhir. Perbedaan mulai terbuka lebar pada horizon 60 hingga 120 menit: kurva Framework (AutoTheta) dan Baseline Persistence menanjak tajam, sedangkan Custom (LightGBM) dan Hybrid Fusion bertahan jauh lebih datar karena keduanya memanfaatkan pola jam harian dan dinamika lintas sensor.",
    costNarrative:
      "Akurasi selalu datang bersama biaya komputasi. Baseline Historical Mean hanya butuh 61 ms per siklus prediksi dan mencatat MAE 4,007 km/h — cukup kuat sebagai pembanding bawah. Custom (LightGBM) menawarkan keseimbangan terbaik di 186 ms, sedangkan Hybrid Fusion membutuhkan 467 ms karena tetap menjalankan perhitungan Framework sebelum menggabungkannya dengan Custom.",
    tableGuide:
      "MAE menunjukkan rata-rata selisih prediksi dalam km/h (makin kecil makin baik). RMSE lebih peka terhadap kesalahan besar saat macet mendadak. WAPE menyatakan persentase kesalahan keseluruhan yang tetap aman meski ada kecepatan 0 km/h. Kolom paling kanan menunjukkan uji statistik Diebold-Mariano dibanding Framework murni.",
  },

  forecastSection: {
    title: "Bedah prediksi nyata di ruas jalan",
    intro:
      "Grafik di bawah memperlihatkan hasil prediksi sesungguhnya pada potongan data uji (yang tidak pernah dilihat model saat pelatihan). Garis putih putus-putus adalah kecepatan aktual yang direkam sensor, lalu Anda bisa membandingkan langsung seberapa dekat garis Framework, Custom, dan Hybrid mengikutinya.",
    analysisParagraphs: [
      "Saat kondisi lalu lintas stabil di kisaran kecepatan normal, garis Framework, Custom, dan Hybrid Fusion bergerak berdekatan mengikuti pola arus bebas. Perbedaan kualitas baru terlihat jelas ketika memasuki jam padat atau penurunan kecepatan mendadak: Framework cenderung terlambat bereaksi karena hanya mengandalkan tren lokal satu sensor, sedangkan Custom dan Hybrid Fusion lebih cepat menyesuaikan arah berkat fitur lag dan sinyal jam harian.",
      "Anda juga dapat mengaktifkan pita arsir 80% untuk melihat rentang ketidakpastian prediksi. Pita milik Framework (AutoTheta) terlihat lebih lebar sehingga 91,1% kecepatan nyata tetap berada di dalam batas aman, sedangkan pita milik Custom (LightGBM) lebih ramping namun tetap menjaga cakupan 75,5%.",
    ],
  },

  methodologySection: {
    title: "Data, keadilan uji & rekomendasi pemilihan",
    intro:
      "Benchmark hanya bermakna jika seluruh model bertanding di lapangan yang sama persis. Berikut tiga prinsip yang dijaga ketat di seluruh eksperimen FlowCast.",
    cards: [
      {
        title: "Sumber data nyata & batas klaim",
        body: "Uji perbandingan 5-menit ini memakai 48.384 observasi nyata dari 12 sensor PEMS-BAY (Zenodo 10.5281/zenodo.5146275, dikonversi ke km/h) agar evaluasi protokol berjalan jujur di atas dinamika jalan riil. Untuk konteks Indonesia, repository ini juga mengintegrasikan 14.549 segmen jalan Jakarta dari Zenodo (10.5281/zenodo.18650760) serta kolektor live resmi TomTom dan HERE — sehingga begitu data 5-menit Jakarta terkumpul lokal, seluruh pipeline benchmark ini dapat dijalankan ulang tanpa mengubah satu baris kode model pun.",
      },
      {
        title: "Aturan kronologis & anti-leakage",
        body: "Data dibagi berurutan secara waktu: 70% awal untuk pelatihan, 15% tengah untuk validasi, dan 15% akhir untuk pengujian — tidak pernah diacak. Fitur lag dan rata-rata bergerak diuji secara otomatis agar perubahan data masa depan tidak pernah menyentuh nilai masa lalu. Bobot Hybrid Fusion dioptimasi murni di data validasi sebelum diuji di data uji.",
      },
      {
        title: "Panduan memilih pendekatan",
        body: "Gunakan Hybrid Fusion jika prioritas utama adalah akurasi paling tinggi dan jeda komputasi ~0,5 detik masih bisa diterima. Gunakan Custom (LightGBM) jika ingin keseimbangan terbaik antara akurasi (selisih hanya 0,004 km/h) dan kecepatan prediksi. Gunakan Framework (AutoTheta) jika butuh prototipe cepat tanpa rekayasa fitur dengan pita batas risiko yang lebar.",
      },
    ],
  },
};
