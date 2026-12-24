# Pixel Runner

Game endless runner arcade bergaya pixel art/retro untuk browser (HTML5, tanpa framework dan tanpa build step).

## Cara main

- **Buka di PC:** klik dua kali `index.html`.
- **Buka di HP (Wi-Fi yang sama):**
  1. Di folder ini jalankan server lokal:
     ```
     python -m http.server 8000
     ```
  2. Cek IP komputer (mis. `192.168.1.10`), lalu buka `http://192.168.1.10:8000` di browser HP.
  3. Opsional: *Add to Home Screen* agar tampil seperti aplikasi.

## Kontrol

| Aksi | Layar sentuh | Keyboard |
|---|---|---|
| Lompat / double jump | Tap layar | `Spasi` / `↑` / `W` |
| Slide (melewati burung tinggi) | Geser ke bawah, atau tahan tombol `▼ SLIDE` | `↓` / `S` |
| Jeda / lanjut | Tombol `Ⅱ` di kanan atas | `P` / `Esc` |
| Layar penuh | Tombol `⛶` di kanan atas | — |
| Suara | Tombol `♪` | `M` |

> Catatan: fullscreen memerlukan halaman yang dibuka lewat HTTPS (seperti Vercel) atau localhost. Browser bisa menolak fullscreen jika tidak dipicu langsung oleh ketukan pengguna.

## Aturan singkat

- Lompat melewati kaktus, batu, papan, lubang, dan burung rendah.
- Slide melewati burung yang terbang di atas kepala.
- Kumpulkan koin untuk skor tambahan.
- Power-up:
  - **Perisai (biru):** menahan 1 tabrakan / jatuh ke lubang.
  - **Magnet (merah):** menarik koin sekitar selama 5 detik.
  - **×2 (ungu):** menggandakan skor selama 6 detik.
- Skor tertinggi tersimpan otomatis di browser (`localStorage`).

## File

```
index.html
style.css
js/
  storage.js   high score & preferensi suara
  sprites.js   pixel art prosedural + font bitmap
  audio.js     efek suara 8-bit (Web Audio)
  player.js    fisika lompat, double jump, slide
  world.js     rintangan, koin, power-up, parallax, partikel
  main.js      state game, input, HUD, loop
```
