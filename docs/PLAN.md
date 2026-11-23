# Rencana Implementasi — Dashboard Web Pakan Ikan Otomatis

> Dokumen ini adalah peta jalan teknis berdasarkan PRD v1.0.
> Setiap fase harus diselesaikan dan diverifikasi sebelum lanjut ke fase berikutnya.

---

## Ringkasan Fase

| Fase | Nama | Estimasi | Deliverable Utama |
|------|------|----------|-------------------|
| 1 | Fondasi Proyek | — | Scaffold, tokens, tema, shell responsif, navigasi, komponen dasar |
| 2 | Autentikasi & Lapisan Data | — | Firebase Auth, login, hooks data, Connect/Disconnect, mode simulasi |
| 3 | Halaman Ringkasan | — | Gauge, kartu status, banner persetujuan valve |
| 4 | Halaman Sensor | — | Grafik tren interaktif pH & suhu |
| 5 | Halaman Pakan, Jadwal, Valve | — | Seluruh kontrol & mekanisme perintah/hasil |
| 6 | Halaman Pengaturan & Riwayat | — | Semua konfigurasi, kalibrasi, log aktivitas |
| 7 | Polish: Animasi, Aksesibilitas, Performa | — | Semua animasi PRD, PWA, Lighthouse target |
| 8 | Dokumentasi & Deployment | — | Deploy Vercel, README, pengujian akhir |

---

## Fase 1 — Fondasi Proyek

### Tujuan
Membangun kerangka proyek dari nol dengan sistem desain lengkap, navigasi responsif, dan komponen UI dasar yang akan dipakai seluruh halaman.

### 1.1 Scaffold & Tooling

- [ ] Inisialisasi proyek: `npm create vite@latest` → React + TypeScript
- [ ] Install dependensi inti:
  - `tailwindcss`, `postcss`, `autoprefixer`
  - `framer-motion`
  - `firebase` (web SDK modular)
  - `zustand`
  - `lucide-react`
  - `@fontsource/geist-sans`, `@fontsource/geist-mono`
  - `react-router-dom`
- [ ] Konfigurasi TypeScript strict (`strict: true`, `noUncheckedIndexedAccess: true`)
- [ ] Konfigurasi ESLint + Prettier (tanpa komentar di kode)
- [ ] Buat `.env.example` dengan variabel `VITE_FIREBASE_*`
- [ ] Buat `vercel.json` dengan SPA rewrite
- [ ] Buat `.gitignore` (node_modules, dist, .env)

### 1.2 Struktur Folder

```
/
├─ src/
│  ├─ app/            → Shell, Router, Providers (tema, auth, data)
│  ├─ components/     → Button, Card, Badge, Gauge, Chart, Toast, Switch,
│  │                    Segmented, NumberInput, TimeInput, Dialog, Skeleton,
│  │                    Tooltip, EmptyState, LogTable, ProgressBar, Stepper
│  ├─ features/       → ringkasan/, sensor/, pakan/, jadwal/, valve/,
│  │                    pengaturan/, riwayat/, login/
│  ├─ lib/            → firebase.ts, commands.ts, validation.ts, format.ts,
│  │                    simulation.ts, constants.ts
│  ├─ hooks/          → useStatus.ts, useConfig.ts, useHistory.ts, useLog.ts,
│  │                    useCommand.ts, usePresence.ts, useTheme.ts, useClock.ts
│  ├─ stores/         → themeStore.ts, authStore.ts
│  ├─ types/          → database.ts, commands.ts, theme.ts
│  ├─ styles/         → tokens.css, global.css
│  └─ main.tsx
├─ public/
│  ├─ manifest.json
│  └─ icons/
├─ docs/
│  ├─ PLAN.md
│  ├─ DECISIONS.md
│  └─ FIREBASE.md
├─ .env.example
├─ vercel.json
└─ README.md
```

### 1.3 Sistem Desain — Tokens CSS

- [ ] Definisikan CSS variables untuk dua tema (terang & gelap):
  - Warna: `--bg`, `--surface`, `--surface-2`, `--border`, `--text`, `--text-muted`, `--accent`, `--accent-contrast`, `--ok`, `--warn`, `--bad`, `--ok-soft`, `--warn-soft`, `--bad-soft`
  - Radius: `--radius-sm`, `--radius-md`, `--radius-lg`
  - Spasi: `--space-1` s/d `--space-8`
  - Shadow: `--shadow-1`, `--shadow-2`
  - Font: `--font-sans` (Geist Sans), `--font-mono` (Geist Mono)
  - Animasi: `--ease-out`, `--dur-fast` (150ms), `--dur-base` (300ms), `--dur-slow` (400ms)
