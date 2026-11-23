# PRD: Dashboard Web Pakan Ikan Otomatis

Versi 1.0 · Bahasa antarmuka: Indonesia · Target eksekusi: AI agent (Claude Opus di Antigravity IDE)

---

## 0. Cara Memakai Dokumen Ini

Dokumen ini adalah satu-satunya sumber kebenaran. Agent wajib:

1. Membaca seluruh dokumen sebelum menulis kode.
2. Menyusun rencana implementasi (struktur folder, daftar komponen, urutan kerja) dan menyimpannya di `docs/PLAN.md` sebelum coding.
3. Membangun proyek dari nol, bukan memodifikasi dashboard lama.
4. Bila ada hal yang tidak dijelaskan di sini, ambil keputusan yang paling sederhana dan konsisten dengan prinsip di Bagian 3, lalu catat keputusannya di `docs/DECISIONS.md`.
5. Memverifikasi detail teknis Firebase, Vercel, dan library pihak ketiga terhadap dokumentasi resmi versi terbaru. Contoh kode dan aturan keamanan di dokumen ini adalah titik awal, bukan jaminan sudah sesuai versi terbaru.

---

## 1. Latar Belakang

Alat pakan ikan otomatis berbasis satu ESP32 sudah berjalan, dan dashboard lokal (disajikan langsung oleh ESP32 lewat `dashboard.h`) sudah berfungsi. Dashboard lokal hanya bisa diakses saat perangkat pengguna berada di jaringan Wi-Fi yang sama, dan tampilannya dipenuhi teks penjelasan teknis.

Produk baru ini adalah web terhosting yang bisa diakses dari mana saja, dengan tampilan profesional dan ringkas, memakai:

- **GitHub** sebagai repositori kode
- **Vercel** sebagai hosting (deploy otomatis dari GitHub)
- **Firebase Realtime Database (RTDB)** sebagai penghubung antara web dan ESP32

## 2. Tujuan dan Non-Tujuan

### Tujuan

- Memantau pH, suhu, status pakan, status ball valve, dan log dari mana saja.
- Mengontrol pakan, jadwal, ball valve, pengaturan, dan kalibrasi pH dari web.
- Tampilan modern, animatif, interaktif, bersih, dan terasa dibuat oleh desainer manusia.
- Bisa dikustom pengguna: mode terang/gelap/otomatis, warna aksen, ukuran antarmuka, tingkat animasi.
- Responsif penuh untuk HP, tablet, dan PC, termasuk ukuran tombol dan isi halaman yang menyesuaikan otomatis.

### Non-Tujuan (versi 1.0)

- Tidak ada multi-perangkat atau multi-kolam. Satu perangkat saja (struktur data tetap dibuat siap diperluas).
- Tidak ada manajemen banyak pengguna. Satu akun admin.
- Tidak ada notifikasi push (boleh masuk backlog).
- Tidak mengubah firmware di repositori web ini. Perubahan firmware dicatat sebagai dependensi di Bagian 12.

---

## 3. Prinsip Desain (Wajib Ditaati)

### 3.1 Teks seminimal mungkin

Ini prioritas tertinggi dari pemilik produk.

- Tampilkan data, bukan kalimat. Gunakan angka, ikon, warna, dan animasi untuk menyampaikan status.
- Dilarang: kalimat penjelasan teknis, nama chip/perangkat keras ("ESP32", "GPIO", "Single ESP32", "Station Mode", "load cell simulasi"), nama jaringan Wi-Fi, mDNS, deskripsi cara kerja, petunjuk panjang, kalimat sapaan ("Selamat datang", "Halo"), dan teks pengisi.
- Setiap label maksimal 1 sampai 3 kata. Pesan toast maksimal 1 kalimat pendek.
- Penjelasan panjang (bila memang perlu, misalnya langkah kalibrasi) disembunyikan di balik ikon info yang dibuka saat diketuk, bukan ditampilkan permanen.
- Kamus teks yang diizinkan ada di Bagian 9. Teks di luar kamus harus ditinjau ulang sebelum dipakai.

### 3.2 Tidak boleh terlihat seperti buatan AI

- Hindari klise visual: gradasi ungu-biru, kartu dengan glow neon, glassmorphism berlebihan, emoji sebagai ikon, ikon di setiap judul kartu, bayangan tebal, sudut sangat bulat di mana-mana, ilustrasi generik.
- Hindari klise teks: kalimat motivasi, nada ramah berlebihan, tanda seru, "Powered by", "Seamless", "Real-time insights".
- Pilih satu keluarga font yang di-bundle lokal (bukan Inter/Roboto/Arial bawaan). Angka memakai varian tabular agar tidak bergeser saat berubah. Rekomendasi: Geist Sans dan Geist Mono, atau IBM Plex Sans dan IBM Plex Mono.
- Palet warna terkendali: netral dominan, satu warna aksen, warna semantik (hijau, kuning, merah) hanya untuk status.
- Spasi lega, hierarki jelas, grid konsisten. Gunakan ikon garis tunggal bergaya seragam (satu set ikon, misalnya Lucide).
- Kode sumber: tanpa komentar, nama variabel dan fungsi jelas, tanpa kode mati.

