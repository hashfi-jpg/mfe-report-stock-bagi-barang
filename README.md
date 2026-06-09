# mfe-report-stock-bagi-barang

Modul Micro Frontend ini di-generate dari template `mfe-sample`.

## 🚀 Detail Konfigurasi

- **Nama Modul:** `mfe-report-stock-bagi-barang`
- **Port Pengembangan:** `3967`
- **Path Rute Aplikasi:** `app/report-stock-bagi-barang`
- **Nama Webpack:** `reportstockbagibarang`

## 🛠️ Cara Menjalankan

1. Masuk ke direktori proyek dan instal dependensi:
   ```bash
   npm install
   # atau
   yarn install
   ```
2. Jalankan server development:
   ```bash
   npm start
   ```
   Aplikasi Anda akan berjalan di `http://localhost:3967`

## ⚙️ Nginx Konfigurasi

Untuk menghubungkan MFE ini ke Host/Revo App, tambahkan blok konfigurasi berikut pada file `nginx.conf` Anda:

```nginx
location /mfe/reportstockbagibarang/ {
    proxy_pass http://localhost:3967;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # CORS headers
    add_header 'Access-Control-Allow-Origin' '*';
    add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS';
    add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept';
}
```