- [ ] Palet netral kebiruan-abu (bukan hitam pekat di mode gelap)
- [ ] Aksen default teal/aqua
- [ ] 6 varian aksen (teal, biru, hijau, oranye, magenta, abu) sebagai class override
- [ ] Kontras WCAG AA di kedua tema

### 1.4 Font

- [ ] Bundle Geist Sans & Geist Mono via Fontsource
- [ ] Angka memakai `font-variant-numeric: tabular-nums`

### 1.5 Tema & Kustomisasi (Zustand + localStorage)

- [ ] Store: `theme` (terang/gelap/otomatis), `accent`, `size` (kecil/normal/besar), `animationLevel` (penuh/hemat/mati)
- [ ] Terapkan sebelum render pertama (baca localStorage di `<script>` di `index.html` atau modul awal) untuk menghindari flash
- [ ] Hormati `prefers-reduced-motion`
- [ ] Shortcut tema di header (ikon matahari/bulan)
- [ ] Ukuran mengubah `font-size` root dan tinggi kontrol

### 1.6 Shell & Navigasi Responsif

- [ ] Layout utama: Header + Area konten + Navigasi
- [ ] Header seragam: judul halaman (kiri), Connect/Disconnect badge + jam WIB + toggle tema (kanan)
- [ ] Navigasi 7 item: Ringkasan, Sensor, Pakan, Jadwal, Valve, Pengaturan, Riwayat
- [ ] Breakpoints:
  - `< 640px` (HP): bottom bar 5 item + "Lainnya", atau 7 ikon bila muat
  - `640–1023px` (tablet): icon rail kiri
  - `≥ 1024px` (PC): sidebar kiri dengan label
- [ ] Routing SPA dengan `react-router-dom`
- [ ] Fade + geser transisi halaman (Framer Motion `AnimatePresence`)
- [ ] Safe-area support (notch, gesture bar)

### 1.7 Komponen UI Dasar (Fase 1 — Kerangka)

- [ ] **Button**: varian utama/sekunder/bahaya/hantu; state normal/hover/tekan/memuat/nonaktif
- [ ] **Card**: kontainer konten standar
- [ ] **Badge**: status Connect/Disconnect, Normal/Peringatan/Alarm
- [ ] **Switch**: toggle on/off
- [ ] **Skeleton**: loading placeholder
- [ ] **Toast**: notifikasi masuk dari tepi, auto-dismiss, swipe-to-dismiss
- [ ] **Dialog**: konfirmasi aksi berbahaya
- [ ] **Tooltip / Info Icon**: penjelasan tersembunyi di balik ikon ℹ

### Deliverable Fase 1
✅ Aplikasi berjalan di `localhost` dengan 7 halaman kosong, navigasi responsif, tema terang/gelap/otomatis berfungsi, kustomisasi tersimpan, dan komponen dasar siap pakai.

---

## Fase 2 — Autentikasi & Lapisan Data

### Tujuan
Menyambungkan Firebase, mengimplementasikan login, dan membangun seluruh hooks data real-time termasuk mekanisme Connect/Disconnect dan mode simulasi.

### 2.1 Konfigurasi Firebase

- [ ] Setup `lib/firebase.ts`: inisialisasi app dari env variables
- [ ] Firebase Auth (email/password)
- [ ] Firebase Realtime Database (listener)
- [ ] Definisikan tipe TypeScript untuk seluruh skema DB (`types/database.ts`)

### 2.2 Halaman Login

- [ ] UI minimalis: logo/nama, input email, input password, tombol Masuk
- [ ] Pesan error singkat: "Email atau kata sandi salah"
- [ ] Redirect ke Ringkasan setelah login
- [ ] Protected routes: redirect ke Login jika belum autentikasi
- [ ] Tanpa teks promosi atau pendaftaran publik

### 2.3 Hooks Data Real-time

- [ ] `useStatus()` — listener `/devices/main/status`, dengan nilai default aman untuk setiap field
- [ ] `useConfig()` — listener `/devices/main/config/settings` dan `/config/schedule`
- [ ] `useHistory()` — `limitToLast(360)` dari `/devices/main/history`
- [ ] `useLog()` — `limitToLast(40)` dari `/devices/main/log`
- [ ] `usePresence()` — hitung Connect/Disconnect dari `lastSeen` + `.info/serverTimeOffset`, threshold 15 detik
- [ ] `useClock()` — jam WIB dari `status.epoch` + offset +7 jam, tick setiap detik di client