### 3.3 Animasi bermakna

Animasi harus menjelaskan perubahan, bukan sekadar dekorasi. Detail di Bagian 8.

### 3.4 Satu bahasa tampilan di semua halaman

Header, jarak, ukuran judul, gaya kartu, dan gaya tombol identik di seluruh halaman.

---

## 4. Pengguna dan Perangkat

- Pengguna utama: pemilik kolam, satu orang, kadang dibuka bersama orang lain di layar yang sama.
- Perangkat: HP (dominan), tablet, laptop/PC.
- Konteks: sering dibuka cepat untuk cek kondisi atau memberi pakan. Alur utama harus selesai dalam 1 sampai 2 ketukan.

---

## 5. Arsitektur dan Alur Data

```
ESP32 (Wi-Fi + internet)  <──>  Firebase Realtime Database  <──>  Web (Vercel)
      penulis status/riwayat/log           perantara                pembaca status,
      pembaca perintah & konfigurasi                                penulis perintah
```

### 5.1 Poin keputusan penting

- Web di Vercel memakai HTTPS, sedangkan ESP32 hanya menyajikan HTTP. Browser memblokir pemanggilan langsung ke ESP32 dari halaman HTTPS (mixed content). Maka web **tidak boleh** memanggil ESP32 langsung. Seluruh komunikasi lewat Firebase RTDB.
- Karena ESP32 harus punya internet agar bisa menulis ke Firebase, jam ESP32 selalu bisa tersinkron via NTP. Web **tidak perlu** lagi mengirim sinkronisasi waktu dari browser.
- Status Connect/Disconnect ditentukan dari heartbeat (`lastSeen`), lihat Bagian 5.4.

### 5.2 Skema Database

Semua path berada di bawah satu node perangkat agar siap diperluas: `/devices/main/...`

```
/devices/main
  /status            ← ditulis ESP32, dibaca web
  /config
    /settings        ← cermin pengaturan aktif (ditulis ESP32)
    /schedule        ← cermin jadwal aktif (ditulis ESP32)
    /calibration     ← cermin hasil kalibrasi (opsional)
  /history           ← ditulis ESP32 (append), dibaca web
  /log               ← ditulis ESP32 (append), dibaca web
  /commands          ← ditulis web (antrian), dibaca ESP32
  /results           ← ditulis ESP32 (hasil perintah), dibaca web
```

### 5.3 Kontrak data (dipetakan dari API firmware yang sudah ada)

Nama key mengikuti firmware agar migrasi mudah. Nilai dan arti tidak berubah.

**`/devices/main/status`** (ESP32 menulis setiap 2 sampai 5 detik, atau saat ada perubahan penting):

| Key | Tipe | Arti |
|---|---|---|
| `lastSeen` | number (server timestamp, ms) | detak jantung perangkat |
| `epoch` | number | detik Unix, 0 bila belum sinkron |
| `uptime` | number | detik sejak boot |
| `ssid`, `ip` | string | info jaringan, hanya ditampilkan di Pengaturan |
| `stage` | string | `STANDBY`, `ISI`, `STABIL`, `BUKA2`, `LEMPAR`, `SELESAI` |
| `weight` | number | gram (nilai simulasi dari firmware) |
| `extra` | number | sisa detik penyaluran |
| `feed_busy` | boolean | proses pakan berjalan |
| `feed_target` | number | target gram |
| `done_ago` | number | detik sejak pakan selesai, -1 bila belum ada |
| `last_feed` | string | teks pakan terakhir dari firmware |
| `temp`, `temp_ok`, `temp_state` | number, boolean, number | suhu, valid, -1 rendah / 0 normal / 1 tinggi |
| `ph`, `ph_ok`, `ph_v`, `ph_state` | number, boolean, number, number | pH, valid, tegangan, -1 asam / 0 normal / 1 basa |
| `ph_min`, `ph_max`, `t_min`, `t_max` | number | batas normal aktif |
| `stab_need`, `valve_max_s` | number | detik |
| `valve`, `valve_want`, `valve_s` | number | 0/1, 0/1, detik terbuka |
| `appr`, `appr_id`, `appr_left` | number | persetujuan valve aktif, id insiden, sisa detik |
| `incident`, `stable_s`, `muted` | boolean, number, boolean | status insiden |
| `sys_level` | number | 1 normal, 2 peringatan, 3 alarm |
| `sys_text` | string | teks status dari firmware (jangan ditampilkan mentah, lihat 9.2) |

**`/devices/main/config/settings`** (camelCase): `phMin`, `phMax`, `phHy`, `tMin`, `tMax`, `tHy`, `stableSec`, `valveMaxMin`, `apprMin`, `alertDelaySec`, `realertMin`, `buzzer` (boolean).

**`/devices/main/config/schedule`**: array 2 objek `{ t: "HH:MM", g: number, e: boolean }`.

