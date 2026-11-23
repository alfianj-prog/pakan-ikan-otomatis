# Keputusan Teknis

## D-001: Font — Geist Sans & Geist Mono
Dipilih sesuai rekomendasi PRD. Dibundel via `@fontsource/geist-sans` dan `@fontsource/geist-mono`.

## D-002: State management — Zustand
Lebih ringan dari Redux, cukup untuk skala satu perangkat. Dua store: `themeStore` (preferensi tampilan) dan `authStore` (status login).

## D-003: Tailwind CSS v4 via Vite plugin
Menggunakan `@tailwindcss/vite` plugin bawaan Tailwind v4, bukan PostCSS config. Lebih cepat dan native.

## D-004: Grafik sensor — Canvas manual
Tidak memakai library grafik (Recharts/Chart.js) untuk menjaga bundel kecil. Grafik digambar langsung di Canvas dengan crosshair dan tooltip buatan sendiri.

## D-005: TypeScript 7 — Tanpa baseUrl
TypeScript 7 menghapus opsi `baseUrl`. Path alias `@/` dikonfigurasi di Vite saja, bukan tsconfig.

## D-006: Mode simulasi
Flag `VITE_SIMULATION=true` mem-bypass Firebase dan menghasilkan data tiruan. Semua skenario (normal, insiden, pakan, disconnect) bisa diuji tanpa firmware.
