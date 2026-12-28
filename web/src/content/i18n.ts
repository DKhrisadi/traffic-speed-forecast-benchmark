/**
 * Fixed bilingual copy (Indonesian & English) for FlowCast.
 * Act 1 (Story): Short, human, analogy-first Spotify Wrapped-style chapters.
 * Act 2 (Technical): Complete engineering & research breakdown with nothing skipped.
 */

export type Lang = "id" | "en";

export interface CopyBundle {
  nav: {
    storyMode: string;
    techMode: string;
    github: string;
    slideOf: string;
    prev: string;
    next: string;
    skipToTech: string;
    backToStory: string;
    replayStory: string;
    keyboardHint: string;
  };
  story: {
    slide1: {
      kicker: string;
      headline: string;
      analogy: string;
      point: string;
      lanes: [string, string, string];
    };
    slide2: {
      kicker: string;
      headline: string;
      analogy: string;
      stat1Label: string;
      stat1Sub: string;
      stat2Label: string;
      stat2Sub: string;
      stat3Label: string;
      stat3Sub: string;
      honestyNote: string;
    };
    slide3: {
      kicker: string;
      headline: string;
      analogy: string;
      trainLabel: string;
      valLabel: string;
      testLabel: string;
      rules: string[];
    };
    slide4: {
      kicker: string;
      headline: string;
      analogy: string;
      tracks: {
        key: "framework" | "custom" | "hybrid";
        name: string;
        metaphor: string;
        detail: string;
      }[];
    };
    slide5: {
      kicker: string;
      headline: string;
      winnerSub: string;
      runnerSub: string;
      unit: string;
      barsCaption: string;
    };
    slide6: {
      kicker: string;
      headline: string;
      analogy: string;
      fusionTitle: string;
      fusionBody: string;
      residualTitle: string;
      residualBody: string;
      weightCustom: string;
      weightFramework: string;
    };
    slide7: {
      kicker: string;
      headline: string;
      analogy: string;
      shortNote: string;
      longNote: string;
      axisCaption: string;
    };
    slide8: {
      kicker: string;
      headline: string;
      summary: string;
      picks: {
        scenario: string;
        choice: string;
        reason: string;
      }[];
      ctaPrimary: string;
      ctaSub: string;
    };
  };
  tech: {
    eyebrow: string;
    title: string;
    subtitle: string;
    sections: {
      architecture: string;
      benchmark: string;
      forecast: string;
      protocol: string;
    };
    repoLayers: {
      stage: string;
      module: string;
      summary: string;
    }[];
    dataHonestyTitle: string;
    dataHonestyBody: string;
    benchmarkIntro: string;
    horizonCaption: string;
    latencyTitle: string;
    latencySub: string;
    tableTitle: string;
    tableSub: string;
    tableHeaders: {
      model: string;
      approach: string;
      mae: string;
      rmse: string;
      wape: string;
      mase: string;
      cov: string;
      train: string;
      p95: string;
      vsFw: string;
    };
    baseRefLabel: string;
    metricsGlossary: { term: string; formula: string; desc: string }[];
    forecastTitle: string;
    forecastIntro: string;
    bandOptions: {
      framework: string;
      custom: string;
      none: string;
    };
    actualLabel: string;
    forecastFootnotes: [string, string];
    leakageTitle: string;
    leakageIntro: string;
    leakageItems: { title: string; body: string }[];
    reproTitle: string;
    reproBody: string;
    limitsTitle: string;
    limits: string[];
  };
}