### 2.4 Mekanisme Perintah

- [ ] `useCommand()` hook / `lib/commands.ts`:
  - Push ke `/devices/main/commands/{commandId}` dengan `createdAt: serverTimestamp`
  - Listener pada `/devices/main/results/{commandId}`
  - Timeout 8 detik → "Perangkat tidak merespons"
  - Hapus command & result node setelah selesai
  - Toast sukses/gagal sesuai kamus teks (Bagian 9.10 PRD)
- [ ] Tombol nonaktif saat Disconnect (perintah tidak boleh dikirim)

### 2.5 Connect/Disconnect

- [ ] Badge di header: titik hijau berdenyut saat Connect, abu-abu saat Disconnect
- [ ] Saat Disconnect:
  - Semua nilai di layar diredupkan (opacity)
  - Semua tombol aksi nonaktif
  - Animasi live dihentikan
  - Tampilkan jam terakhir terhubung (satu baris kecil, misal "12:03:15")

### 2.6 Mode Simulasi

- [ ] Flag environment `VITE_SIMULATION=true`
- [ ] `lib/simulation.ts`: menghasilkan data tiruan untuk status, history, log
- [ ] Skenario simulasi: normal, insiden pH rendah, persetujuan valve aktif, pakan berjalan, Disconnect
- [ ] Data tiruan mengikuti kontrak skema persis

### 2.7 Validasi

- [ ] `lib/validation.ts`: semua rentang dari tabel Bagian 5.3 PRD
- [ ] Jarak jadwal minimal 20 menit
- [ ] Fungsi validasi reusable untuk form dan perintah

### Deliverable Fase 2
✅ Login berfungsi, data dari Firebase (atau simulasi) tampil real-time, Connect/Disconnect akurat, perintah bisa dikirim dan hasilnya tampil sebagai toast.

---

## Fase 3 — Halaman Ringkasan

### Tujuan
Membangun halaman utama yang menampilkan seluruh status perangkat secara ringkas dan visual.

### 3.1 Banner Persetujuan Valve

- [ ] Muncul **hanya** bila `appr = 1` DAN `incident = true` DAN `valve = 0`
- [ ] Isi: nilai yang melanggar (misal "pH 5.8"), hitung mundur `appr_left`, tombol **Buka** dan **Batal**
- [ ] Animasi: masuk dengan geser dari atas, hitung mundur melingkar/bar, getar halus sekali
- [ ] Juga tampil di halaman lain sebagai pita tipis di atas konten saat aktif
- [ ] Tombol Buka → perintah `valve_on` dengan `appr_id` terbaru
- [ ] Tombol Batal → perintah `valve_cancel`

### 3.2 Gauge pH & Suhu

- [ ] Dua gauge setengah lingkaran besar
- [ ] Pita rentang normal (`ph_min`..`ph_max`, `t_min`..`t_max`)
- [ ] Angka besar di tengah gauge
- [ ] Badge status: Normal / Rendah / Tinggi / Asam / Basa / "—" (sensor tidak valid)
- [ ] Jarum bergerak dengan gerak pegas (spring animation)
- [ ] Busur rentang normal tergambar saat masuk layar
- [ ] Warna jarum berubah halus sesuai status

### 3.3 Kartu Status Ringkas

- [ ] **Pakan**: tahap saat ini (Siaga/Mengisi/Stabil/Menyalurkan/Selesai) + waktu pakan terakhir
- [ ] **Berat**: angka gram (dengan handling khusus saat tahap Isi — bar tak tentu)
- [ ] **Valve**: Terbuka / Tertutup (dengan ikon)
- [ ] **Sistem**: ikon dan warna sesuai `sys_level` (1=Normal, 2=Peringatan, 3=Alarm)
  - Petakan `sys_level` ke label pendek di web, **jangan** tampilkan `sys_text` mentah

### 3.4 Yang Tidak Boleh Ada di Ringkasan

- ❌ Tulisan ESP32, nama Wi-Fi, IP, mDNS
- ❌ Uptime, status koneksi Wi-Fi terpisah
- ❌ Pesan "tidak dapat terhubung" (cukup badge Disconnect)
- ❌ Kartu "Waktu" terpisah (jam sudah di header)
- ❌ Keterangan "load cell simulasi"

