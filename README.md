# PIXEL RESTAURANT — Game Boy Monochrome Edition

Game simulasi manajemen restoran 2D bergaya Game Boy original (1989) untuk Android:
resolusi internal 160x144, palet 4 tingkat hijau, pixel art tajam, tanpa 3D, tanpa internet.

## Fitur
- Simulasi restoran real-time dengan siklus siang-malam (buka 08:00-22:00)
- NPC pelanggan berperilaku penuh: datang, duduk, pesan, menunggu (dengan kesabaran), makan, bayar, pergi
- Sistem memasak interaktif: 6 menu (Nasi Goreng, Mie Goreng, Ayam Goreng, Telur Dadar, Es Teh, Kopi) dengan bahan, waktu memasak, harga jual, dan biaya produksi
- Ekonomi nyata: modal awal, belanja bahan, gaji karyawan, biaya operasional, laba harian, level restoran + unlock
- Tilemap grid: beli & tempatkan furnitur (meja, kursi, kompor, meja antar, kasir, rak, dekorasi), ekspansi ruangan
- Karyawan NPC: koki (memasak otomatis), pelayan (antar pesanan), kasir (pembayaran) + upgrade kemampuan
- Reputasi restoran, save/load JSON lokal, kontrol sentuh gaya Game Boy (D-Pad, A, B, START, SELECT)

## Kontrol
| Tombol | Fungsi |
|---|---|
| D-Pad | Bergerak / navigasi menu |
| A | Interaksi (ambil pesanan, masak, antar, bayar, beli) |
| B | Batal / tutup menu |
| START | Buka menu restoran |
| SELECT | Informasi restoran |

## Build
Build APK ARM64 (Android 8.0+) otomatis lewat GitHub Actions: `.github/workflows/build.yml`.
Setiap push ke `main` menghasilkan build; APK dilampirkan ke GitHub Release dan artifact.

## Struktur
```
app/src/main/java/com/pixelrestaurant/
  engine/    custom 2D engine (loop, renderer, font pixel, sprite, pathfinding, RNG)
  player/    karakter pemain
  customers/ NPC pelanggan (state machine + kesabaran)
  cooking/   resep, tiket pesanan, kompor
  economy/   uang, bahan, reputasi, level restoran
  employees/ koki / pelayan / kasir
  restaurant/ tilemap, furnitur, penempatan grid
  save/      save/load JSON lokal
  ui/        dialog, menu, HUD gaya Game Boy
```
