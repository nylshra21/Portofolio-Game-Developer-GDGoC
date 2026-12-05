# Nayla's Little World — Sunflower Adventure

Project website portfolio + mini game 2D Top-Down RPG.

## Struktur folder

- `index.html` — struktur halaman dan konten portfolio.
- `css/style.css` — seluruh tampilan website, responsif untuk desktop/laptop/tablet/HP.
- `js/app.js` — navigasi portfolio, efek portrait, kucing lama yang disembunyikan dari tampilan dekoratif, dan toast.
- `js/game.js` — engine mini game: gerakan karakter, area, interaksi, inventory, quest, XP, cuaca, siang/malam, kucing, suara, dan penyimpanan progress.
- `assets/` — gambar banner, bunga matahari pixel, dan foto profil.

## Cara menjalankan

1. Ekstrak ZIP ini ke satu folder.
2. Pastikan `index.html`, `css`, `js`, dan `assets` berada dalam folder yang sama.
3. Buka `index.html` menggunakan browser (Chrome, Edge, Firefox).
4. Klik menu **Main Game** atau tombol **Mulai petualangan**.

Untuk hasil terbaik, jalankan melalui Live Server di VS Code:
- Klik kanan `index.html`
- Pilih **Open with Live Server**

## Kontrol game

- `W A S D` atau tombol panah: berjalan.
- `E` atau `Space`: berinteraksi dengan objek di dekat karakter.
- HP/tablet: gunakan D-pad di bawah area game dan tombol INTERAKSI.
- Tombol area: berpindah langsung ke Garden, House, Art Corner, Memory Forest, dan Cozy Lake.
- Tombol waktu: ganti siang/malam.
- Tombol cuaca: cerah/hujan.
- Tombol suara: aktif/nonaktifkan bunyi pixel sederhana.

## Progress

Progress XP, item, bunga terkumpul, area yang dikunjungi, aktivitas, cuaca, dan achievement disimpan di `localStorage` browser perangkat yang digunakan.

## Aktivitas per area

- **Sunflower Garden:** memetik bunga, mengambil benih, menyiram kebun, greenhouse, kolam kecil, rumah, dan studio seni.
- **Nayla's House:** membuat teh di dapur, membaca buku, melihat ruang keluarga, dan beristirahat.
- **Art Corner:** membuat lukisan, mengambil kuas, melihat palet, dan menjelajahi galeri.
- **Memory Forest:** mengumpulkan jamur, menemukan bintang kenangan, membuka peti, dan menyapa tupai.
- **Cozy Lake:** memancing dengan mekanik timing (tunggu gigitan lalu tekan E), menemukan kerang, peti, teratai, dan dermaga.

Kucing sekarang hanya satu companion persisten yang mengikuti karakter pemain ketika berpindah area. Setiap area memiliki satu pintu keluar yang terlihat dan dapat diinteraksikan.


Catatan: Game ini adalah mini RPG 2D berbasis Canvas dan dibuat tanpa framework atau library eksternal. Font Google hanya digunakan pada desain website utama jika koneksi internet tersedia.