### Deliverable Fase 3
✅ Halaman Ringkasan lengkap dengan gauge animasi, kartu status, dan banner persetujuan valve.

---

## Fase 4 — Halaman Sensor

### Tujuan
Membangun halaman grafik tren interaktif untuk pH dan suhu.

### 4.1 Komponen Chart

- [ ] Komponen grafik garis berbasis Canvas atau SVG
- [ ] 360 titik data (~12 jam, interval 120 detik)
- [ ] Area hijau rentang normal, garis batas putus-putus
- [ ] Celah pada garis bila data `null`
- [ ] Crosshair + tooltip saat disentuh/di-hover (waktu + nilai)
- [ ] Responsif: ukuran menyesuaikan kontainer (ResizeObserver)
- [ ] Tajam di layar retina

### 4.2 Panel Suhu & pH

- [ ] Tiap panel: nilai saat ini (besar), badge status, grafik
- [ ] Label sumbu X: hitung mundur dari sampel terbaru, jam WIB bila `epoch > 0`
- [ ] Legenda kecil satu baris (misal "area hijau = normal") atau ikon info

### 4.3 Animasi Grafik

- [ ] Garis tergambar dari kiri saat halaman dibuka
- [ ] Area normal ber-fade
- [ ] Crosshair mengikuti jari/kursor dengan halus
- [ ] Data baru masuk dengan transisi halus

### Deliverable Fase 4
✅ Halaman Sensor dengan dua grafik tren interaktif, real-time, dan responsif.

---

## Fase 5 — Halaman Pakan, Jadwal, Valve

### Tujuan
Membangun seluruh halaman kontrol perangkat dengan mekanisme perintah dan umpan balik.

### 5.1 Halaman Pakan

- [ ] Empat kartu: **Berat** (g), **Target** (g), **Tahap**, **Terakhir** (waktu)
- [ ] Stepper 4 langkah visual: Isi → Stabil → Salur → Selesai
  - Pemetaan: `ISI`=1, `STABIL`=2, `BUKA2`+`LEMBAR`=3, `SELESAI`=4
  - Garis progres mengisi antar langkah
  - Langkah aktif berdenyut halus
  - Langkah selesai → centang
  - Sisa detik penyaluran (`extra`) tampil sebagai hitung mundur pada langkah 3
- [ ] Input gram (1–1000) dengan stepper +/- dan chip cepat (50, 100, 200, 500)
- [ ] Tombol utama **Mulai** → perintah `feed`
- [ ] Tombol sekunder **Tare** → perintah `tare`
- [ ] Nonaktif saat `feed_busy = true` atau Disconnect
- [ ] Saat tahap Isi: bar tak tentu (indeterminate) alih-alih angka 0

### 5.2 Halaman Jadwal

- [ ] Hitung mundur besar ke jadwal aktif berikutnya (`HH:MM:SS`) + jam & gram
- [ ] "—" bila tidak ada jadwal aktif atau jam belum sinkron
- [ ] Dua kartu: Jadwal 1 (pagi) & Jadwal 2 (sore)
  - Input jam (TimeInput)
  - Input gram (NumberInput)
  - Switch aktif
- [ ] Tombol **Simpan** → perintah `schedule` (aktif hanya bila ada perubahan)
- [ ] Validasi jarak minimal 20 menit (pesan di bawah input)
- [ ] Formulir tidak tertimpa pembaruan data saat sedang diedit (lacak "dirty" state)

### 5.3 Halaman Valve

- [ ] Kartu status besar + ikon valve beranimasi (rotasi tuas buka/tutup)
- [ ] Dua bar progres:
  - **Durasi terbuka**: `valve_s` dari `valve_max_s`
  - **Stabil**: `stable_s` dari `stab_need` (hanya saat `incident`)
- [ ] Tombol **Tutup Sekarang** (bahaya, aktif hanya saat valve terbuka, dialog konfirmasi)
  → perintah `valve_off`
- [ ] Tombol **Bisukan Alarm** (aktif hanya saat `incident` && !`muted`)
  → perintah `mute`
- [ ] Ikon info untuk penjelasan singkat (tidak ada paragraf)

### 5.4 Komponen Tambahan Fase Ini

