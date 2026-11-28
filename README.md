# Sistem Pakan Ikan Lele Otomatis & Monitoring Kualitas Air

Project IoT monitoring kualitas air (pH & suhu) dan sistem pemberian pakan ikan lele otomatis berbasis ESP32 dan Web Dashboard Realtime (Firebase).

---

## 📁 Struktur Direktori

- **`PROGRAM ESP32/`**  
  Berisi kode program Arduino / firmware untuk mikrokontroler ESP32:
  - `PAKAN_ALFIAN_ESP32_FIREBASE/PAKAN_ALFIAN_ESP32_FIREBASE.ino` : Kode program utama ESP32 yang terhubung ke sensor pH, sensor suhu DS18B20, servo pakan, relay solenoid valve, buzzer, LCD I2C, dan Firebase Realtime Database.

- **`dashboard/`**  
  Aplikasi Web Dashboard berbasis React + Vite + Tailwind CSS + Firebase Realtime Database:
  - Memonitor nilai sensor (pH, suhu, level pakan) secara realtime.
  - Kontrol manual buka/tutup valve dan manual feed.
  - Pengaturan jadwal pakan ikan lele otomatis, batas threshold sensor, dan durasi respons alarm.
  - Riwayat aktivitas dan log sistem.

---

## 🚀 Panduan Menjalankan Web Dashboard

### 1. Prasyarat
- [Node.js](https://nodejs.org/) (versi 18+ disarankan)
- Koneksi internet untuk terhubung ke Firebase

### 2. Instalasi & Menjalankan Web
Masuk ke folder `dashboard` dan jalankan:

```bash
cd dashboard
npm install
npm run dev
```

Buka browser di alamat yang tertera (biasanya `http://localhost:5173`).

### 3. Build untuk Produksi
```bash
cd dashboard
npm run build
```
Hasil build akan tersimpan di dalam folder `dashboard/dist/`.

---

## 🛠️ Panduan Upload Program ESP32
1. Buka Arduino IDE.
2. Buka file `PROGRAM ESP32/PAKAN_ALFIAN_ESP32_FIREBASE/PAKAN_ALFIAN_ESP32_FIREBASE.ino`.
3. Pastikan library yang dibutuhkan sudah terinstall di Arduino IDE (Firebase ESP32 Client, OneWire, DallasTemperature, LiquidCrystal_I2C, ESP32Servo, dll).
4. Pilih Board: **ESP32 Dev Module**.
5. Sambungkan ESP32 via kabel USB dan pilih Port COM yang sesuai.
6. Klik **Upload**.