**`/devices/main/history`**: node anak berurut waktu, interval 120 detik, kapasitas tampil 360 titik.
`{ ts: number, t: number|null, p: number|null }` (`t` suhu, `p` pH). Web membaca 360 entri terakhir (`limitToLast(360)`).

**`/devices/main/log`**: `{ e: number, m: string }`, `e` = 0 bila waktu belum sinkron. Web membaca 40 entri terakhir.

**`/devices/main/commands/{commandId}`** (web menulis, ESP32 membaca lalu menghapus):

```
{ type: "feed" | "tare" | "schedule" | "settings" | "cal" | "valve_on" | "valve_off" | "valve_cancel" | "mute",
  payload: { ... },
  createdAt: <server timestamp> }
```

Payload per tipe (nama parameter sama dengan POST di firmware):

| type | payload |
|---|---|
| `feed` | `{ g }` (1 sampai 1000) |
| `tare` | `{}` |
| `schedule` | `{ t1, g1, e1, t2, g2, e2 }` (`t` = "HH:MM", `e` = "1" atau "0") |
| `settings` | `{ phMin, phMax, phHy, tMin, tMax, tHy, stableSec, valveMaxMin, apprMin, alertDelaySec, realertMin, buzzer }` (`buzzer` = "1" atau "0") |
| `cal` | `{ point: 1 atau 2, ph }` atau `{ reset: 1 }` |
| `valve_on` | `{ id }` (nilai `appr_id` saat ini) |
| `valve_off`, `valve_cancel`, `mute` | `{}` |

**`/devices/main/results/{commandId}`**: `{ ok: boolean, err?: string, v?: number, slope?: number, offset?: number, at: timestamp }`. Web menampilkan hasilnya sebagai toast lalu menghapus node tersebut.

Aturan validasi (rentang angka, jarak jadwal minimal 20 menit, dan sebagainya) tetap dilakukan **di ESP32**, dan **juga di web** sebelum mengirim agar umpan balik instan. Rentang yang harus dicerminkan di web:

| Field | Rentang |
|---|---|
| `phMin`, `phMax` | 0 sampai 14, `phMin` < `phMax` |
| `phHy` | 0 sampai 2 |
| `tMin`, `tMax` | -5 sampai 60, `tMin` < `tMax` |
| `tHy` | 0 sampai 5 |
| `stableSec` | 1 sampai 600 |
| `valveMaxMin` | 1 sampai 40 |
| `apprMin` | 1 sampai 120 |
| `alertDelaySec` | 0 sampai 600 |
| `realertMin` | 1 sampai 720 |
| gram pakan | 1 sampai 1000 |
| jarak dua jadwal aktif | minimal 20 menit |

### 5.4 Status Connect / Disconnect

- Web menghitung `offset = serverTimeOffset` dari Firebase (`.info/serverTimeOffset`) agar tidak bergantung jam perangkat pengguna.
- `Connect` bila `(sekarang + offset) - status.lastSeen <= 15 detik`. Selain itu `Disconnect`.
- Saat `Disconnect`: semua nilai di layar diredupkan, semua tombol aksi dinonaktifkan, animasi live dihentikan. Tampilkan hanya lencana "Disconnect" dan jam terakhir terhubung (satu baris kecil, misalnya "12:03:15").
- Status koneksi Wi-Fi perangkat (`clients`) tidak ditampilkan terpisah. Cukup Connect/Disconnect.

### 5.5 Autentikasi dan Keamanan

- Firebase Authentication, metode email dan password, **satu akun admin** (dibuat manual di konsol Firebase). Halaman login minimalis. Tidak ada pendaftaran publik.
- Perangkat ESP32 memakai identitas terpisah (akun perangkat) dengan hak tulis hanya pada path yang diperlukan.
- Aturan RTDB (titik awal, agent wajib memverifikasi sintaks dan menguji di emulator):

```json
{
  "rules": {
    "devices": {
      "main": {
        ".read": "auth != null",
        "commands": { ".write": "auth != null && auth.token.email == 'ADMIN_EMAIL'" },
        "status":   { ".write": "auth != null && auth.token.email == 'DEVICE_EMAIL'" },
        "config":   { ".write": "auth != null && auth.token.email == 'DEVICE_EMAIL'" },
        "history":  { ".write": "auth != null && auth.token.email == 'DEVICE_EMAIL'" },
        "log":      { ".write": "auth != null && auth.token.email == 'DEVICE_EMAIL'" },
        "results":  { ".write": "auth != null" }
      }
    }
  }
}
```

- Konfigurasi Firebase web disimpan sebagai environment variable Vercel (`VITE_FIREBASE_*` bila memakai Vite). Konfigurasi web Firebase bukan rahasia, perlindungan sebenarnya ada di aturan RTDB dan autentikasi. Jangan commit file `.env` ke GitHub. Sertakan `.env.example`.
- Kata sandi Wi-Fi dan kredensial perangkat tidak boleh pernah muncul di repositori web.

---

## 6. Tech Stack (Rekomendasi)

Agent boleh mengganti bila ada alasan kuat yang dicatat di `docs/DECISIONS.md`.

