# Pesangon Calculator

Aplikasi internal PT. Surabaya Autocomp Indonesia untuk simulasi perhitungan pesangon karyawan berbasis rule yang dapat dikelola melalui panel admin.

## Fitur Utama

- Simulasi pesangon berdasarkan upah pokok, tunjangan jabatan, tunjangan masa kerja, masa kerja, dan jabatan/golongan.
- Perhitungan komponen: Uang Pesangon (UP), Uang Penghargaan Masa Kerja (UPMK), Uang Penggantian Hak, dan Apresiasi Perusahaan.
- Simulasi pengurangan iuran Manulife menggunakan rentang min-max berdasarkan jabatan dan masa kerja.
- Simulasi PPh 21 Final progresif.
- Panel admin untuk kelola rule (CRUD) UP, UPMK, dan Manulife.
- Import massal rule Manulife via Excel (.xlsx) dan unduh template Excel.

## Tech Stack

### Backend

- Django 5
- Django REST Framework
- PostgreSQL
- OpenPyXL

### Frontend

- React + TypeScript + Vite
- TanStack Router
- TanStack Query
- TanStack Form
- Bun

## Struktur Project

```txt
.
├── backend/
│   ├── api/
│   ├── app/
│   ├── domains/
│   ├── services/
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── package.json
│   ├── vite.config.ts
│   └── .env.example
└── README.md
```

## Prasyarat

- Python 3.11+
- Bun
- PostgreSQL

## Setup Lokal

### 1) Backend

```bash
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py runserver
```

Backend berjalan di `http://127.0.0.1:8000`.

### 2) Frontend

```bash
cd frontend
bun install
cp .env.example .env
bun run dev
```

Frontend berjalan di `http://localhost:5173`.

## Environment Variables

### Backend (`backend/.env`)

Contoh minimal:

```env
DJANGO_SECRET_KEY=replace-this-secret-key
DJANGO_DEBUG=true
DJANGO_ALLOWED_HOSTS=127.0.0.1,localhost

DB_NAME=your_db_name
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_HOST=127.0.0.1
DB_PORT=5432

CORS_ALLOW_ALL_ORIGINS=false
CORS_ALLOW_CREDENTIALS=true

JWT_ACCESS_TOKEN_MINUTES=10
JWT_REFRESH_TOKEN_DAYS=1

ADMIN_PANEL_USERNAME=admin
ADMIN_PANEL_PASSWORD=replace-this-admin-password
```

### Frontend (`frontend/.env`)

```env
VITE_APP_BASE_PATH=/
VITE_API_BASE_URL=http://localhost:8000
```

Keterangan:

- `VITE_APP_BASE_PATH` digunakan sebagai base path saat build.
- Default base path build di project ini adalah `/pesangon_calculator/`.

## Build Frontend

```bash
cd frontend
bun run build
```

Output build berada di `frontend/dist`.

Django menyajikan `frontend/dist/index.html` untuk route non-API.

## Ringkasan API Endpoint

Base URL default: `http://127.0.0.1:8000`

- `GET /api/ping`
- `GET /api/admin/session`
- `POST /api/admin/login`
- `POST /api/admin/logout`

Rule UP:

- `GET /api/rules/pesangon`
- `POST /api/rules/pesangon`
- `PUT /api/rules/pesangon/<id>`
- `DELETE /api/rules/pesangon/<id>`

Rule UPMK:

- `GET /api/rules/penghargaan`
- `POST /api/rules/penghargaan`
- `PUT /api/rules/penghargaan/<id>`
- `DELETE /api/rules/penghargaan/<id>`

Rule Manulife:

- `GET /api/rules/manulife`
- `POST /api/rules/manulife`
- `PUT /api/rules/manulife/<id>`
- `DELETE /api/rules/manulife/<id>`
- `POST /api/rules/manulife/import`
- `GET /api/rules/manulife/template`

Position Grade:

- `GET /api/rules/position-grades`
- `POST /api/rules/position-grades`
- `PUT /api/rules/position-grades/<id>`
- `DELETE /api/rules/position-grades/<id>`
- `POST /api/rules/position-grades/import`
- `GET /api/rules/position-grades/template`

## Alur Perhitungan Singkat

1. Hitung upah:
   - `upah = upahPokok + tunjanganJabatan + tunjanganMasaKerja`
2. Ambil multiplier UP dan UPMK berdasarkan masa kerja.
3. Hitung:
   - Uang Pesangon = `multiplierUP * upah * 2`
   - Uang Penghargaan = `multiplierUPMK * upah`
   - Uang Penggantian Hak = `15% * (UP + UPMK)`
   - Apresiasi Perusahaan = `1 * upah`
4. Kurangi iuran Manulife (sesuai range jabatan + masa kerja).
5. Hitung PPh 21 progresif.
6. Dapatkan nominal akhir yang diterima karyawan.

## Admin Panel

Route frontend: `/admin`

Fungsi utama:

- Login/logout admin.
- CRUD rule UP, UPMK, dan Manulife.
- Import rule Manulife via Excel.
- Unduh template Excel Manulife.

Catatan:

- Kredensial admin diatur melalui `ADMIN_PANEL_USERNAME` dan `ADMIN_PANEL_PASSWORD`.

## Catatan Implementasi

- Frontend menggunakan `withCredentials: true` untuk session admin.
- API juga tersedia pada prefix `/pesangon_calculator/api/...` untuk kebutuhan deployment base path.
- Rule Manulife disimpan per kombinasi `positionName/golongan` + `masaKerja`.

## Troubleshooting

- Gagal koneksi database:
  - Cek `DB_*` di `backend/.env`.
  - Pastikan PostgreSQL berjalan.
- Error CORS:
  - Cek `CORS_ALLOW_ALL_ORIGINS` dan domain frontend.
- Admin gagal login:
  - Cek `ADMIN_PANEL_USERNAME` dan `ADMIN_PANEL_PASSWORD`.
- Path build tidak sesuai:
  - Cek `VITE_APP_BASE_PATH` dan `VITE_API_BASE_URL`.

## Lisensi

Internal use only.