- [ ] **NumberInput** dengan stepper +/- dan props min/max/step
- [ ] **TimeInput** untuk format HH:MM
- [ ] **ProgressBar** dengan label dan animasi fill
- [ ] **Stepper** 4 langkah visual
- [ ] **SegmentedControl** (bila diperlukan)

### Deliverable Fase 5
✅ Halaman Pakan, Jadwal, dan Valve berfungsi penuh dengan perintah, validasi, dan umpan balik.

---

## Fase 6 — Halaman Pengaturan & Riwayat

### Tujuan
Menyelesaikan semua halaman konfigurasi dan log aktivitas.

### 6.1 Halaman Pengaturan

#### 6.1.1 Tampilan
- [ ] Tema: Terang / Gelap / Otomatis (segmented control)
- [ ] Warna aksen: 6 swatch (teal, biru, hijau, oranye, magenta, abu)
- [ ] Ukuran: Kecil / Normal / Besar
- [ ] Animasi: Penuh / Hemat / Mati

#### 6.1.2 Batas Air
- [ ] pH: min, max, histeresis (rentang 0–14, 0–2)
- [ ] Suhu: min, max, histeresis (rentang -5–60, 0–5)
- [ ] Tombol Simpan per bagian (aktif hanya bila ada perubahan)
- [ ] Validasi: `min < max`, rentang sesuai tabel PRD
- [ ] Perintah `settings`

#### 6.1.3 Valve & Alarm
- [ ] Waktu stabil (1–600 dtk)
- [ ] Batas waktu valve (1–40 menit)
- [ ] Masa berlaku persetujuan (1–120 menit)
- [ ] Tunda peringatan (0–600 dtk)
- [ ] Bunyi ulang setelah dibisukan (1–720 menit)
- [ ] Switch buzzer
- [ ] Perintah `settings`

#### 6.1.4 Kalibrasi pH
- [ ] Tegangan saat ini (live dari `ph_v`)
- [ ] Dua input buffer (default 7.00 dan 4.00)
- [ ] Tombol **Titik 1**, **Titik 2** → perintah `cal` dengan `point` dan `ph`
- [ ] Tombol **Reset** → dialog konfirmasi → perintah `cal` dengan `reset: 1`
- [ ] Hasil kalibrasi (slope & offset) tampil setelah sukses
- [ ] Langkah kalibrasi tersembunyi di ikon info

#### 6.1.5 Perangkat
- [ ] Alamat IP (satu-satunya tempat IP ditampilkan)
- [ ] Opsional: nama jaringan, uptime

#### 6.1.6 Akun
- [ ] Tombol **Keluar** → Firebase signOut → redirect ke Login

### 6.2 Halaman Riwayat

- [ ] Daftar log 40 entri terbaru (terbaru di atas)
- [ ] Kolom: waktu (`dd/MM HH:mm:ss`) dan pesan
- [ ] Jika `e = 0` tampilkan "—" di kolom waktu
- [ ] Entri baru masuk dengan animasi highlight
- [ ] Real-time dari Firebase (tanpa tombol reload)
- [ ] Empty state satu baris bila belum ada data

### Deliverable Fase 6
✅ Seluruh 7 halaman fitur lengkap dan berfungsi.

---

## Fase 7 — Polish: Animasi, Aksesibilitas, Performa

### Tujuan
Menyempurnakan pengalaman pengguna dan memenuhi semua kriteria penerimaan non-fungsional.

### 7.1 Animasi (PRD Bagian 8)

- [ ] Pergantian halaman: fade + geser tipis (8–12px), stagger konten
- [ ] Angka sensor: tween halus ke nilai baru (counter animation)
- [ ] Gauge: spring animation jarum, busur tergambar, warna berubah halus
- [ ] Grafik: garis tergambar dari kiri, crosshair, area ber-fade
- [ ] Connect/Disconnect: titik berdenyut, transisi redup
- [ ] Tombol: umpan balik tekan (skala kecil), loading spinner, centang sukses
- [ ] Stepper pakan: garis progres, denyut langkah aktif, centang selesai
- [ ] Valve: animasi ikon buka/tutup (rotasi tuas)
- [ ] Banner persetujuan: geser dari atas, hitung mundur, getar halus
- [ ] Toast: masuk dari tepi, auto-dismiss, swipe-to-dismiss
- [ ] Log: entri baru highlight singkat
- [ ] Loading: skeleton, bukan spinner
- [ ] Ganti tema: transisi warna halus ≤ 250ms
- [ ] Semua animasi hormati pengaturan level animasi dan `prefers-reduced-motion`

