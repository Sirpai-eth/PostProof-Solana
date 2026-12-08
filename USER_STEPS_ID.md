# Langkah untuk Vanz

Kamu tidak perlu menyewa VPS dan tidak perlu memahami deployment server.

PostProof menggunakan serverless hosting. Biaya dan pengelolaan server tradisional tidak diperlukan untuk MVP campaign ini.

## Jangan lakukan ini

- Jangan kirim API key melalui chat, Telegram, Discord, atau screenshot.
- Jangan menaruh key di GitHub.
- Jangan merekam halaman tempat key dimasukkan.
- Jangan menulis key di file selain kolom secret pada hosting.

## Yang harus kamu lakukan

### 1. Masukkan API key sebagai secret

Di pengaturan Site PostProof, buka Environment Variables lalu tambahkan:

- Name: `COINGECKO_API_KEY`
- Value: API key Analyst milikmu
- Type: Secret

Setelah disimpan, Site perlu di-deploy ulang agar secret aktif.

### 2. Uji satu token

- Buka PostProof.
- Tekan “Use wrapped SOL example” atau paste address token Solana lain.
- Tekan “Check evidence”.
- Pastikan metric dan Claim Evidence muncul.

### 3. Hubungkan GitHub

Hackathon meminta public GitHub repository. Hubungkan akun GitHub agar source PostProof dapat dipublikasikan ke repository publik.

### 4. Rekam bukti

- Screenshot landing page.
- Screenshot hasil token.
- Screenshot tiga status evidence.
- Download evidence card.
- Rekam demo end-to-end.

### 5. Submit ke Superteam

Siapkan live URL, public GitHub repository, demo video maksimal tiga menit, dan penjelasan singkat dari `SUBMISSION.md`.

## Yang akan dibantu oleh Codex setelah secret dipasang

- Menguji live CoinGecko data.
- Memperbaiki bug jika ada.
- Membuka akses Site menjadi public.
- Menyiapkan repository publik setelah GitHub tersambung.
- Menentukan token pengujian dan mengambil bukti original.
- Menyusun video dan empat entry campaign.

