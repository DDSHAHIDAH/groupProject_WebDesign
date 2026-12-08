# Suzzy Royal

## Cara buka

1. Ekstrak seluruh ZIP ke satu folder.
2. Klik dua kali **index.html** dalam folder `suzzy-royal` untuk membuka storefront.
3. Untuk admin, gunakan pautan **Seller Center** pada footer atau buka `admin/login.html`.

Projek boleh dibuka melalui `file://` dalam Chrome atau Chromium. Tiada arahan npm, server tempatan atau langkah build diperlukan. Three.js, GSAP dan fon web menggunakan CDN. Halaman dan fungsi demo utama boleh digunakan tanpa sambungan internet.

## Struktur

| Lokasi | Kandungan |
| --- | --- |
| `index.html` | Halaman utama storefront |
| `customer/` | Halaman customer, satu `style.css` dan satu `script.js` |
| `admin/` | Halaman Seller Center, satu `style.css` dan satu `script.js` |
| `images/` | Logo dan semua gambar produk |
| `media/` | Video produk |
| `data/` | Data awal `demo.json` dan salinan `demo-data.js` untuk mod buka terus |
| `shared/vendor/` | Pustaka ikon Lucide dan lesennya |

Markup navbar, footer dan komponen lain sudah dimasukkan dalam HTML supaya fail boleh dibuka terus tanpa permintaan komponen melalui server.

## Akaun demo

| Peranan | E-mel | Kata laluan |
| --- | --- | --- |
| Customer | customer@suzzyroyal.test | Customer123! |
| Admin | admin@suzzyroyal.test | Admin123! |

Data produk, pesanan dan akaun ialah data demo. Dalam mod buka terus, data awal datang daripada `data/demo-data.js`. Jika menyunting data awal, selaraskan salinan tersebut dengan `data/demo.json`. Pendaftaran, troli, profil, perubahan produk dan pesanan disimpan dalam storan pelayar. Gunakan pelayar dan profil yang sama sepanjang demo. Tiada pembayaran sebenar diproses.