| Area | Pilihan |
|---|---|
| Framework | React + Vite + TypeScript |
| Styling | Tailwind CSS dengan design tokens berbasis CSS variables |
| Animasi | Framer Motion (atau Motion One), plus CSS untuk animasi ringan |
| Data | Firebase Web SDK (modular): Auth + Realtime Database |
| State | Zustand atau React Context untuk status, tema, dan preferensi |
| Grafik | Canvas/SVG buatan sendiri atau pustaka ringan; harus mendukung gambar garis animasi, area normal, dan hover/sentuh |
| Ikon | Satu set ikon garis (Lucide) |
| Font | Dibundel lokal (Fontsource) |
| PWA | Manifest + service worker agar bisa dipasang di layar utama HP (opsional tapi disarankan) |
| Hosting | Vercel (build statis), deploy otomatis dari branch `main` |
| Routing | Router sisi klien dengan fallback SPA di `vercel.json` |

Struktur folder yang disarankan:

```
/
├─ src/
│  ├─ app/            (shell, router, provider)
│  ├─ components/     (ui kecil: Button, Card, Gauge, Chart, Toast, Switch, Segmented, ...)
│  ├─ features/       (ringkasan, sensor, pakan, jadwal, valve, pengaturan, riwayat)
│  ├─ lib/            (firebase, perintah, validasi, format waktu)
│  ├─ styles/         (tokens, global)
│  └─ main.tsx
├─ public/
├─ docs/              (PLAN.md, DECISIONS.md, FIREBASE.md)
├─ .env.example
├─ vercel.json
└─ README.md
```

---

## 7. Sistem Desain

### 7.1 Tokens (CSS variables, dua tema)

Agent mendefinisikan token berikut untuk tema terang dan gelap, lalu semua komponen hanya memakai token:

`--bg`, `--surface`, `--surface-2`, `--border`, `--text`, `--text-muted`, `--accent`, `--accent-contrast`, `--ok`, `--warn`, `--bad`, `--ok-soft`, `--warn-soft`, `--bad-soft`, `--radius-sm/md/lg`, `--space-1..8`, `--shadow-1/2`, `--font-sans`, `--font-mono`, `--ease-out`, `--dur-fast/base/slow`.

Arah warna: netral kebiruan-abu yang tenang (bukan hitam pekat murni di mode gelap), aksen default teal/aqua yang berkaitan dengan air. Kontras teks minimal WCAG AA di kedua tema.

### 7.2 Kustomisasi oleh Pengguna

Ditempatkan di Pengaturan, bagian **Tampilan**. Tersimpan di `localStorage` dan diterapkan sebelum render pertama (hindari kilatan tema yang salah).

| Opsi | Pilihan | Default |
|---|---|---|
| Tema | Terang, Gelap, Otomatis (ikut sistem) | Otomatis |
| Warna aksen | 6 pilihan swatch (teal, biru, hijau, oranye, magenta, abu) | Teal |
| Ukuran | Kecil, Normal, Besar (mengubah skala root font dan tinggi kontrol) | Normal |
| Animasi | Penuh, Hemat, Mati | Penuh (ikut `prefers-reduced-motion` bila aktif) |

Pintasan cepat ganti tema (ikon matahari/bulan) juga ada di header.

### 7.3 Responsif dan Adaptif

| Lebar | Navigasi | Tata letak |
|---|---|---|
| < 640 px (HP) | Bar bawah 5 item utama + "Lainnya" untuk sisanya, atau 7 ikon bila muat | 1 kolom, kartu penuh lebar, tombol aksi besar dan mudah dijangkau ibu jari |
| 640 sampai 1023 px (tablet) | Rel ikon di kiri (label muncul saat ditahan/hover) | 2 kolom |
| >= 1024 px (PC) | Sidebar kiri dengan label | 2 sampai 3 kolom, maksimal lebar konten 1280 px |

Aturan:

- Area sentuh minimal 44 x 44 px pada layar sentuh.
- Tipografi dan jarak memakai `clamp()` atau skala fluid agar halus antar ukuran.
- Grafik dan gauge menyesuaikan ukuran kontainer (ResizeObserver) dan tajam di layar retina.
- Dukung orientasi lanskap HP. Hormati safe-area (notch, bar gestur).
- Tidak ada scroll horizontal pada halaman. Tabel lebar menggulir di dalam wadahnya.
- Tombol berdampak besar (mulai pakan, tutup valve) memakai tombol penuh lebar di HP.

### 7.4 Komponen Inti

Button (varian: utama, sekunder, bahaya, hantu; status: normal, hover, tekan, memuat, nonaktif), Card, Badge status, Gauge setengah lingkaran, Chart garis, Stepper 4 langkah, Progress bar, Switch, Segmented control, Number input dengan stepper, Time input, Toast, Dialog konfirmasi, Skeleton, Tooltip/ikon info, Empty state, Tabel log.

---

## 8. Animasi dan Interaksi

Semua animasi menghormati pengaturan Animasi dan `prefers-reduced-motion`. Durasi umum 150 sampai 400 ms, easing keluar yang halus. Hindari animasi yang memblokir interaksi.

