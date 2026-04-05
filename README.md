# 🏫 Aplikasi Sarana Pengaduan Sekolah - Frontend

Ini adalah *repository* untuk bagian *frontend* dari sistem Sarana Pengaduan Sekolah. Aplikasi ini dibangun untuk memudahkan siswa dalam menyampaikan laporan atau pengaduan kepada pihak sekolah secara terstruktur dan efisien.

## 🚀 Teknologi yang Digunakan

* **Framework:** React (menggunakan Vite)
* **Styling:** Tailwind CSS
* **HTTP Client:** Axios (untuk integrasi API)
* **Routing:** React Router DOM
* **Icons:** Custom icons dari Flaticon

## ✨ Fitur Utama

* **Sistem Login Terpusat:** Menggunakan satu halaman (*single page*) login yang cerdas untuk memisahkan akses masuk antara **Siswa** dan **Admin Sekolah**. Admin memiliki *role* dan hak akses tersendiri.
* **Formulir Pengaduan:** Siswa dapat mengisi detail pengaduan (lokasi, keterangan, kategori, foto bukti, dll) dengan antarmuka yang ramah pengguna.
* **Integrasi Penuh dengan Backend:** Terhubung secara mulus dengan *backend* berbasis Strapi menggunakan REST API.

## 🛠️ Cara Menjalankan Project Secara Lokal

Ikuti langkah-langkah di bawah ini untuk menjalankan aplikasi di komputer kamu:

### 1. Persyaratan Sistem
Pastikan kamu sudah menginstal perangkat lunak berikut di komputermu:
* [Node.js](https://nodejs.org/) (Versi LTS direkomendasikan)
* Git

### 2. Instalasi dan Menjalankan Aplikasi

1.  **Clone repository ini:**
    ```bash
    git clone [https://github.com/username-kamu/nama-repo-kamu.git](https://github.com/username-kamu/nama-repo-kamu.git)
    ```
    *(Jangan lupa ganti URL di atas dengan URL repository GitHub kamu yang asli ya!)*

2.  **Masuk ke direktori project:**
    ```bash
    cd nama-repo-kamu
    ```

3.  **Instal semua dependensi:**
    ```bash
    npm install
    ```

4.  **Siapkan Variabel Lingkungan (Environment Variables):**
    Buat file `.env` di direktori utama (*root*) project kamu, lalu tambahkan URL dari *backend* Strapi kamu. Contoh:
    ```env
    VITE_API_URL=http://localhost:1337
    ```

5.  **Jalankan server pengembangan (development server):**
    ```bash
    npm run dev
    ```

6.  Buka *browser* dan akses aplikasi melalui *link* yang muncul di terminal (biasanya `http://localhost:5173`).

## 🔗 Hubungan dengan Backend

Project *frontend* ini membutuhkan *backend* Strapi agar dapat berfungsi penuh. Pastikan *backend* Sarana Pengaduan Sekolah sudah berjalan di lokal komputer kamu (atau di server *hosting*) sebelum mencoba *login* atau mengirim form pengaduan.
