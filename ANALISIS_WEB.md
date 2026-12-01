# Analisis Proyek RentGo — Status Fitur, Kekurangan, dan Rekomendasi Pengembangan

Dokumen ini berisi hasil analisis menyeluruh terhadap aplikasi web **RentGo** (Next.js 16 + Prisma + PostgreSQL/Supabase + Midtrans) berdasarkan kondisi kode saat ini.

---

## 1. Ringkasan Status Fitur Saat Ini

### A. Sudah Berfungsi & Terhubung Database
| Area | Fitur / Halaman | Status | Keterangan |
| :--- | :--- | :--- | :--- |
| **Publik** | Landing Page (`/`) | Selesai | Hero, pencarian armada, cara sewa, ulasan pilihan (*featured*), FAQ ringkas. |
| **Publik** | Katalog & Detail (`/kendaraan`, `/kendaraan/[slug]`) | Selesai | Pencarian, filter kategori & transmisi, sorting, detail spesifikasi, dan ulasan pelanggan. |
| **Publik** | Informasi (`/tentang-kami`, `/faq`) | Selesai | Halaman statis informasi perusahaan & FAQ accordion. |
| **Pelanggan** | Autentikasi (`/login`, `/register`, Google OAuth) | Selesai | Hashing password `scrypt`, cookie session HMAC-SHA256, dan login Google. |
| **Pelanggan** | Checkout (`/checkout/[slug]`) | Selesai | Validasi tanggal anti *double-booking*, kalkulasi durasi & DP 50%. |
| **Pelanggan** | Pembayaran Midtrans (`/payment/[slug]`) | Sebagian | Snap token DP & webhook sudah ada; butuh tunneling/hosting untuk callback sandbox & belum ada pelunasan sisa 50%. |
| **Pelanggan** | Profil (`/profile`) | Sebagian | Edit profil, lihat riwayat booking, upload KTP (maks 500 KB). |
| **Admin** | Dashboard Overview (`/admin`) | Selesai | Kartu metrik real-time & 6 booking terbaru. |
| **Admin** | Armada (`/admin/kendaraan`) | Selesai | CRUD penuh via modal, pencarian, filter, sorting, paginasi. |
| **Admin** | Kategori (`/admin/kategori`) | Selesai | CRUD penuh via modal, pencarian, filter, sorting, paginasi. |
| **Admin** | Pemesanan (`/admin/pemesanan`) | Selesai | Kelola status booking (`PENDING_PAYMENT` -> `COMPLETED` / `CANCELLED`), detail modal, sinkronisasi status armada otomatis. |
| **Admin** | Pelanggan (`/admin/pelanggan`) | Selesai | List pelanggan, detail riwayat & dokumen, aktivasi/nonaktifkan akun. |
| **Admin** | Ulasan (`/admin/ulasan`) | Selesai | Moderasi tampil/sembunyi, pin maks 4 ulasan ke Landing Page, hapus, paginasi. |
| **Admin** | Laporan (`/admin/laporan`) | Selesai | Rekap otomatis transaksi `COMPLETED`, metrik pendapatan, filter kategori & tanggal, detail modal, ekspor CSV. |

---

## 2. Fitur yang Belum Selesai (Masih Dummy / Setengah Jadi)

### 1. Menu Admin: Verifikasi Dokumen (`/admin/verifikasi`)
- **Kondisi Saat Ini:** Masih menggunakan komponen statis `AdminDataPage` (`src/components/admin-data-page.tsx`) dengan data dummy demo.
- **Padahal:** Server action `updateDocumentStatus` di `src/app/admin/actions.ts` dan model `IdentityDoc` di database **sudah tersedia**, namun belum dibuatkan UI tabelnya.
- **Dampak:** Admin harus mengecek dokumen pelanggan satu per satu lewat menu Pelanggan dan belum memiliki antrean khusus verifikasi KTP/SIM.

### 2. Menu Admin: Transaksi (`/admin/transaksi`)
- **Kondisi Saat Ini:** Masih menggunakan komponen statis `AdminDataPage` dengan data dummy (`TRX-1028`, dll.).
- **Yang Dibutuhkan:** Tabel dinamis yang membaca tabel `payments` di database (menampilkan pembayaran DP, Pelunasan, Refund, metode pembayaran `ONLINE_GATEWAY`/`TRANSFER`/`CASH`, status `UNPAID`/`PENDING`/`PAID`, serta tombol verifikasi pembayaran manual jika ada).

### 3. Alur Pelunasan 50% (Sisa Pembayaran)
- **Kondisi Saat Ini:** Alur pembayaran baru menangani **DP 50%** (`PaymentType.DP`). Kolom `remainder` dan `PaymentType.REMAINDER` sudah ada di schema Prisma, tetapi belum ada:
  - Halaman/tombol bagi pelanggan untuk melunasi sisa 50% secara online, **atau**
  - Tombol bagi Admin di `/admin/pemesanan` untuk mencatat **"Pelunasan Tunai/Transfer Diterima"** saat serah terima atau pengembalian unit.

### 4. Diskon Sewa Jangka Panjang (`discountPct`)
- **Kondisi Saat Ini:** Kolom `discountPct` sudah ada di tabel `bookings` dan ditampilkan di modal detail laporan/pemesanan, tetapi di `src/app/checkout/actions.ts` nilainya selalu `0` (`totalAmount = vehicle.dailyRate * days`).

---

## 3. Hal-Hal yang Masih Kurang (Celah UX, Keamanan & Operasional)