| Elemen | Perilaku |
|---|---|
| Pergantian halaman | Fade + geser tipis (8 sampai 12 px), konten kartu muncul bertahap (stagger) |
| Angka sensor (pH, suhu, berat) | Tween halus ke nilai baru, bukan lompat; font tabular agar lebar stabil |
| Gauge | Jarum bergerak dengan gerak pegas; busur rentang normal tergambar saat masuk; warna jarum berubah halus sesuai status |
| Grafik | Garis tergambar dari kiri saat halaman dibuka; crosshair + tooltip mengikuti jari/kursor; area normal ber-fade |
| Status Connect/Disconnect | Titik berdenyut lembut saat Connect; transisi redup saat Disconnect |
| Tombol | Umpan balik tekan (skala kecil), indikator memuat di dalam tombol, centang singkat saat sukses |
| Tahap pakan (stepper) | Garis progres mengisi antar langkah, langkah aktif berdenyut halus, langkah selesai berubah jadi centang |
| Ball valve | Ikon valve beranimasi buka/tutup (rotasi tuas), progres durasi terbuka dan waktu stabil sebagai bar yang mengisi |
| Banner persetujuan valve | Masuk dengan geser dari atas, hitung mundur melingkar atau bar, getar halus perhatian sekali |
| Toast | Masuk dari tepi, otomatis hilang, bisa digeser untuk menutup |
| Daftar log | Entri baru masuk dengan highlight singkat |
| Loading awal | Skeleton, bukan spinner layar penuh |
| Ganti tema | Transisi warna halus (maks 250 ms) tanpa kilatan |

Kinerja: target 60 fps di HP kelas menengah, hanya animasikan `transform` dan `opacity` bila memungkinkan, hentikan animasi saat tab tidak aktif.

---

## 9. Spesifikasi Halaman

Header seragam di semua halaman: judul halaman di kiri; di kanan lencana **Connect/Disconnect**, **jam WIB**, dan pintasan tema. Tidak ada subjudul penjelasan.

Jam WIB dihitung dari `status.epoch` + offset 7 jam, ditampilkan `HH:MM:SS`, dan berjalan halus setiap detik di sisi web di antara pembaruan data.

### 9.1 Navigasi (7 menu)

Ringkasan, Sensor, Pakan, Jadwal, Valve, Pengaturan, Riwayat. Label panjang lama ("Sensor air", "Kontrol pakan", "Ball valve") boleh dipakai di sidebar PC dan dipendekkan di HP.

### 9.2 Ringkasan

Isi (urutan atas ke bawah):

1. Banner persetujuan valve, **hanya muncul** bila `appr = 1` dan `incident = true` dan `valve = 0`. Isi: nilai yang melanggar batas (misalnya "pH 5.8"), hitung mundur `appr_left`, tombol **Buka** dan **Batal**. Bila banner ini aktif, ia juga tampil di halaman lain sebagai pita tipis di atas konten.
2. Dua gauge besar: **pH** dan **Suhu**, lengkap dengan pita rentang normal (`ph_min`..`ph_max`, `t_min`..`t_max`), angka besar, dan badge status (Normal / Rendah / Tinggi / Asam / Basa; "—" bila sensor tidak valid).
3. Deretan kartu status ringkas, masing-masing hanya satu nilai besar dan satu label pendek:
   - **Pakan**: tahap saat ini (Siaga, Mengisi, Stabil, Menyalurkan, Selesai) dan waktu pakan terakhir.
   - **Berat**: angka gram.
   - **Valve**: Terbuka / Tertutup.
   - **Sistem**: ikon dan warna sesuai `sys_level` (Normal, Peringatan, Alarm). Jangan menampilkan `sys_text` mentah dari firmware. Petakan dari `sys_level` dan keadaan lain ke label pendek di sisi web.

**Dihapus total dari Ringkasan:** semua tulisan ESP32, nama jaringan Wi-Fi, IP, mDNS, uptime, status koneksi Wi-Fi terpisah, pesan "tidak dapat terhubung ke alat" (diganti lencana Disconnect), kartu "Waktu" terpisah (jam sudah ada di header), keterangan "load cell simulasi".

### 9.3 Sensor (air)

- Header **identik** dengan halaman Pengaturan: judul, lencana Connect/Disconnect, jam. Tidak ada tulisan ESP32 atau teks teknis.
- Hanya menampilkan sensor air: dua panel grafik tren **Suhu** dan **pH**.
- Tiap panel: nilai saat ini (besar), badge status, grafik 360 titik (sekitar 12 jam, interval 120 detik), area hijau rentang normal, garis batas putus-putus, celah pada garis bila data `null`, crosshair dan tooltip saat disentuh atau di-hover (waktu + nilai).
- Label sumbu X dihitung mundur dari sampel terbaru, memakai jam WIB bila `epoch > 0`.
- Tidak ada paragraf keterangan. Keterangan singkat (misalnya "area hijau = normal") cukup lewat legenda kecil satu baris atau ikon info.