export const COPY: Record<Lang, CopyBundle> = {
  id: {
    nav: {
      storyMode: "Cerita",
      techMode: "Teknis",
      github: "GitHub",
      slideOf: "dari",
      prev: "Sebelumnya",
      next: "Lanjut",
      skipToTech: "Langsung ke teknis",
      backToStory: "Kembali ke mode cerita",
      replayStory: "Ulangi cerita",
      keyboardHint: "Pakai panah ← → di keyboard",
    },
    story: {
      slide1: {
        kicker: "FlowCast · Cerita Proyek",
        headline: "Pernah kejebak macet tiba-tiba gak sih?",
        analogy:
          "Baru sepuluh menit lalu jalanan masih lancar, eh tau-tau di depan sudah padat merayap dan estimasi sampai meleset jauh. Masalahnya, banyak sistem prediksi masih cuma melihat kecepatan saat ini tanpa benar-benar membaca pola jam sibuk yang akan datang.",
        point:
          "Lewat FlowCast, kami menguji tiga pendekatan untuk menebak kecepatan jalan 15 menit sampai 2 jam ke depan: pakai framework siap pakai, bikin model sendiri (custom), atau sistem framework yang diselipi model buatan sendiri (hybrid). Semuanya diadu di data dan aturan yang persis sama.",
        lanes: [
          "Framework · AutoTheta",
          "Custom · LightGBM",
          "Hybrid · Fusion",
        ],
      },
      slide2: {
        kicker: "Bab 01 · Data Jalan Asli",
        headline: "Semua angka diambil dari sensor jalan beneran, bukan data karangan.",
        analogy:
          "Supaya perbandingannya adil, ketiga model tidak boleh diuji pakai angka simulasi buatan sendiri. Kami mengambil rekaman kecepatan kendaraan tiap 5 menit dari sensor jalan tol nyata, sekaligus memetakan belasan ribu ruas jalan Jakarta dan menyiapkan pengambil data live untuk pemakaian lokal.",
        stat1Label: "Rekaman kecepatan tiap 5 menit",
        stat1Sub: "12 sensor jalan tol nyata (PEMS-BAY) yang merekam penuh selama 14 hari",
        stat2Label: "Ruas jalan Jakarta terpetakan",
        stat2Sub: "Arsip riset Zenodo (206 juta catatan kecepatan) + cuaca Open-Meteo",
        stat3Label: "Kolektor live Jakarta siap jalan",
        stat3Sub: "Adapter resmi TomTom (gratis 2.500 req/hari) dan HERE v7",
        honestyNote:
          "Biar transparan: skor adu model di cerita ini diukur di data 5-menit PEMS-BAY karena arsip terbuka Jakarta saat ini masih berupa ringkasan per sesi waktu. Jadi hasilnya bukan diklaim sebagai akurasi jalan Jakarta sebelum data live lokalnya terkumpul.",
      },
      slide3: {
        kicker: "Bab 02 · Aturan Main yang Adil",
        headline: "Model tidak boleh mengintip kondisi jalan di masa depan.",
        analogy:
          "Kesalahan paling sering saat bikin prediksi lalu lintas adalah mencampur data kemarin dan data besok secara acak. Hasilnya memang kelihatan bagus di kertas, tapi langsung kacau waktu dipakai beneran. Di FlowCast, garis waktunya dikunci ketat dari awal sampai akhir.",
        trainLabel: "70% Data Belajar (Train)",
        valLabel: "15% Penyetelan (Val)",
        testLabel: "15% Uji Akhir (Test)",
        rules: [
          "Urutan waktu dijaga ketat — 70% hari awal untuk belajar, 15% berikutnya untuk penyetelan, dan 15% hari terakhir murni untuk uji akhir.",
          "Bobot model Hybrid hanya boleh disetel di 15% data penyetelan dan tidak pernah menyentuh data uji akhir.",
          "Informasi cuaca maupun kecepatan yang belum terjadi saat prediksi dibuat langsung diblokir otomatis.",
        ],
      },
      slide4: {
        kicker: "Bab 03 · Tiga Pendekatan Model",
        headline: "Pakai framework jadi, bikin sendiri, atau gabungkan keduanya?",
        analogy:
          "Banyak proyek berhenti di satu model saja tanpa tahu apakah bikin sendiri benar-benar lebih bagus daripada memakai library siap pakai. Di repo ini, ketiga pendekatan itu dipasang berdampingan di jalur data yang persis sama.",
        tracks: [
          {
            key: "framework",
            name: "Framework (AutoTheta)",
            metaphor: "Sistem siap pakai dari pustaka StatsForecast",
            detail:
              "Praktis dan cepat dipasang tanpa banyak rekayasa fitur. Kekurangannya, tiap ruas jalan dihitung sendiri-sendiri sehingga model tidak membaca pola jam sibuk dari ruas lainnya.",
          },
          {
            key: "custom",
            name: "Custom (LightGBM)",
            metaphor: "Model buatan sendiri khusus pola lalu lintas",
            detail:
              "Kami merancang fitur sendiri dari kecepatan beberapa menit sebelumnya, tren naik-turun, hingga pola jam berangkat dan pulang kerja di seluruh ruas jalan sekaligus.",
          },
          {
            key: "hybrid",
            name: "Hybrid (Framework + Custom)",
            metaphor: "Kerangka framework + selipan model custom",
            detail:
              "Sistem utamanya tetap menggunakan framework, lalu kami selipkan model buatan sendiri lewat dua strategi: menggabungkan prediksi keduanya (Fusion) atau menambal error-nya (Residual).",
          },
        ],
      },
      slide5: {
        kicker: "Bab 04 · Hasil Pengujian",
        headline: "Hybrid Fusion menang tipis, tapi Custom paling kencang dan hemat.",
        winnerSub: "Rata-rata meleset cuma 3,576 km/h — 34,3% lebih akurat dibanding memakai Framework saja.",
        runnerSub: "Model Custom murni hanya selisih 0,004 km/h, tetapi waktu jawabnya 2,5× lebih cepat saat dipakai.",
        unit: "km/h error rata-rata (makin kecil makin akurat)",
        barsCaption:
          "Fakta menariknya: pembanding sederhana berupa rata-rata kecepatan per jam (Historical Mean) justru mengalahkan Framework AutoTheta. Model yang terdengar canggih belum tentu menang kalau tidak membaca pola jam sibuk.",
      },
      slide6: {
        kicker: "Bab 05 · Dua Strategi Hybrid",
        headline: "Sama-sama Hybrid, tapi cara menyelipkan modelnya sangat menentukan hasil.",
        analogy:
          "Awalnya kami menduga semua bentuk penggabungan framework dan custom pasti otomatis lebih bagus. Ternyata setelah diuji di data nyata, hanya satu strategi yang berhasil naik ke peringkat pertama, sementara strategi lainnya justru turun ke posisi terakhir.",
        fusionTitle: "Hybrid Fusion · Peringkat #1 (3,576 km/h)",
        fusionBody:
          "Sistem mencari porsi gabungan paling pas di data validasi, dan hasilnya memberi 98,64% bobot ke Custom plus 1,36% ke Framework. Campuran kecil ini cukup menahan kesalahan ekstrem tanpa merusak ketajaman model Custom.",
        residualTitle: "Hybrid Residual · Peringkat #6 (5,832 km/h)",
        residualBody:
          "Di sini model Custom diminta khusus menebak seberapa besar kesalahan Framework. Masalahnya, pola error Framework berubah saat arus hari kerja berganti akhir pekan, sehingga koreksinya ikut meleset (overfit).",
        weightCustom: "Porsi Custom",
        weightFramework: "Porsi Framework",
      },
      slide7: {
        kicker: "Bab 06 · Jarak Waktu Prediksi",
        headline: "Menebak 15 menit ke depan masih dekat. Di 2 jam baru kelihatan bedanya.",
        analogy:
          "Kalau jalanan sekarang sedang lancar di 100 km/h, 15 menit lagi besar kemungkinan kondisinya belum berubah jauh. Tantangan sebenarnya baru muncul di 1 sampai 2 jam ke depan, saat jalanan mulai masuk jam sibuk atau tiba-tiba melambat.",
        shortNote: "Di horizon +15 menit, semua model masih berdekatan karena kondisi jalan terbaru masih sangat membantu.",
        longNote:
          "Masuk horizon +120 menit, error Framework melonjak sampai 8,84 km/h, sementara Hybrid Fusion dan Custom tetap stabil di sekitar 4,17 km/h.",
        axisCaption: "Perubahan rata-rata error (MAE km/h) dari +15 menit sampai +120 menit ke depan",
      },
      slide8: {
        kicker: "Bab 07 · Ringkasan Pilihan",
        headline: "Jadi, pendekatan mana yang paling masuk akal dipakai?",
        summary:
          "Hasil eksperimen menunjukkan tidak ada satu model yang unggul di semua sisi. Pilihan terbaik tetap bergantung pada prioritas sistem yang mau dibangun:",
        picks: [
          {
            scenario: "Prioritas akurasi setinggi mungkin",
            choice: "Hybrid Fusion",
            reason: "Meraih rata-rata error terendah 3,576 km/h dan tetap paling stabil dari 15 menit sampai 2 jam ke depan.",
          },
          {
            scenario: "Prioritas cepat & efisien di produksi",
            choice: "Custom LightGBM",
            reason: "Error 3,580 km/h (hanya selisih 0,004 km/h) tetapi merespons 2,5× lebih cepat di 186 ms.",
          },
          {
            scenario: "Prioritas setup cepat & batas aman lebar",
            choice: "Framework AutoTheta",
            reason: "Bisa langsung jalan tanpa rekayasa fitur, dan 91,1% kecepatan nyata masuk rentang prediksinya.",
          },
        ],
        ctaPrimary: "Aku mau lebih paham teknisnya",
        ctaSub:
          "Lanjut ke halaman teknis lengkap: bedah struktur kode repo, uji statistik Diebold-Mariano, grafik prediksi per sensor, sampai daftar uji anti-leakage.",
      },
    },
    tech: {
      eyebrow: "Mode Teknis Lengkap · FlowCast Benchmark & Arsitektur",
      title: "Bedah teknis menyeluruh",
      subtitle:
        "Seluruh isi repository tanpa ada yang dilewati: pipeline data, arsitektur 4 grup model, uji statistik berpasangan, grafik prediksi nyata, dan cara reproduksi.",
      sections: {
        architecture: "01 · Arsitektur Repository & Data",
        benchmark: "02 · Benchmark Multi-Horizon & Statistik",
        forecast: "03 · Bedah Prediksi Nyata per Sensor",
        protocol: "04 · Anti-Leakage, Reproduksibilitas & Batasan",
      },
      repoLayers: [
        {
          stage: "1. Ingestion & Adapters",
          module: "src/flowcast/ingestion/",
          summary:
            "Protokol TrafficSource seragam untuk Zenodo Jakarta GeoPackage (parser SQLite+WKB murni), PEMS-BAY CSV (mph × 1,60934 → km/h), Open-Meteo weather, serta client resmi TomTom Flow v4 (kuota guard 2.400/hari) & HERE v7 lengkap dengan exponential backoff, jitter, Retry-After, dan dead-letter JSONL.",
        },
        {
          stage: "2. Schemas & Dual Storage",
          module: "src/flowcast/schemas/ · storage/",
          summary:
            "Kontrak 19 field TrafficObservation memisahkan observed_at vs collected_at + source_payload_hash. Disimpan ke Parquet berversi dengan manifest SHA-256 dan ORM SQLAlchemy 2.0 untuk 14 tabel Blueprint (SQLite lokal & PostgreSQL+PostGIS via Docker Compose).",
        },
        {
          stage: "3. Quality & Causal Features",
          module: "validation/ · preprocessing/ · features/ · spatial/",
          summary:
            "Validator domain-informed (valid/suspect/rejected) mempertahankan macet ekstrem 0–5 km/h. Preprocessing memakai ffill kausal terbatas. Graf spasial NetworkX (k=3 Haversine) menyuplai fitur tetangga kausal dan ekspor atomik LibCity (.geo/.rel/.dyna) untuk GPU RTX 4060 Ti.",
        },
        {
          stage: "4. Models, Runner & Serving",
          module: "models/ · evaluation/ · experiments/ · api/",
          summary:
            "Group A (Persistence, HistoricalMean, SeasonalNaive, MovingAverage), Group B (StatsForecast AutoTheta + LibCityExporter), Group C (LightGBM Global + p10/p90 quantiles, PyTorch GRU opsional), Group D (Hybrid Fusion & Residual). Dievaluasi rolling-origin dengan Block Bootstrap CI & Diebold-Mariano HAC, disajikan via 10+ route FastAPI & static GitHub Pages.",
        },
      ],
      dataHonestyTitle: "Integritas sumber data & pemisahan geografi",
      dataHonestyBody:
        "Audit Phase 0 membuktikan arsip Zenodo Indonesia (10.5281/zenodo.18650760, 14.549 segmen Jakarta, 116.392 baris) diagregasi ke 8 periode harian sehingga dipakai sebagai peta prior spasial & pemilihan koordinat bottleneck. Benchmark 5-menit di bawah dijalankan pada PEMS-BAY (10.5281/zenodo.5146275, 48.384 observasi, 12 sensor × 14 hari) untuk memverifikasi kode & keadilan model, sementara data time-series 5-menit Jakarta dikumpulkan prospektif secara lokal via TomTom/HERE agar mematuhi larangan redistribusi API komersial.",
      benchmarkIntro:
        "Seluruh 6 eksperimen berjalan pada split kronologis identik (70% train / 15% val / 15% test, 12 rolling test origins, seed=42) di horizon +15, +30, +60, dan +120 menit.",
      horizonCaption:
        "Arahkan kursor pada titik horizon untuk melihat angka eksak; klik nama model di legenda untuk mengisolasi kurvanya.",
      latencyTitle: "Biaya komputasi (latency p95)",
      latencySub: "Milidetik per siklus prediksi (12 sensor × 24 langkah)",
      tableTitle: "Tabel metrik lengkap & signifikansi statistik (576 pasangan uji)",
      tableSub:
        "Kolom vs Framework menghitung selisih MAE berpasangan dengan Newey-West HAC Diebold-Mariano test dan moving-block bootstrap 95% CI.",
      tableHeaders: {
        model: "Model",
        approach: "Grup",
        mae: "MAE",
        rmse: "RMSE",
        wape: "WAPE",
        mase: "MASE",
        cov: "Cov 80%",
        train: "Latih (s)",
        p95: "p95 (ms)",
        vsFw: "vs Framework",
      },
      baseRefLabel: "Acuan",
      metricsGlossary: [
        {
          term: "MAE (km/h)",
          formula: "mean(|y - ŷ|)",
          desc: "Rata-rata selisih absolut kecepatan. Paling mudah dibaca secara operasional.",
        },
        {
          term: "RMSE (km/h)",
          formula: "√mean((y - ŷ)²)",
          desc: "Menghukum error besar lebih berat — menyoroti kegagalan saat macet mendadak.",
        },
        {
          term: "WAPE (%)",
          formula: "Σ|y - ŷ| / Σ|y|",
          desc: "Persentase error agregat yang aman ketika kecepatan aktual mendekati 0 km/h.",
        },
        {
          term: "MASE",
          formula: "MAE / MAE_naive_train",
          desc: "Error terskala terhadap kesalahan naive 1-langkah yang dihitung hanya di data train.",
        },
        {
          term: "Coverage 80%",
          formula: "P(p10 ≤ y ≤ p90)",
          desc: "Persentase kecepatan nyata yang jatuh di dalam rentang interval prediksi 80%.",
        },
        {
          term: "Diebold-Mariano HAC",
          formula: "Newey-West p-val",
          desc: "Uji signifikansi berpasangan yang memperhitungkan autokorelasi deret waktu.",
        },
      ],
      forecastTitle: "Inspeksi prediksi nyata per sensor & horizon",
      forecastIntro:
        "Bandingkan garis kecepatan aktual (putus-putus) terhadap Framework, Custom, Hybrid Fusion, dan Hybrid Residual pada potongan test set yang sama.",
      bandOptions: {
        framework: "Pita 80%: Framework",
        custom: "Pita 80%: Custom",
        none: "Tanpa pita",
      },
      actualLabel: "Aktual",
      forecastFootnotes: [
        "Hybrid Fusion menggabungkan prediksi AutoTheta dan LightGBM menggunakan bobot simplex (1,4% Framework + 98,6% Custom) yang dioptimasi murni di validation split via SLSQP.",
        "Hybrid Residual melatih LightGBM pada residual expanding out-of-fold AutoTheta di dalam train split. Penurunan RMSE (13,16 → 12,97) disertai kenaikan MAE (5,832) mengonfirmasi risiko overfitting residual.",
      ],
      leakageTitle: "6 gerbang anti-leakage terverifikasi otomatis (tests/leakage/)",
      leakageIntro:
        "Seluruh 23 test (unit, data, leakage, integration) berjalan di GitHub Actions CI setiap kali kode berubah.",
      leakageItems: [
        {
          title: "1. Split kronologis ketat",
          body: "Batas train_end < val_start < val_end < test_start tanpa random shuffle.",
        },
        {
          title: "2. Scaler train-only",
          body: "CausalScaler hanya di-fit pada split train; mutasi data test 10.000× tidak mengubah mean/std.",
        },
        {
          title: "3. Imputasi kausal murni",
          body: "Hanya forward-fill maksimal 3 langkah (ffill) dengan flag was_imputed; bfill dilarang.",
        },
        {
          title: "4. Future-mutation invariance",
          body: "Mengacak nilai t > origin terbukti tidak mengubah satu bit pun fitur lag/rolling pada t ≤ origin.",
        },
        {
          title: "5. Cuaca kausal (available_at)",
          body: "Fitur hujan/suhu hanya digabung jika available_at ≤ observed_at agar cuaca masa depan tidak bocor.",
        },
        {
          title: "6. Hybrid OOF & Validation-only",
          body: "Residual dihitung out-of-fold secara kronologis; bobot ensemble dioptimasi murni di split validasi.",
        },
      ],
      reproTitle: "Cara reproduksi penuh dari terminal",
      reproBody:
        "Seluruh hasil benchmark dan bundel JSON situs statis ini dapat direproduksi persis sama dengan perintah berikut:",
      limitsTitle: "Batasan riset yang didokumentasikan secara terbuka",
      limits: [
        "Dataset 5-menit PEMS-BAY berasal dari California — validasi jalan Jakarta menuntut akumulasi koleksi live lokal.",
        "Kuota gratis TomTom (2.500 req/hari) membatasi polling 5-menit simultan maksimal 8 ruas (2.304 req/hari).",
        "Model GNN berat (LibCity DCRNN/STGCN) diekspor lewat LibCityExporter untuk dijalankan di desktop GPU RTX 4060 Ti, tidak dipaksa ke CPU Mac.",
      ],
    },
  },

  en: {
    nav: {
      storyMode: "Story",
      techMode: "Technical",
      github: "GitHub",
      slideOf: "of",
      prev: "Back",
      next: "Next",
      skipToTech: "Skip to technical",
      backToStory: "Back to story mode",
      replayStory: "Replay story",
      keyboardHint: "Use ← → arrow keys",
    },
    story: {
      slide1: {
        kicker: "FlowCast · Project Story",
        headline: "Ever get stuck in sudden traffic out of nowhere?",
        analogy:
          "Ten minutes ago the road was wide open, and suddenly everything grinds to a crawl while your ETA slips further behind. Most basic forecasts only react to current speed instead of reading the rush-hour shifts building ahead.",
        point:
          "FlowCast tests three ways to forecast road speed 15 minutes to 2 hours ahead: a ready-made framework, a custom model built from scratch, and a hybrid that embeds our custom model inside the framework — all evaluated under identical data and rules.",
        lanes: [
          "Framework · AutoTheta",
          "Custom · LightGBM",
          "Hybrid · Fusion",
        ],
      },
      slide2: {
        kicker: "Chapter 01 · Real Road Data",
        headline: "Built on real highway sensors, never synthetic numbers.",
        analogy:
          "For a fair comparison, none of the models are tested on made-up traffic simulations. We run the benchmark on real 5-minute highway speed readings, while mapping thousands of real Jakarta road segments and preparing live collectors for local use.",
        stat1Label: "Real 5-minute speed readings",
        stat1Sub: "12 real highway loop sensors (PEMS-BAY) recorded continuously for 14 days",
        stat2Label: "Mapped Jakarta road segments",
        stat2Sub: "Zenodo research archive (206M observations) + live Open-Meteo weather",
        stat3Label: "Live Jakarta collectors ready",
        stat3Sub: "Official TomTom (2,500 free req/day) and HERE v7 adapters",
        honestyNote:
          "To be fully transparent: the benchmark scores here come from PEMS-BAY 5-minute sensor readings because open Jakarta archives are aggregated into daily time blocks. We never claim these numbers as Jakarta accuracy until live local data accumulates.",
      },
      slide3: {
        kicker: "Chapter 02 · Fair Evaluation Rules",
        headline: "No model is allowed to see future road conditions.",
        analogy:
          "The easiest way to get misleading traffic results is shuffling past and future hours together. Accuracy looks great on paper, then falls apart in real use. FlowCast locks the timeline strictly from start to finish.",
        trainLabel: "70% Training (Train)",
        valLabel: "15% Tuning (Val)",
        testLabel: "15% Final Test (Test)",
        rules: [
          "Strict time order — the first 70% trains the models, the next 15% tunes settings, and the final 15% is held back strictly for final evaluation.",
          "Hybrid ensemble weights are tuned only on the 15% validation slice and never touch the final test days.",
          "Any weather reading or road speed not yet available at forecast time is automatically blocked.",
        ],
      },
      slide4: {
        kicker: "Chapter 03 · Three Approaches",
        headline: "Ready-made framework, custom model, or a hybrid of both?",
        analogy:
          "Many projects stop at one model without proving whether custom engineering actually beats an off-the-shelf library. This repository runs all three approaches side-by-side on the exact same pipeline.",
        tracks: [
          {
            key: "framework",
            name: "Framework (AutoTheta)",
            metaphor: "Ready-made system from StatsForecast",
            detail:
              "Fast to deploy with minimal feature work. The drawback is that each road sensor is forecasted on its own without sharing rush-hour patterns across corridors.",
          },
          {
            key: "custom",
            name: "Custom (LightGBM)",
            metaphor: "Custom pipeline built for road patterns",
            detail:
              "We engineered causal features from recent speeds, short-term trends, and commute-hour cycles so one global model learns patterns across every road together.",
          },
          {
            key: "hybrid",
            name: "Hybrid (Framework + Custom)",
            metaphor: "Framework base + embedded custom model",
            detail:
              "Keeps the framework system and embeds our custom model inside it via two methods: weighted blending (Fusion) and learning to patch framework errors (Residual).",
          },
        ],
      },
      slide5: {
        kicker: "Chapter 04 · Benchmark Results",
        headline: "Hybrid Fusion takes #1, while Custom leads on speed and efficiency.",
        winnerSub: "Average miss of just 3.576 km/h — 34.3% more accurate than using the Framework alone.",
        runnerSub: "Pure Custom trails by only 0.004 km/h while responding 2.5× faster at inference.",
        unit: "km/h average error (lower is sharper)",
        barsCaption:
          "Notable finding: a simple hourly average baseline (Historical Mean) beats the AutoTheta framework. A heavier model never wins automatically if it misses daily commute cycles.",
      },
      slide6: {
        kicker: "Chapter 05 · Two Hybrid Strategies",
        headline: "Both are Hybrid, yet how you combine them changes the outcome completely.",
        analogy:
          "It is easy to assume combining a framework with a custom model will always improve accuracy. Tested on real data, one integration strategy climbed to first place while the other dropped to last.",
        fusionTitle: "Hybrid Fusion · Rank #1 (3.576 km/h)",
        fusionBody:
          "The system optimizes blend weights strictly on validation data, landing on 98.64% Custom plus 1.36% Framework. That small anchor trims extreme misses without diluting Custom precision.",
        residualTitle: "Hybrid Residual · Rank #6 (5.832 km/h)",
        residualBody:
          "Here the Custom model specifically predicts how much the Framework will miss. When traffic shifts from weekday rush hour to weekend flow, those residual corrections overshoot (overfit).",
        weightCustom: "Custom weight",
        weightFramework: "Framework weight",
      },
      slide7: {
        kicker: "Chapter 06 · 15 Minutes vs 2 Hours",
        headline: "15 minutes ahead stays close. Two hours out exposes the real gap.",
        analogy:
          "When traffic moves smoothly at 100 km/h right now, conditions 15 minutes later usually look similar. The real test hits one to two hours ahead, right as commute peaks build or congestion breaks out.",
        shortNote: "At +15 minutes, every approach stays close because recent speed readings carry strong momentum.",
        longNote:
          "By +120 minutes, Framework error climbs to 8.84 km/h while Hybrid Fusion and Custom stay steady near 4.17 km/h.",
        axisCaption: "Average error curve (MAE km/h) from +15 minutes out to +120 minutes ahead",
      },
      slide8: {
        kicker: "Chapter 07 · Practical Takeaway",
        headline: "So which approach makes the most sense to use?",
        summary:
          "No single model wins every trade-off. The right pick depends on what matters most in your deployment:",
        picks: [
          {
            scenario: "Lowest point-forecast error",
            choice: "Hybrid Fusion",
            reason: "Achieves the lowest 3.576 km/h average error and holds steady from 15 minutes to 2 hours ahead.",
          },
          {
            scenario: "Fastest speed-to-accuracy ratio",
            choice: "Custom LightGBM",
            reason: "3.580 km/h error (only 0.004 behind) while answering 2.5× faster at 186 ms.",
          },
          {
            scenario: "Quickest setup & widest safety band",
            choice: "Framework AutoTheta",
            reason: "Runs out of the box without feature engineering, capturing 91.1% of real speeds inside its 80% interval.",
          },
        ],
        ctaPrimary: "Take me to the technical deep dive",
        ctaSub:
          "Open the complete technical breakdown: repository code structure, Diebold-Mariano statistical tests, interactive per-sensor forecasts, and anti-leakage checks.",
      },
    },
    tech: {
      eyebrow: "Technical Deep Dive · FlowCast Architecture & Benchmark",
      title: "Complete technical breakdown",
      subtitle:
        "Everything inside the repository with nothing skipped: data pipeline, 4-group benchmark, paired statistical tests, actual-vs-forecast inspector, and reproducibility.",
      sections: {
        architecture: "01 · Repository Architecture & Data",
        benchmark: "02 · Multi-Horizon Benchmark & Statistics",
        forecast: "03 · Per-Sensor Forecast Inspector",
        protocol: "04 · Anti-Leakage, Reproducibility & Limits",
      },
      repoLayers: [
        {
          stage: "1. Ingestion & Adapters",
          module: "src/flowcast/ingestion/",
          summary:
            "Unified TrafficSource protocol covering Zenodo Jakarta GeoPackages (pure Python SQLite+WKB parser), PEMS-BAY CSV (mph × 1.60934 → km/h), Open-Meteo weather, and official TomTom Flow v4 (2,400/day quota guard) & HERE v7 clients with exponential backoff, jitter, Retry-After, and JSONL dead-letter queue.",
        },
        {
          stage: "2. Schemas & Dual Storage",
          module: "src/flowcast/schemas/ · storage/",
          summary:
            "19-field TrafficObservation contract separating observed_at vs collected_at plus source_payload_hash. Persisted to versioned Parquet with SHA-256 manifests and a 14-table SQLAlchemy 2.0 ORM supporting SQLite and PostgreSQL+PostGIS via Docker Compose.",
        },
        {
          stage: "3. Quality & Causal Features",
          module: "validation/ · preprocessing/ · features/ · spatial/",
          summary:
            "Domain-informed validator (valid/suspect/rejected) preserves real 0–5 km/h gridlock rather than dropping outliers blindly. Preprocessing applies bounded causal ffill. NetworkX k=3 Haversine graph powers causal neighbor features and atomic LibCity export (.geo/.rel/.dyna) for RTX 4060 Ti GPU runs.",
        },
        {
          stage: "4. Models, Runner & Serving",
          module: "models/ · evaluation/ · experiments/ · api/",
          summary:
            "Group A (Persistence, HistoricalMean, SeasonalNaive, MovingAverage), Group B (StatsForecast AutoTheta + LibCityExporter), Group C (LightGBM Global + p10/p90 quantiles, optional PyTorch GRU), Group D (Hybrid Fusion & Residual). Evaluated via rolling-origin backtests with Block Bootstrap CI & HAC Diebold-Mariano, served by FastAPI + static GitHub Pages.",
        },
      ],
      dataHonestyTitle: "Data integrity & geographic honesty",
      dataHonestyBody:
        "Phase 0 inspection verified that the Zenodo Indonesia archive (10.5281/zenodo.18650760, 14,549 Jakarta segments, 116,392 rows) is aggregated across 8 daily periods, making it our real spatial segment registry and bottleneck prior. The 5-minute time-series benchmark below runs on PEMS-BAY (10.5281/zenodo.5146275, 48,384 observations, 12 sensors × 14 days) for fair protocol verification, while continuous Jakarta 5-minute speeds collect prospectively via TomTom/HERE locally to respect commercial non-redistribution rules.",
      benchmarkIntro:
        "All 6 experiments execute on identical chronological splits (70% train / 15% val / 15% test, 12 rolling test origins, seed=42) across +15, +30, +60, and +120 minute horizons.",
      horizonCaption:
        "Hover any horizon to inspect exact values; click any model in the legend to isolate its curve.",
      latencyTitle: "Inference cost (p95 latency)",
      latencySub: "Milliseconds per prediction cycle (12 sensors × 24 steps)",
      tableTitle: "Complete metrics & statistical significance (576 paired test points)",
      tableSub:
        "The vs Framework column reports paired MAE difference with Newey-West HAC Diebold-Mariano p-values and 95% moving-block bootstrap confidence intervals.",
      tableHeaders: {
        model: "Model",
        approach: "Group",
        mae: "MAE",
        rmse: "RMSE",
        wape: "WAPE",
        mase: "MASE",
        cov: "80% Cov",
        train: "Train (s)",
        p95: "p95 (ms)",
        vsFw: "vs Framework",
      },
      baseRefLabel: "Base",
      metricsGlossary: [
        {
          term: "MAE (km/h)",
          formula: "mean(|y - ŷ|)",
          desc: "Average absolute speed error in km/h — directly interpretable operationally.",
        },
        {
          term: "RMSE (km/h)",
          formula: "√mean((y - ŷ)²)",
          desc: "Penalizes large misses heavily — highlights breakdowns during sudden jams.",
        },
        {
          term: "WAPE (%)",
          formula: "Σ|y - ŷ| / Σ|y|",
          desc: "Aggregate percentage error that stays safe when actual speed hits 0 km/h.",
        },
        {
          term: "MASE",
          formula: "MAE / MAE_naive_train",
          desc: "Scaled error relative to 1-step naive error computed strictly on training data.",
        },
        {
          term: "80% Coverage",
          formula: "P(p10 ≤ y ≤ p90)",
          desc: "Share of real speeds landing inside the predicted 80% quantile interval.",
        },
        {
          term: "Diebold-Mariano HAC",
          formula: "Newey-West p-val",
          desc: "Paired hypothesis test accounting for autocorrelation across multi-step errors.",
        },
      ],
      forecastTitle: "Per-sensor actual vs forecast inspector",
      forecastIntro:
        "Compare observed sensor speed (dashed) directly against Framework, Custom, Hybrid Fusion, and Hybrid Residual on identical unseen test timestamps.",
      bandOptions: {
        framework: "80% band: Framework",
        custom: "80% band: Custom",
        none: "No band",
      },
      actualLabel: "Actual",
      forecastFootnotes: [
        "Hybrid Fusion blends AutoTheta and LightGBM using simplex weights (1.4% Framework + 98.6% Custom) optimized strictly on the validation split via SLSQP.",
        "Hybrid Residual trains LightGBM on chronological expanding out-of-fold AutoTheta residuals inside train. Lower RMSE (13.16 → 12.97) alongside higher MAE (5.832) demonstrates residual overfitting risk.",
      ],
      leakageTitle: "6 automated anti-leakage gates verified in CI (tests/leakage/)",
      leakageIntro:
        "All 23 tests (unit, data, leakage, integration) execute automatically via GitHub Actions on every push.",
      leakageItems: [
        {
          title: "1. Strict chronological split",
          body: "Enforces train_end < val_start < val_end < test_start with zero random shuffling.",
        },
        {
          title: "2. Train-only scaler",
          body: "CausalScaler fits strictly on training rows; corrupting test values 10,000× leaves parameters unchanged.",
        },
        {
          title: "3. Strictly causal imputation",
          body: "Bounded forward-fill (max 3 steps) with was_imputed flags; backward-fill is forbidden.",
        },
        {
          title: "4. Future-mutation invariance",
          body: "Mutating observations after cutoff leaves all lag, rolling, and neighbor features at t ≤ cutoff bit-identical.",
        },
        {
          title: "5. Forecast-time weather join",
          body: "Weather joins enforce available_at ≤ observed_at so future observed rainfall never leaks.",
        },
        {
          title: "6. OOF residual & validation-only weights",
          body: "Residual models use strictly expanding OOF predictions; ensemble weights never touch test data.",
        },
      ],
      reproTitle: "Reproduce everything from the terminal",
      reproBody:
        "Every metric, table, and static JSON payload powering this site reproduces deterministically with:",
      limitsTitle: "Documented limitations & threats to validity",
      limits: [
        "PEMS-BAY is a California highway benchmark — Jakarta forecasting validation requires prospective local collection.",
        "TomTom's 2,500 free req/day tier caps continuous 5-minute polling at 8 concurrent segments (2,304 req/day).",
        "Heavy spatio-temporal GNNs (LibCity DCRNN/STGCN) export via LibCityExporter for RTX 4060 Ti desktop runs rather than bloating CPU dev installs.",
      ],
    },
  },
};