### 7.2 Aksesibilitas

- [ ] Navigasi keyboard penuh
- [ ] Fokus terlihat (focus-visible ring)
- [ ] Label ARIA pada kontrol ikon
- [ ] Kontras AA di kedua tema (verifikasi)
- [ ] Semantic HTML

### 7.3 Performa

- [ ] Code-splitting per halaman (React.lazy + Suspense)
- [ ] Bundel JS awal sekecil mungkin
- [ ] Target: interaktif < 2 detik di 4G sedang
- [ ] Hanya animasikan `transform` dan `opacity` bila memungkinkan
- [ ] Hentikan animasi saat tab tidak aktif
- [ ] Target 60 fps di HP kelas menengah

### 7.4 PWA (Opsional, Disarankan)

- [ ] `manifest.json` dengan ikon, nama, warna
- [ ] Service worker dasar untuk installability
- [ ] Bisa dipasang di layar utama HP

### 7.5 Ketahanan

- [ ] Aplikasi tidak crash bila field `status` hilang atau `null`
- [ ] Semua pembacaan diberi nilai default aman
- [ ] Reconnect otomatis saat koneksi internet pulih

### Deliverable Fase 7
✅ Aplikasi memenuhi kriteria: Lighthouse Performance ≥ 85, Accessibility ≥ 90, animasi lengkap, PWA installable.

---

## Fase 8 — Dokumentasi & Deployment

### Tujuan
Deploy ke produksi dan dokumentasikan seluruh setup.

### 8.1 Dokumentasi

- [ ] `README.md`:
  - Deskripsi proyek
  - Langkah setup lokal (`npm install`, `.env`, `npm run dev`)
  - Variabel lingkungan
  - Cara deploy ke Vercel
  - Cara menjalankan emulator Firebase
- [ ] `docs/FIREBASE.md`:
  - Kontrak data lengkap untuk firmware
  - Skema database
  - Aturan RTDB
  - Panduan setup Firebase (Auth, RTDB, domain)
- [ ] `docs/DECISIONS.md`:
  - Keputusan teknis yang diambil selama implementasi

### 8.2 Firebase Rules

- [ ] Tulis aturan RTDB sesuai PRD Bagian 5.5
- [ ] Verifikasi sintaks
- [ ] Uji: tanpa login → ditolak; admin → bisa baca semua & tulis commands; device → bisa tulis status/config/history/log

### 8.3 Deployment Vercel

- [ ] Hubungkan repo GitHub ke Vercel
- [ ] Framework preset: Vite
- [ ] Build command: `npm run build`
- [ ] Output directory: `dist`
- [ ] Set environment variables Firebase (Production & Preview)
- [ ] Verifikasi `vercel.json` SPA rewrite
- [ ] Tambahkan domain Vercel ke Firebase Auth authorized domains

### 8.4 Pengujian Akhir

- [ ] Verifikasi semua checklist kriteria penerimaan (PRD Bagian 14):
  - [ ] Teks & tampilan ✓
  - [ ] Fungsi (7 halaman, perintah, validasi, Connect/Disconnect) ✓
  - [ ] Kustomisasi & responsif (360px, 768px, 1024px, 1440px) ✓
  - [ ] Animasi & kualitas ✓
- [ ] TypeScript strict, ESLint clean, build sukses
- [ ] Test dengan data simulasi (semua skenario)
- [ ] Test dengan perangkat nyata (bila firmware siap)

### Deliverable Fase 8
✅ **Rilis 1.0** — Dashboard web live di Vercel, terdokumentasi, siap digunakan.

---

## Catatan Penting

### Mode Simulasi
Selama pengembangan (sebelum firmware siap), mode simulasi (`VITE_SIMULATION=true`) harus bisa mensimulasikan:
- Status normal
- Insiden pH rendah / suhu tinggi
- Persetujuan valve aktif
- Proses pakan berjalan (semua tahap)
- Disconnect

### Yang TIDAK Boleh Ada di Kode
- Komentar dalam kode
- Tipe `any` yang tidak perlu
- Kode mati (dead code)
- File `.env` di repository

### Prinsip Desain yang Harus Dipatuhi Selalu
1. **Teks seminimal mungkin** — data, bukan kalimat
2. **Tidak terlihat buatan AI** — tanpa klise visual/teks
3. **Animasi bermakna** — menjelaskan perubahan
4. **Konsistensi lintas halaman** — satu bahasa desain