### 9.4 Pakan

- Empat kartu: **Berat** (g), **Target** (g), **Tahap**, **Terakhir**.
- Stepper 4 langkah: Isi, Stabil, Salur, Selesai, dengan pemetaan `ISI`=1, `STABIL`=2, `BUKA2` dan `LEMPAR`=3, `SELESAI`=4. Sisa detik penyaluran (`extra`) tampil sebagai hitung mundur kecil pada langkah 3.
- Input gram (1 sampai 1000) dengan stepper +/- dan chip cepat (50, 100, 200, 500). Tombol utama **Mulai**. Tombol sekunder **Tare**.
- Keduanya nonaktif saat `feed_busy = true` atau Disconnect.
- Catatan jujur untuk agent: berat dari firmware adalah nilai simulasi yang baru berubah ke target setelah tahap Isi selesai. Selama Isi, tampilkan indikator aktivitas (bar tak tentu) alih-alih angka 0 yang tampak seperti kerusakan, tetapi jangan mengarang nilai.

### 9.5 Jadwal

- Hitung mundur besar ke jadwal aktif berikutnya (`HH:MM:SS`) beserta jam dan gram-nya. Bila tidak ada jadwal aktif atau jam belum sinkron, tampilkan "—".
- Dua kartu: Jadwal 1 (pagi) dan Jadwal 2 (sore), masing-masing: input jam, input gram, switch aktif.
- Tombol **Simpan** (aktif hanya bila ada perubahan). Validasi jarak minimal 20 menit bila keduanya aktif, ditampilkan sebagai pesan singkat di bawah input yang salah.
- Formulir tidak boleh tertimpa pembaruan data saat pengguna sedang mengedit (lacak status "kotor").

### 9.6 Valve

- Kartu status besar dengan ikon valve beranimasi: Terbuka / Tertutup.
- Dua bar progres: **Durasi terbuka** (`valve_s` dari `valve_max_s`) dan **Stabil** (`stable_s` dari `stab_need`, hanya saat `incident`).
- Dua tombol: **Tutup Sekarang** (bahaya, aktif hanya saat valve terbuka, dengan dialog konfirmasi singkat) dan **Bisukan Alarm** (aktif hanya saat `incident` dan belum `muted`).
- Tidak ada paragraf cara kerja. Bila perlu, ikon info yang membuka penjelasan singkat.

### 9.7 Pengaturan

Bagian-bagian (akordeon atau kartu terpisah, rapi di HP):

1. **Tampilan**: tema, warna aksen, ukuran, animasi (Bagian 7.2).
2. **Batas Air**: pH min/max/histeresis, suhu min/max/histeresis.
3. **Valve & Alarm**: waktu stabil, batas waktu valve, masa berlaku persetujuan, tunda peringatan, bunyi ulang setelah dibisukan, switch buzzer.
4. **Kalibrasi pH**: tegangan saat ini (live), dua input buffer (default 7.00 dan 4.00), tombol **Titik 1**, **Titik 2**, **Reset**. Reset memakai dialog konfirmasi dan mengembalikan ke default `pH = -5.0 × V + 20.0`. Hasil kalibrasi (slope dan offset) tampil sebagai angka kecil setelah sukses. Langkah-langkah kalibrasi disembunyikan di ikon info.
5. **Perangkat**: **alamat IP** (satu-satunya tempat IP ditampilkan). Opsional dan ringkas: nama jaringan dan uptime, hanya di sini.
6. **Akun**: tombol Keluar.

Satu tombol **Simpan** per bagian, aktif hanya bila ada perubahan. Validasi rentang ditampilkan langsung di bawah input.

### 9.8 Riwayat

- Daftar log aktivitas terbaru (40 entri, terbaru di atas): kolom waktu dan pesan. Waktu format `dd/MM HH:mm:ss`; bila `e = 0` tampilkan "—".
- Entri baru masuk dengan animasi. Tidak perlu tombol muat ulang karena datang real-time dari Firebase.
- Empty state satu baris pendek bila belum ada data.
- Pencarian atau filter sederhana (opsional, backlog).

### 9.9 Login

Satu layar: logo/nama, input email, input kata sandi, tombol Masuk. Pesan galat singkat ("Email atau kata sandi salah"). Tanpa teks promosi.

### 9.10 Kamus Teks yang Diizinkan

Navigasi: Ringkasan, Sensor, Pakan, Jadwal, Valve, Pengaturan, Riwayat.
Status: Connect, Disconnect, Normal, Peringatan, Alarm, Terbuka, Tertutup, Siaga, Mengisi, Stabil, Menyalurkan, Selesai, Rendah, Tinggi, Asam, Basa.
Aksi: Mulai, Tare, Simpan, Batal, Buka, Tutup Sekarang, Bisukan, Titik 1, Titik 2, Reset, Keluar, Masuk.
Toast sukses (contoh): "Pakan 200 g dimulai", "Tersimpan", "Valve dibuka", "Alarm dibisukan", "Titik 1 dicatat", "Kalibrasi selesai".
Toast galat: tampilkan `err` dari `results` apa adanya (sudah berbahasa Indonesia dari firmware), atau "Perangkat tidak merespons" bila batas waktu habis.

