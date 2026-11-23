# Pakan Ikan — Dashboard

Dashboard monitoring dan kontrol pakan ikan otomatis.

## Tech Stack

- **React 19** + TypeScript 7
- **Tailwind CSS 4** (Material Design 3 token system)
- **Framer Motion** (animasi & transisi)
- **Firebase** Realtime Database + Auth
- **Vite 8** (build tool)

## Menjalankan Development

```bash
cd dashboard
npm install
npm run dev
```

Buka `http://localhost:5173/` di browser.

### Mode Simulasi

Untuk menjalankan tanpa Firebase (data dummy otomatis):

```bash
# File .env sudah berisi VITE_SIMULATION=true
npm run dev
```

## Build Production

```bash
npm run build
```

Hasil build ada di folder `dist/`.

## Deploy / Hosting

### Vercel (Rekomendasi)

```bash
npx vercel --prod
```

Atau hubungkan repo ke [vercel.com](https://vercel.com) — config SPA sudah ada di `vercel.json`.

### Netlify

```bash
npx netlify deploy --prod --dir=dist
```

Config SPA sudah ada di `netlify.toml`.

### Firebase Hosting

```bash
npm i -g firebase-tools
firebase login
firebase init hosting   # pilih folder: dist
firebase deploy
```

Config sudah ada di `firebase.json`.

### Hosting Statis Lain (Nginx, Apache, dsb)

Upload folder `dist/` ke server. Pastikan semua route fallback ke `index.html` (SPA).

Contoh Nginx:

```nginx
server {
    listen 80;
    root /var/www/pakan-ikan/dist;
    index index.html;

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## Environment Variables (Production)

Buat file `.env.production` berdasarkan `.env.production.example`:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
VITE_SIMULATION=false
```

## Halaman

| Path | Halaman | Deskripsi |
|---|---|---|
| `/login` | Login | Email & password authentication |
| `/` | Ringkasan | Gauge pH & Suhu, status ringkas |
| `/sensor` | Sensor | Grafik tren suhu & pH 12 jam |
| `/pakan` | Pakan | Kontrol pemberian pakan |
| `/jadwal` | Jadwal | Atur jadwal pakan otomatis |
| `/valve` | Valve | Kontrol buka/tutup valve air |
| `/pengaturan` | Pengaturan | Tema, batas sensor, kalibrasi, logout |
| `/riwayat` | Riwayat | Log aktivitas perangkat |
