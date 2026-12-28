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
        kicker: "FlowCast · 2026 Wrapped",
        headline: "Tiga cara menebak macet. Cuma satu yang menang.",
        analogy:
          "Menebak kecepatan jalan 2 jam lagi itu mirip menebak antrean kopi jam 8 pagi. Kamu bisa pakai ramalan instan, meracik rumus sendiri, atau menggabungkan keduanya.",
        point:
          "FlowCast mengadu ketiga cara itu di lintasan yang persis sama — supaya yang menang adalah bukti, bukan asumsi.",
        lanes: [
          "Framework · AutoTheta",
          "Custom · LightGBM",
          "Hybrid · Fusion",
        ],
      },
      slide2: {
        kicker: "Bab 01 · Lintasan Nyata",
        headline: "Bukan angka karangan. Semua data jalan beneran.",
        analogy:
          "Sebelum tanding, semua pelari wajib lari di lintasan yang sama. Kami menguji model di data kecepatan 5-menit nyata, dan menyiapkan peta jalan Jakarta untuk pengumpulan live.",
        stat1Label: "Rekaman kecepatan 5-menit",
        stat1Sub: "12 sensor jalan tol nyata (PEMS-BAY) selama 14 hari penuh",
        stat2Label: "Ruas jalan Jakarta terpetakan",
        stat2Sub: "Arsip riset Zenodo (206 juta observasi) + cuaca Open-Meteo",
        stat3Label: "Kolektor live Jakarta siap pakai",
        stat3Sub: "Adapter resmi TomTom (gratis 2.500 req/hari) & HERE v7",
        honestyNote:
          "Catatan jujur: angka skor di cerita ini memakai data 5-menit PEMS-BAY untuk menguji protokol secara adil, bukan diklaim sebagai akurasi jalan Jakarta sebelum data live Jakarta terkumpul.",
      },
      slide3: {
        kicker: "Bab 02 · Aturan Main",
        headline: "Dilarang mengintip masa depan.",
        analogy:
          "Ibarat ujian sekolah. Model hanya boleh belajar dari soal kemarin, latihan di minggu lalu, lalu diuji di hari ini. Mengintip data besok langsung didiskualifikasi.",
        trainLabel: "70% Belajar (Train)",
        valLabel: "15% Latihan (Val)",
        testLabel: "15% Ujian Asli (Test)",
        rules: [
          "Urutan waktu dikunci — tidak pernah diacak.",
          "Bobot Hybrid hanya diuji di 15% Latihan, haram menyentuh Ujian Asli.",
          "Data hujan masa depan diblokir kalau belum terbit saat prediksi dibuat.",
        ],
      },
      slide4: {
        kicker: "Bab 03 · Tiga Kubu Petarung",
        headline: "Bumbu instan, racikan sendiri, atau campuran keduanya?",
        analogy:
          "Bayangkan memasak di dapur yang sama dengan bahan yang sama. Bedanya cuma cara mengolahnya.",
        tracks: [
          {
            key: "framework",
            name: "Framework (AutoTheta)",
            metaphor: "Seperti bumbu instan siap pakai",
            detail:
              "Tinggal masukkan data ke pustaka StatsForecast. Cepat jadi, tapi tiap jalan ditebak sendirian tanpa lihat pola jalan lain.",
          },
          {
            key: "custom",
            name: "Custom (LightGBM)",
            metaphor: "Seperti meracik bumbu dari nol",
            detail:
              "Buatan sendiri: membaca kecepatan barusan, pola jam berangkat kerja, dan hari libur di semua jalan sekaligus.",
          },
          {
            key: "hybrid",
            name: "Hybrid (Framework + Custom)",
            metaphor: "Kuah instan + selipan racikan sendiri",
            detail:
              "Tetap pakai sistem Framework, lalu diselipkan model Custom lewat 2 cara: dicampur (Fusion) atau menambal error-nya (Residual).",
          },
        ],
      },
      slide5: {
        kicker: "Bab 04 · Hasil Akhir",
        headline: "Hybrid Fusion menang tipis. Custom jadi bintang paling efisien.",
        winnerSub: "Meleset rata-rata cuma 3,576 km/h — 34,3% lebih jitu dari Framework.",
        runnerSub: "Custom murni cuma beda 0,004 km/h, tapi 2,5× lebih cepat saat menjawab.",
        unit: "km/h error (makin kecil makin jitu)",
        barsCaption:
          "Menariknya, Baseline sederhana (rata-rata per jam) justru mengalahkan Framework. Kompleks bukan jaminan menang.",
      },
      slide6: {
        kicker: "Bab 05 · Plot Twist Hybrid",
        headline: "Sama-sama Hybrid, tapi beda cara selip, beda nasib.",
        analogy:
          "Dua mekanik bisa memperbaiki mobil yang sama dengan dua strategi berbeda — yang satu bikin kencang, yang satu malah bikin boros.",
        fusionTitle: "Hybrid Fusion · Menang (#1 · 3,576 km/h)",
        fusionBody:
          "Ibarat diskusi dua orang yang adil. Saat latihan, sistem otomatis membagi porsi suara: 98,6% Custom dan 1,4% Framework. Tebakan jadi paling stabil.",
        residualTitle: "Hybrid Residual · Overfit (#6 · 5,832 km/h)",
        residualBody:
          "Ibarat orang kedua yang cuma disuruh menebak salahnya orang pertama. Saat hari kerja berganti akhir pekan, koreksinya ikut meleset.",
        weightCustom: "Porsi Custom",
        weightFramework: "Porsi Framework",
      },
      slide7: {
        kicker: "Bab 06 · 15 Menit vs 2 Jam",
        headline: "Menebak 15 menit itu gampang. 2 jam baru ketahuan aslinya.",
        analogy:
          "Kalau sekarang lancar, 15 menit lagi kemungkinan besar masih lancar. Tapi 2 jam lagi sudah masuk jam pulang kantor — di sinilah model yang paham pola jam menang telak.",
        shortNote: "Di +15 menit, semua model masih berdekatan.",
        longNote:
          "Di +120 menit, Framework melonjak error-nya, sementara Hybrid Fusion & Custom tetap tenang.",
        axisCaption: "Kurva error (MAE km/h) dari +15 menit sampai +120 menit ke depan",
      },
      slide8: {
        kicker: "Bab 07 · Kesimpulan",
        headline: "Jadi, kamu harus pilih yang mana?",
        summary:
          "Tidak ada satu model ajaib untuk semua kondisi. Pilih sesuai kebutuhan di lapangan:",
        picks: [
          {
            scenario: "Kejar akurasi paling tinggi",
            choice: "Hybrid Fusion",
            reason: "Error terendah 3,576 km/h dan paling stabil di semua horizon.",
          },
          {
            scenario: "Butuh cepat + nyaris sama akurat",
            choice: "Custom LightGBM",
            reason: "Error 3,580 km/h (beda 0,004) tapi 2,5× lebih cepat di 186 ms.",
          },
          {
            scenario: "Butuh batas aman paling lebar",
            choice: "Framework AutoTheta",
            reason: "Setup instan dan 91,1% kecepatan nyata masuk rentang prediksinya.",
          },
        ],
        ctaPrimary: "Aku mau lebih paham teknisnya",
        ctaSub:
          "Buka arsitektur kode lengkap, uji statistik Diebold-Mariano, bedah grafik prediksi per sensor, dan protokol anti-leakage.",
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
        kicker: "FlowCast · 2026 Wrapped",
        headline: "Three ways to predict traffic. Only one wins.",
        analogy:
          "Guessing highway speed two hours from now is like predicting the 8 AM coffee line. You can trust a ready-made tool, build your own formula, or blend both.",
        point:
          "FlowCast puts all three head-to-head on the exact same road data — letting evidence pick the winner, not hype.",
        lanes: [
          "Framework · AutoTheta",
          "Custom · LightGBM",
          "Hybrid · Fusion",
        ],
      },
      slide2: {
        kicker: "Chapter 01 · Real Roads Only",
        headline: "Zero fake numbers. Built on real traffic sensors.",
        analogy:
          "Before a race begins, every runner needs the exact same track. We benchmark on real 5-minute highway speeds while mapping real Jakarta corridors for live collection.",
        stat1Label: "Real 5-minute speed readings",
        stat1Sub: "12 real highway loop sensors (PEMS-BAY) across 14 continuous days",
        stat2Label: "Mapped Jakarta road segments",
        stat2Sub: "Zenodo archive (206M observations) + live Open-Meteo weather",
        stat3Label: "Live Jakarta collectors ready",
        stat3Sub: "Official TomTom (2,500 free req/day) & HERE v7 adapters",
        honestyNote:
          "Honest boundary: the benchmark scores in this story come from PEMS-BAY 5-minute sensor data to validate fairness, not claimed as Jakarta accuracy until live Jakarta data accumulates.",
      },
      slide3: {
        kicker: "Chapter 02 · Fair Rules",
        headline: "No peeking into tomorrow.",
        analogy:
          "Just like an exam: models study past days, practice on last week, and take the final test on unseen future hours. Looking ahead is strictly blocked.",
        trainLabel: "70% Study (Train)",
        valLabel: "15% Practice (Val)",
        testLabel: "15% Final Exam (Test)",
        rules: [
          "Strict chronological order — timestamps are never shuffled.",
          "Hybrid weights tune only on the 15% Practice split, never the Final Exam.",
          "Future rainfall is blocked unless published before forecast time.",
        ],
      },
      slide4: {
        kicker: "Chapter 03 · Three Contenders",
        headline: "Ready-made kit, homegrown recipe, or a blend of both?",
        analogy:
          "Same kitchen, same ingredients — the only difference is how each model cooks the forecast.",
        tracks: [
          {
            key: "framework",
            name: "Framework (AutoTheta)",
            metaphor: "Like a ready-made spice pack",
            detail:
              "Drop data straight into StatsForecast. Fast to launch, but predicts each road alone without seeing cross-road patterns.",
          },
          {
            key: "custom",
            name: "Custom (LightGBM)",
            metaphor: "Like cooking from scratch",
            detail:
              "Project-owned pipeline: reads recent speeds, rolling volatility, and rush-hour cycles across every road together.",
          },
          {
            key: "hybrid",
            name: "Hybrid (Framework + Custom)",
            metaphor: "Framework base + Custom embedded",
            detail:
              "Keeps the Framework system and slips our Custom model inside via two tests: Fusion (weighted blend) and Residual (patching errors).",
          },
        ],
      },
      slide5: {
        kicker: "Chapter 04 · The Verdict",
        headline: "Hybrid Fusion takes #1. Custom is the speed champion.",
        winnerSub: "Average miss of just 3.576 km/h — 34.3% sharper than pure Framework.",
        runnerSub: "Pure Custom trails by only 0.004 km/h while running 2.5× faster.",
        unit: "km/h error (lower is sharper)",
        barsCaption:
          "Surprise twist: a simple hourly average baseline beats the Framework. Complexity never guarantees a win.",
      },
      slide6: {
        kicker: "Chapter 05 · The Hybrid Twist",
        headline: "Both are Hybrid. How you wire them changes everything.",
        analogy:
          "Two mechanics can tune the same engine in two ways — one makes it steadier, the other over-corrects.",
        fusionTitle: "Hybrid Fusion · Winner (#1 · 3.576 km/h)",
        fusionBody:
          "Like two teammates splitting votes fairly. On validation data, the system learns 98.6% Custom + 1.4% Framework — steadying predictions.",
        residualTitle: "Hybrid Residual · Overfits (#6 · 5.832 km/h)",
        residualBody:
          "Like a second person only guessing the first person's mistakes. When weekday traffic shifts to weekend, the corrections overshoot.",
        weightCustom: "Custom weight",
        weightFramework: "Framework weight",
      },
      slide7: {
        kicker: "Chapter 06 · 15 Min vs 2 Hours",
        headline: "15 minutes ahead is easy. 2 hours separates the field.",
        analogy:
          "If traffic flows now, it probably flows 15 minutes later. Two hours later hits rush hour — where pattern-aware models pull far ahead.",
        shortNote: "At +15 min, nearly every approach stays close together.",
        longNote:
          "By +120 min, Framework error climbs steeply while Hybrid Fusion and Custom stay composed.",
        axisCaption: "Error curve (MAE km/h) from +15 minutes out to +120 minutes",
      },
      slide8: {
        kicker: "Chapter 07 · The Takeaway",
        headline: "So which one should you pick?",
        summary: "No single winner fits every trade-off. Match the tool to your goal:",
        picks: [
          {
            scenario: "Chasing lowest point error",
            choice: "Hybrid Fusion",
            reason: "Best overall 3.576 km/h MAE and steadier across all four horizons.",
          },
          {
            scenario: "Best speed-to-accuracy balance",
            choice: "Custom LightGBM",
            reason: "3.580 km/h MAE (0.004 behind) at 2.5× faster inference (186 ms).",
          },
          {
            scenario: "Widest safety margin with zero setup",
            choice: "Framework AutoTheta",
            reason: "Out-of-the-box setup with 91.1% real speeds inside its 80% band.",
          },
        ],
        ctaPrimary: "Take me to the technical deep dive",
        ctaSub:
          "Explore full repo architecture, Diebold-Mariano statistical tests, interactive per-sensor forecast overlays, and anti-leakage verification.",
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