---

## 10. Perilaku Perintah dan Penanganan Kesalahan

1. Web menulis perintah ke `/commands`, tombol masuk status memuat.
2. Web mendengarkan `/results/{commandId}`. Bila `ok = true`, tampilkan toast sukses sesuai tipe. Bila `ok = false`, tampilkan toast merah berisi `err`.
3. Batas waktu 8 detik tanpa hasil: batalkan status memuat dan tampilkan "Perangkat tidak merespons". Perintah yang kedaluwarsa dihapus dari antrian oleh web.
4. Saat Disconnect, perintah **tidak boleh** dikirim (tombol nonaktif), supaya tidak ada perintah menumpuk yang dieksekusi belakangan secara tak terduga. Khusus keamanan: ESP32 harus mengabaikan perintah yang `createdAt`-nya lebih tua dari 30 detik (dicatat di Bagian 12).
5. Perintah `valve_on` wajib menyertakan `appr_id` terbaru dan hanya valid selama persetujuan aktif (firmware yang memvalidasi).
6. Pembaruan optimistis dilarang untuk aksi yang mengubah perangkat keras. Antarmuka mengikuti `status` aktual yang dikirim balik oleh perangkat.
7. Kehilangan koneksi internet di sisi pengguna: tampilkan lencana Disconnect dan coba sambung ulang otomatis.

---

## 11. Persyaratan Non-Fungsional

| Area | Target |
|---|---|
| Waktu muat awal | Interaktif < 2 detik di 4G sedang; bundel JS awal sekecil mungkin (code-splitting per halaman) |
| Latensi pembaruan | Perubahan status terlihat di web < 3 detik setelah ESP32 menulis |
| Aksesibilitas | Navigasi keyboard penuh, fokus terlihat, label ARIA pada kontrol ikon, kontras AA, hormati `prefers-reduced-motion` |
| Kompatibilitas | Chrome, Edge, Safari (iOS 15+), Firefox versi terbaru |
| Ketahanan | Aplikasi tidak crash bila field `status` hilang atau `null`; semua pembacaan diberi nilai bawaan aman |
| Biaya | Tetap di kuota gratis Firebase untuk satu perangkat; frekuensi tulis status dibatasi (Bagian 12) |
| Kualitas kode | TypeScript strict, ESLint + Prettier, tanpa komentar, tanpa `any` tak perlu |

---

## 12. Dependensi pada Firmware (di Luar Repositori Web)

Web ini tidak akan berfungsi sampai firmware ESP32 mendapat perubahan berikut. Dikerjakan terpisah, dicatat di `docs/FIREBASE.md` sebagai kontrak:

1. Menulis `status` ke RTDB tiap 2 sampai 5 detik (atau saat berubah), termasuk `lastSeen` memakai server timestamp, dengan struktur dan key seperti Bagian 5.3.
2. Menulis `history` (tiap 120 detik) dan `log`, serta memangkas data lama agar database tidak membengkak.
3. Mendengarkan (atau polling) `/commands`, mengeksekusi lewat logika yang sama dengan handler HTTP saat ini, menulis `results`, lalu menghapus perintah.
4. Mengabaikan perintah yang berumur lebih dari 30 detik.
5. Menulis cermin `config/settings` dan `config/schedule` setiap kali berubah.
6. Menghapus key sisa arsitektur lama dari status (`mega_online`, `link_ok`, `hx_ok`, `weight_simulated`, `weight_label`) agar tidak ikut terkirim.
7. Pustaka Firebase untuk ESP32 dan cara autentikasi perangkat dipilih saat implementasi firmware. Perhatikan penggunaan memori dan frekuensi tulis.
8. Dashboard lokal (`dashboard.h`) dipertahankan sebagai cadangan akses di jaringan lokal.

---

## 13. Deployment

1. Repositori GitHub: `main` untuk produksi, cabang fitur untuk pengembangan.
2. Hubungkan repositori ke Vercel. Framework preset Vite, perintah build `npm run build`, direktori keluaran `dist`.
3. Isi environment variable Firebase di Vercel (Production dan Preview).
4. `vercel.json` berisi rewrite SPA ke `index.html`.
5. Firebase: buat proyek, aktifkan Realtime Database dan Authentication (email/password), buat akun admin dan akun perangkat, pasang aturan RTDB (Bagian 5.5), tambahkan domain Vercel ke daftar domain yang diizinkan di Authentication.
6. `README.md`: langkah setup lokal, variabel lingkungan, cara deploy, cara menjalankan emulator Firebase untuk pengujian.

---

## 14. Kriteria Penerimaan

Fitur dianggap selesai bila semua poin berikut terpenuhi:

