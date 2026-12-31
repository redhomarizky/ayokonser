# ARMY Stage Live — Interactive Concert Motion & Vocal Game

Simulator penonton konser BTS berbasis browser (**hands-free** tanpa menyentuh keyboard saat konser berlangsung) yang menggabungkan:
- **YouTube IFrame Player API** resmi (4 panggung konser BTS resmi + dukungan tempel link YouTube sendiri)
- **Motion Capture Webcam** (mendeteksi keaktifan gerakan, angkat tangan/lompat, ayunan lightstick kiri-kanan, dan Mode Siluet privasi)
- **Deteksi Nyanyian & Fanchant Mikrofon** (Web Audio API pada pita frekuensi vokal manusia `180–3200 Hz` + kalibrasi kebisingan ruangan)
- **Momen Jumbotron** dengan tangkapan foto Polaroid otomatis & **E-Tiket "Seberapa ARMY Kah Kamu?"** yang bisa diunduh sebagai PNG

## Cara Bermain
1. Buka halaman web (disarankan lewat HTTPS / GitHub Pages di browser laptop agar akses kamera & mikrofon berjalan penuh).
2. Isi nama untuk tiket konser dan pilih salah satu konser BTS resmi (atau tempel tautan YouTube konser lain).
3. Klik **Aktifkan Kamera & Mikrofon** (disarankan memakai earphone agar suara video tidak bercampur dengan suara nyanyianmu), lalu klik **Scan Tiket & Masuk Konser**.
4. Tidak ada kamera/mikrofon? Kamu tetap bisa bermain memakai **Mode Simulasi Keyboard** (`D` Joget, `W` Ayun Tangan, `J` Angkat Tangan/Lompat, `Space` Nyanyi/Fanchant).

## Menjalankan Secara Lokal
```bash
node server.mjs
# Buka http://localhost:4173
```

## Disclaimer
Proyek ini adalah **karya fan-made tidak resmi dan non-komersial**. Tidak berafiliasi dengan, didukung oleh, maupun disponsori oleh BTS, BigHit Music, atau HYBE. Seluruh video diputar langsung dari YouTube melalui YouTube IFrame Player API resmi; tidak ada file audio, video, maupun lirik lagu lengkap yang disimpan di repositori ini.
