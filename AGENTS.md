# Pixel Restaurant: aturan untuk coding agent

Game simulasi manajemen restoran 2D bergaya Game Boy original (1989) untuk Android. Gameplay nyata lebih penting daripada tampilan; semua sistem harus saling terhubung.

- Kotlin + Android Canvas/SurfaceView, custom 2D engine, TANPA dependensi eksternal; data game dalam JSON (`app/src/main/assets/data/`).
- Resolusi internal 160x144 piksel, palet 4 tingkat hijau DMG (`0F380F`, `306230`, `8BAC0F`, `9BBC0F`) dari `engine/G.kt`. Dilarang memakai warna RGB, 3D, atau efek modern. Pixel harus tajam: `isFilterBitmap = false`.
- Teks yang dilihat pemain ditulis dalam Bahasa Indonesia; nama variabel, fungsi, dan file dalam Bahasa Inggris.
- Random harus deterministik: gunakan `Rng` (mulberry32) dari `engine/Rng.kt` dengan seed yang disimpan di save; jangan pakai `kotlin.random.Random` di logika gameplay.
- Dilarang membuat fitur placeholder: UI pajangan, NPC diam, tombol tanpa fungsi, uang palsu. Setiap tombol, NPC, dan transaksi harus benar-benar berfungsi dan memengaruhi saldo.
- Kerjakan per fase (PHASE 1-5); setiap fase harus bisa di-build (`gradle assembleDebug`) dan diuji sebelum lanjut ke fase berikutnya.
- Optimasi untuk perangkat rendah (Snapdragon 439, RAM 3GB): hemat memori, tanpa engine berat, logika fixed-timestep 30 fps.
- Game harus jalan offline penuh; progres disimpan lokal sebagai JSON di `filesDir` (lihat `save/SaveManager.kt`).
- Build dan rilis APK hanya lewat GitHub Actions (`.github/workflows/build.yml`); APK dilampirkan ke GitHub Release. Jangan pernah commit key atau kredensial.