**Teks dan tampilan**
- [ ] Tidak ada tulisan "ESP32", nama Wi-Fi, mDNS, "GPIO", atau "simulasi" di halaman mana pun kecuali nama jaringan dan IP di Pengaturan > Perangkat.
- [ ] Ringkasan tidak menampilkan IP, nama jaringan, uptime, maupun kalimat "tidak dapat terhubung"; hanya lencana Connect/Disconnect.
- [ ] Header Sensor identik dengan header Pengaturan (judul, Connect/Disconnect, jam).
- [ ] Semua teks UI berada dalam kamus Bagian 9.10 atau sudah ditinjau; tidak ada paragraf penjelasan permanen.
- [ ] Tidak ada emoji, gradasi ungu-biru, atau elemen bergaya templat AI.

**Fungsi**
- [ ] Ketujuh halaman berfungsi dan membaca/menulis data sesuai Bagian 5 dan 9.
- [ ] Connect/Disconnect akurat berdasarkan `lastSeen` dengan koreksi `serverTimeOffset`.
- [ ] Semua perintah (`feed`, `tare`, `schedule`, `settings`, `cal`, `valve_on`, `valve_off`, `valve_cancel`, `mute`) mengembalikan toast sesuai `results`.
- [ ] Validasi rentang di web identik dengan tabel Bagian 5.3.
- [ ] Banner persetujuan valve muncul dan hilang tepat sesuai kondisi, dengan hitung mundur akurat.
- [ ] Formulir jadwal dan pengaturan tidak tertimpa saat sedang diedit.
- [ ] Saat Disconnect, semua tombol aksi nonaktif dan nilai diredupkan.

**Kustomisasi dan responsif**
- [ ] Tema Terang/Gelap/Otomatis, warna aksen, ukuran, dan tingkat animasi berfungsi, tersimpan, dan diterapkan tanpa kilatan saat muat.
- [ ] Tampilan benar pada lebar 360, 768, 1024, dan 1440 px; tidak ada scroll horizontal; area sentuh >= 44 px.
- [ ] Navigasi berubah sesuai breakpoint (bar bawah, rel ikon, sidebar).

**Animasi dan kualitas**
- [ ] Animasi Bagian 8 diimplementasikan dan mati/hemat sesuai pengaturan dan `prefers-reduced-motion`.
- [ ] Lighthouse mobile: Performance >= 85, Accessibility >= 90.
- [ ] Tidak ada komentar di kode, lint dan type-check bersih, build produksi berhasil di Vercel.
- [ ] Aturan RTDB mencegah akses tanpa login (diuji).

---

## 15. Rencana Kerja (Fase)

| Fase | Isi | Hasil |
|---|---|---|
| 1 | Setup proyek, tokens, tema, shell responsif, navigasi, komponen dasar | Kerangka kosong dengan 7 halaman dan kustomisasi tema |
| 2 | Firebase Auth, login, lapisan data (status, presence, config), hook dan tipe | Connect/Disconnect berfungsi dengan data tiruan dan nyata |
| 3 | Ringkasan: gauge, kartu status, banner persetujuan | Halaman utama selesai |
| 4 | Sensor: grafik, riwayat | Grafik interaktif |
| 5 | Pakan, Valve, Jadwal | Seluruh kontrol dan perintah dengan hasil |
| 6 | Pengaturan (termasuk Tampilan, kalibrasi, Perangkat) dan Riwayat | Fitur lengkap |
| 7 | Poles animasi, aksesibilitas, performa, PWA | Memenuhi kriteria Bagian 14 |
| 8 | Dokumentasi, deploy Vercel, uji dengan perangkat nyata | Rilis 1.0 |

Selama pengembangan sebelum firmware siap, sediakan **mode simulasi lokal** (flag lingkungan) yang menghasilkan data status, riwayat, dan log tiruan, termasuk skenario insiden, persetujuan valve, dan Disconnect, agar semua tampilan bisa diuji tanpa perangkat.

---

## 16. Risiko dan Catatan

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Frekuensi tulis status terlalu tinggi | Kuota Firebase habis, ESP32 lambat | Tulis tiap 2 sampai 5 detik atau saat berubah; pangkas riwayat dan log |
| Perintah menumpuk saat perangkat offline | Aksi tak terduga setelah tersambung kembali | Tombol nonaktif saat Disconnect; ESP32 mengabaikan perintah > 30 detik |
| Aturan RTDB longgar | Orang lain bisa mengendalikan valve | Autentikasi wajib, aturan per path, uji di emulator |
| Jam perangkat pengguna salah | Connect/Disconnect keliru | Pakai `serverTimeOffset` |
| Berat masih simulasi | Pengguna mengira berat nyata | Pertahankan perilaku firmware; ubah tampilan hanya bila firmware sudah memakai sensor berat sungguhan |
| Detail API Firebase dan aturan berubah antar versi | Contoh di dokumen ini usang | Agent wajib memverifikasi ke dokumentasi resmi (Bagian 0) |

---

## 17. Di Luar Cakupan, Masuk Backlog

Notifikasi push, ekspor CSV riwayat, multi-perangkat, peran pengguna berbeda, grafik berbagai rentang waktu (1 jam, 12 jam, 7 hari) dengan agregasi, pencarian dan filter log, bahasa Inggris.
