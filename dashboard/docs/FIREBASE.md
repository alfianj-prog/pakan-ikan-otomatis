# Kontrak Data Firebase — Panduan Firmware

Dokumen ini menjelaskan struktur data Firebase Realtime Database yang harus ditulis oleh firmware ESP32.

## Skema

Semua path di bawah `/devices/main/`.

### `/status` — Ditulis ESP32 tiap 2–5 detik

| Key | Tipe | Keterangan |
|-----|------|------------|
| `lastSeen` | number | Server timestamp (ms), detak jantung |
| `epoch` | number | Detik Unix dari NTP, 0 jika belum sinkron |
| `uptime` | number | Detik sejak boot |
| `ssid` | string | Nama jaringan Wi-Fi |
| `ip` | string | Alamat IP lokal |
| `stage` | string | `STANDBY` / `ISI` / `STABIL` / `BUKA2` / `LEMPAR` / `SELESAI` |
| `weight` | number | Gram |
| `extra` | number | Sisa detik penyaluran |
| `feed_busy` | boolean | Proses pakan berjalan |
| `feed_target` | number | Target gram |
| `done_ago` | number | Detik sejak pakan selesai, -1 jika belum |
| `last_feed` | string | Teks pakan terakhir |
| `temp`, `temp_ok`, `temp_state` | number, boolean, number | Suhu |
| `ph`, `ph_ok`, `ph_v`, `ph_state` | number, boolean, number, number | pH |
| `ph_min`, `ph_max`, `t_min`, `t_max` | number | Batas normal aktif |
| `stab_need`, `valve_max_s` | number | Detik |
| `valve`, `valve_want`, `valve_s` | number | Status valve |
| `appr`, `appr_id`, `appr_left` | number | Persetujuan |
| `incident`, `stable_s`, `muted` | boolean, number, boolean | Insiden |
| `sys_level` | number | 1=normal, 2=peringatan, 3=alarm |
| `sys_text` | string | Teks status (tidak ditampilkan mentah di web) |

### `/config/settings` — Ditulis ESP32 saat berubah

`phMin`, `phMax`, `phHy`, `tMin`, `tMax`, `tHy`, `stableSec`, `valveMaxMin`, `apprMin`, `alertDelaySec`, `realertMin`, `buzzer`

### `/config/schedule` — Array 2 objek

```json
[{ "t": "07:00", "g": 200, "e": true }, { "t": "17:00", "g": 200, "e": true }]
```

### `/history` — Interval 120 detik

```json
{ "ts": 1700000000, "t": 28.5, "p": 7.2 }
```

Web membaca 360 entri terakhir.

### `/log`

```json
{ "e": 1700000000, "m": "Pakan 200g dimulai" }
```

Web membaca 40 entri terakhir.

### `/commands/{id}` — Ditulis web, dibaca ESP32

```json
{ "type": "feed", "payload": { "g": 200 }, "createdAt": <server_timestamp> }
```

ESP32 harus: eksekusi → tulis `/results/{id}` → hapus `/commands/{id}`.
Abaikan perintah dengan `createdAt` > 30 detik yang lalu.

### `/results/{id}` — Ditulis ESP32

```json
{ "ok": true, "at": <timestamp> }
// atau
{ "ok": false, "err": "Pesan error", "at": <timestamp> }
```

## Aturan RTDB

```json
{
  "rules": {
    "devices": {
      "main": {
        ".read": "auth != null",
        "commands": { ".write": "auth != null && auth.token.email == 'ADMIN_EMAIL'" },
        "status": { ".write": "auth != null && auth.token.email == 'DEVICE_EMAIL'" },
        "config": { ".write": "auth != null && auth.token.email == 'DEVICE_EMAIL'" },
        "history": { ".write": "auth != null && auth.token.email == 'DEVICE_EMAIL'" },
        "log": { ".write": "auth != null && auth.token.email == 'DEVICE_EMAIL'" },
        "results": { ".write": "auth != null" }
      }
    }
  }
}
```

## Setup Firebase

1. Buat proyek Firebase
2. Aktifkan Authentication → Email/Password
3. Buat akun admin dan akun perangkat
4. Aktifkan Realtime Database
5. Pasang aturan di atas (ganti ADMIN_EMAIL dan DEVICE_EMAIL)
6. Tambahkan domain Vercel ke Authentication → Authorized domains
