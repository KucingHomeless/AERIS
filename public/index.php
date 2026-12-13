<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>Monitoring Lab</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;700;800&display=swap" rel="stylesheet">
    <!--
    Format JSON dari endpoint WiFi: { "suhu": 28.4, "kelembapan": 55, "gas": 120 }
  -->
    <script src="https://cdn.tailwindcss.com/3.4.17"></script>
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"]
                    },
                    colors: {
                        bg: "#e4e8e6",
                        surface: "#f6f7f6",
                        ink: "#17232a",
                        muted: "#5b6a70",
                        line: "#d3d9d7",
                        ok: "#1d7a52",
                        okbg: "#d9eee2",
                        warn: "#8a5d05",
                        warnbg: "#f5e6bd",
                        bad: "#b3322f",
                        badbg: "#f6d7d5",
                    },
                },
            },
        };
    </script>
    <style type="text/tailwindcss">
        @layer base {
      :focus-visible { outline: 3px solid #2f6fed; outline-offset: 2px; }
    }
    @layer components {
      .card { @apply rounded-2xl border border-line bg-white px-4 py-3.5; }
      .card h2 { @apply mb-1.5 text-[13px] font-bold text-muted; }
      .big { @apply text-[34px] font-extrabold leading-[1.1] tracking-tight; }
      .big small { @apply ml-1 text-sm font-medium tracking-normal text-muted; }
      .hint { @apply text-[12.5px] text-muted; }
      .badge { @apply rounded-full px-2.5 py-0.5 text-xs font-bold; }
      .field { @apply mt-2 grid gap-1; }
      .field label { @apply text-[13px] font-medium; }
      .input { @apply w-full rounded-[10px] border border-line bg-white px-3 py-2.5; }
      .btn-p { @apply rounded-xl border border-ink bg-ink p-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50; }
      .btn-s { @apply rounded-xl border border-line p-3 font-bold; }
      .seg-btn { @apply rounded-[9px] py-[9px] text-[13.5px] font-bold text-muted aria-pressed:bg-ink aria-pressed:text-white; }
      .nav-a { @apply -mt-px flex flex-col items-center gap-0.5 border-t-[3px] border-transparent pb-[9px] pt-2.5 text-[11.5px] font-medium text-muted aria-[current=page]:border-ink aria-[current=page]:font-bold aria-[current=page]:text-ink; }
    }
  </style>
</head>

<body class="bg-bg font-sans text-[15px] leading-[1.45] text-ink">
    <div class="mx-auto min-h-dvh max-w-[430px] bg-surface px-4 pt-[env(safe-area-inset-top)] pb-[calc(84px_+_env(safe-area-inset-bottom))]">
        <header class="px-0.5 pb-3.5 pt-[22px]">
            <h1 id="title" class="text-[22px] font-extrabold tracking-tight">Dashboard</h1>
            <p class="text-[13px] text-muted">Monitoring ruang laboratorium</p>
        </header>

        <main>
            <!-- DASHBOARD -->
            <section id="view-dashboard">
                <article class="card flex items-center gap-3">
                    <span id="dot" class="size-3 shrink-0 rounded-full bg-[#9aa5a8]"></span>
                    <div>
                        <strong id="connText" class="block">Menghubungkan…</strong>
                        <small id="connSub" class="text-[12.5px] text-muted">Menunggu data pertama</small>
                    </div>
                    <a href="#pengaturan" class="ml-auto px-1 py-1.5 text-[13px] font-bold">Atur</a>
                </article>

                <div id="alerts" class="mt-3 grid gap-2" aria-live="polite"></div>

                <div class="mt-3 grid grid-cols-2 gap-3 *:flex *:min-h-[132px] *:flex-col *:gap-1">
                    <article id="airCard" class="card">
                        <h2>Kualitas udara</h2>
                        <p id="airWord" class="text-[30px] font-extrabold leading-[1.1] tracking-tight">-</p>
                        <p id="airHint" class="hint"></p>
                        <div class="mt-auto flex gap-1 pt-2" aria-hidden="true">
                            <i class="h-1.5 flex-1 rounded-sm bg-ink/10 data-[on]:bg-current"></i>
                            <i class="h-1.5 flex-1 rounded-sm bg-ink/10 data-[on]:bg-current"></i>
                            <i class="h-1.5 flex-1 rounded-sm bg-ink/10 data-[on]:bg-current"></i>
                        </div>
                    </article>
                    <article class="card">
                        <h2>Gas dan asap</h2>
                        <p class="big"><span id="gasVal">-</span><small>indeks</small></p>
                        <p class="hint">Dibaca sensor MQ-135</p>
                    </article>
                    <article class="card">
                        <h2>Suhu</h2>
                        <p class="big"><span id="tempVal">-</span><small>°C</small></p>
                        <span id="tempBadge" class="badge mt-auto self-start"></span>
                    </article>
                    <article class="card">
                        <h2>Kelembapan</h2>
                        <p class="big"><span id="rhVal">-</span><small>%</small></p>
                        <span id="rhBadge" class="badge mt-auto self-start"></span>
                    </article>
                </div>
            </section>

            <!-- RIWAYAT -->
            <section id="view-riwayat" class="hidden">
                <div id="histList" class="grid gap-3"></div>
            </section>

            <!-- PENGATURAN -->
            <section id="view-pengaturan" class="hidden">
                <form id="setForm" class="grid gap-3">
                    <article class="card">
                        <h2>Konektivitas</h2>
                        <div class="mt-1 grid grid-cols-2 gap-2" aria-live="polite">
                            <div class="rounded-xl border border-line px-3 py-2.5">
                                <div class="flex items-center gap-2"><span id="stWifiDot" class="size-2.5 shrink-0 rounded-full bg-[#9aa5a8]"></span><span class="text-[12.5px] font-bold text-muted">WiFi alat</span></div>
                                <p id="stWifiText" class="mt-1 text-[15px] font-extrabold">Memeriksa…</p>
                                <p id="stWifiSub" class="hint"></p>
                            </div>
                            <div class="rounded-xl border border-line px-3 py-2.5">
                                <div class="flex items-center gap-2"><span id="stBleDot" class="size-2.5 shrink-0 rounded-full bg-[#9aa5a8]"></span><span class="text-[12.5px] font-bold text-muted">Bluetooth</span></div>
                                <p id="stBleText" class="mt-1 text-[15px] font-extrabold">Belum terhubung</p>
                                <p id="stBleSub" class="hint"></p>
                            </div>
                        </div>
                        <div class="mt-2.5 grid grid-cols-2 gap-1 rounded-xl bg-[#eceff0] p-1" role="group" aria-label="Jalur data">
                            <button type="button" class="seg-btn" data-src="wifi" aria-pressed="false">WiFi</button>
                            <button type="button" class="seg-btn" data-src="ble" aria-pressed="false">Bluetooth</button>
                        </div>

                        <div data-p="wifi" class="mt-3.5 hidden">
                            <p class="hint mb-1">ESP32-C3 mengirim data ke server lewat WiFi, lalu website membaca data terbaru dari server. Status WiFi di atas hijau selama data baru masuk dalam 30 detik terakhir.</p>
                            <button type="button" id="wifiTest" class="btn-s mt-2.5 w-full">Uji koneksi</button>
                            <p id="wifiRes" class="mt-2 min-h-[1.4em] text-[13px]" aria-live="polite"></p>
                        </div>

                        <div data-p="ble" class="mt-3.5 hidden">
                            <p class="hint mb-1">Sambungkan langsung ke modul Bluetooth LE di Arduino (HM-10, AT-09, JDY-23, BT05). Selama tersambung, dashboard menampilkan data langsung dari alat. HC-05 dan HC-06 tidak bisa dipakai browser.</p>
                            <div class="my-3.5 flex items-center gap-3">
                                <div class="relative size-12 shrink-0">
                                    <span id="blePing" class="absolute inset-0 hidden animate-ping rounded-full bg-ink/20 motion-reduce:animate-none"></span>
                                    <span id="bleIcon" class="relative grid size-12 place-items-center rounded-full bg-[#eceff0] text-muted transition-colors duration-300 motion-reduce:transition-none">
                                        <svg class="size-6 fill-none stroke-current" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="m7 7 10 10-5 5V2l5 5L7 17" />
                                        </svg>
                                    </span>
                                </div>
                                <div>
                                    <strong id="bleText" class="block">Belum terhubung</strong>
                                    <small id="bleSub" class="text-[12.5px] text-muted"></small>
                                </div>
                            </div>
                            <div class="grid gap-2.5">
                                <button type="button" id="bleBtn" class="btn-p">Hubungkan perangkat</button>
                                <button type="button" id="bleOff" class="btn-s" hidden>Putuskan</button>
                            </div>
                        </div>

                        <div class="field mt-3.5"><label for="interval">Ambil data setiap (detik)</label><input type="number" id="interval" class="input" min="1" max="600"></div>
                    </article>

                    <article class="card">
                        <h2>Batas suhu</h2>
                        <div class="field"><label for="tMax">Peringatan jika di atas (°C)</label><input type="number" id="tMax" class="input" step="0.5" min="0"></div>
                    </article>

                    <article class="card">
                        <h2>Batas kelembapan</h2>
                        <div class="field"><label for="rhMax">Peringatan jika di atas (%)</label><input type="number" id="rhMax" class="input" min="0" max="100"></div>
                    </article>

                    <article class="card">
                        <h2>Batas kualitas udara</h2>
                        <div class="grid grid-cols-2 gap-2.5">
                            <div class="field"><label for="gasMid">Sedang mulai (indeks)</label><input type="number" id="gasMid" class="input" min="0"></div>
                            <div class="field"><label for="gasBad">Buruk mulai (indeks)</label><input type="number" id="gasBad" class="input" min="0"></div>
                        </div>
                    </article>

                    <div class="mt-1 grid gap-2.5">
                        <button type="submit" class="btn-p">Simpan pengaturan</button>
                        <button type="button" id="clearHist" class="btn-s">Hapus riwayat</button>
                    </div>
                </form>
            </section>
        </main>
    </div>

    <div id="toast" role="status" class="pointer-events-none fixed bottom-[calc(92px_+_env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-[13px] text-white opacity-0 transition-opacity duration-200 data-[on]:opacity-100 motion-reduce:transition-none"></div>

    <nav aria-label="Menu utama" class="fixed bottom-0 left-1/2 grid w-full max-w-[430px] -translate-x-1/2 grid-cols-3 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
        <a href="#dashboard" data-v="dashboard" class="nav-a">
            <svg class="size-6 fill-none stroke-current" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 11.5 12 4l9 7.5" />
                <path d="M5.5 10v10h13V10" />
                <path d="M10 20v-5h4v5" />
            </svg>Dashboard
        </a>
        <a href="#riwayat" data-v="riwayat" class="nav-a">
            <svg class="size-6 fill-none stroke-current" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5" />
                <path d="M3.5 4v4.5H8" />
                <path d="M12 7.5V12l3 2" />
            </svg>Riwayat
        </a>
        <a href="#pengaturan" data-v="pengaturan" class="nav-a">
            <svg class="size-6 fill-none stroke-current" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
            </svg>Pengaturan
        </a>
    </nav>

    <script type="module" src="../views/main.js"></script>
</body>

</html>