### A. Pengalaman Pengguna (Pelanggan)
1. **Aksi pada Riwayat Booking (`/profile`):**
   - Pelanggan yang status pesanannya `PENDING_PAYMENT` (belum sempat bayar DP atau popup Midtrans tertutup) belum memiliki tombol **"Bayar Sekarang"** di halaman profil untuk kembali ke `/payment/[code]`.
   - Belum ada tombol **"Batalkan Pesanan"** untuk pesanan yang masih `PENDING_PAYMENT`.
   - Belum ada tombol **"Beri Ulasan"** langsung dari riwayat booking yang statusnya `COMPLETED` (saat ini harus buka halaman detail kendaraan manual).
2. **Upload Dokumen SIM:**
   - Di schema Prisma sudah ada `DocType.KTP` dan `DocType.SIM`, namun form di `/profile` saat ini baru menyediakan upload **KTP** saja. Untuk rental lepas kunci, **SIM A/C** sangat krusial.
3. **Lupa Password:**
   - Halaman `/login` belum memiliki fitur *Forgot Password / Reset Password* via email.

### B. Operasional & Keamanan Teknis
1. **Penyimpanan File (KTP & Foto Armada):**
   - Dokumen KTP sangat sensitif. Disarankan menggunakan **Supabase Storage (Private Bucket)** dengan *Signed URL* yang memiliki masa berlaku, daripada menyimpan base64/data URL langsung di database.
   - Untuk foto kendaraan, penambahan fitur *upload file* langsung di modal Tambah/Edit Kendaraan (ke Supabase Storage) jauh lebih nyaman daripada menempel URL gambar secara manual.
2. **Timeout / Kadaluarsa Order (`PENDING_PAYMENT`):**
   - Jika pelanggan membuat booking namun tidak pernah membayar DP, status `PENDING_PAYMENT` akan tetap memblokir tanggal kendaraan tersebut (`activeBookingStatuses` di `checkout/actions.ts`). Perlu mekanisme batas waktu (misal: otomatis batal jika DP tidak dibayar dalam 2–24 jam).
3. **Pengujian Webhook Midtrans Lokal:**
   - Saat dijalankan di `localhost:3000`, server Midtrans tidak bisa mengirim webhook ke `/api/payments/midtrans/webhook`. Perlu menggunakan **ngrok / Cloudflare Tunnel** saat testing lokal, atau menambahkan tombol simulasi/sinkronisasi status Midtrans (*Check Transaction Status API*) di sisi server.
4. **Cetak Struk / Invoice PDF:**
   - Belum ada tampilan **Invoice / Bukti Pemesanan** siap cetak (`window.print()`) untuk pelanggan maupun admin saat serah terima unit.

---

## 4. Rekomendasi Fitur Prioritas (Roadmap Selanjutnya)

### Prioritas Tinggi (Menutup Fitur Setengah Jadi)
1. **Aktifkan `/admin/verifikasi`:**
   - Tampilkan daftar dokumen `IdentityDoc` berstatus `PENDING` lengkap dengan preview foto KTP/SIM dan tombol **Setujui / Tolak** yang memanggil `updateDocumentStatus`.
2. **Aktifkan `/admin/transaksi`:**
   - Tarik data riil dari tabel `payments` agar admin bisa memantau arus kas masuk (DP, Pelunasan, Refund) secara akurat.
3. **Tambahkan Aksi di Halaman Profil Pelanggan (`/profile`):**
   - Tombol **"Bayar DP"** untuk status `PENDING_PAYMENT`.
   - Tombol **"Batalkan"** untuk status `PENDING_PAYMENT`.
   - Tombol **"Tulis Ulasan"** untuk status `COMPLETED`.
4. **Fitur Pelunasan Sisa Sewa (Admin & Pelanggan):**
   - Tambahkan tombol **"Catat Pelunasan"** di modal detail `/admin/pemesanan` sehingga saat unit diambil/dikembalikan, catatan `PaymentType.REMAINDER` berstatus `PAID` otomatis tercatat di database dan masuk ke menu Transaksi.

### Prioritas Menengah (Meningkatkan Nilai Bisnis & UX)
5. **Auto-Expire Booking Belum Dibayar:**
   - Menandai booking `PENDING_PAYMENT` yang lewat batas waktu (misal > 24 jam) sebagai `CANCELLED` agar unit tidak terkunci oleh pesanan fiktif.
6. **Upload Gambar via Supabase Storage:**
   - Integrasi upload foto armada di Admin dan upload KTP/SIM di Profil ke Supabase Storage.
7. **Invoice / Surat Jalan Digital:**
   - Halaman ringkas `/payment/[slug]/invoice` atau modal cetak di Admin untuk keperluan serah terima kunci kendaraan.
8. **Aturan Diskon Otomatis:**
   - Terapkan diskon otomatis di `checkout/actions.ts` (misalnya sewa >= 7 hari diskon 10%, >= 14 hari diskon 15%).

### Prioritas Lanjutan (Skala & Analitik)
9. **Grafik Analitik di `/admin` dan `/admin/laporan`:**
   - Grafik pendapatan bulanan dan daftar armada paling laris (*top rented vehicles*).
10. **Notifikasi Otomatis (Email / WhatsApp Gateway):**
    - Kirim notifikasi otomatis saat pembayaran DP sukses, verifikasi KTP disetujui/ditolak, dan pengingat H-1 pengembalian kendaraan.
11. **Fitur Lupa Password & Verifikasi Email.**
