# PostProof Entry 2 Evidence Report

## Kesimpulan utama

Pada snapshot 10 token teratas dari official GeckoTerminal Solana trending-pools surface:

- 10 dari 10 melewati ambang volume 24 jam sebesar $50.000.
- Hanya 5 dari 10 melewati ambang requested-token reserve sebesar $25.000.
- Verified market cap tidak tersedia untuk 5 dari 10 token. Nilai kosong ini tidak diganti dengan FDV.
- Data top-10 holder share tersedia untuk semua token dalam sample dan semuanya berada di bawah ambang 35%.
- Mint dan freeze authority terbaca disabled pada 8 token. Dua token mengembalikan `unknown`, sehingga statusnya dicatat unavailable, bukan disimpulkan aktif atau nonaktif.

Insight yang layak menjadi pusat Entry 2:

> Trending membuktikan aktivitas. Trending tidak otomatis membuktikan setiap kalimat lain yang ingin ditulis creator.

Semua token dalam sample mendukung klaim volume yang telah ditentukan. Namun, setengah sample tidak mendukung klaim requested-token reserve minimum dan setengahnya tidak menyediakan verified market cap. Ini menunjukkan fungsi PostProof bukan membuat verdict tentang token, tetapi mencegah satu metrik berubah menjadi klaim yang lebih luas daripada buktinya.

## Metodologi yang dikunci sebelum melihat hasil

- Capture time sample: 8 Desember 2026, 12:15:41 UTC atau 19:15:41 WIB.
- Analysis window: 12:15:51 sampai 12:16:35 UTC.
- Universe: official GeckoTerminal Solana trending-pools endpoint.
- Selection rule: 10 unique base-token mint pertama sesuai urutan endpoint pada satu capture time.
- Semua mint dianalisis melalui public PostProof endpoint dengan rule yang sama.
- Tidak ada token yang ditambah, dibuang, atau diganti setelah hasil terlihat.
- Raw trending response dan seluruh raw PostProof responses disimpan.

## Rule yang diuji

| Evidence check | Rule | Makna status |
|---|---:|---|
| Verified market cap | Harus tersedia | `Unavailable` jika CoinGecko tidak mengembalikan verified market cap |
| 24h volume | ≥ $50.000 | Hanya mendukung klaim volume, bukan klaim likuiditas |
| Requested-token reserve | ≥ $25.000 | Bukan total two-sided pool liquidity |
| Top-10 holder share | ≤ 35% | Data holder berstatus beta dan mencakup seluruh wallet types |
| Mint authority | `disabled` | `Unknown` dicatat unavailable |
| Freeze authority | `disabled` | `Unknown` dicatat unavailable |

`Supported`, `contradicted`, dan `unavailable` hanya merujuk pada rule spesifik di atas. Status tersebut bukan label aman, berbahaya, bagus, buruk, atau layak dibeli.

## Hasil per token

| # | Token | Verified MCAP | 24h volume | Token reserve | Top 10 | Mint | Freeze |
|---:|---|---|---:|---:|---:|---|---|
| 1 | CLAUDIA | Found | $1.73M | $346.5K | 20.4% | Off | Off |
| 2 | SANTAHAT | Unavailable | $3.83M | $19.5K | 27.0% | Off | Off |
| 3 | Poppy | Unavailable | $2.84M | $21.3K | 30.8% | Off | Off |
| 4 | Blip | Found | $682.5K | $27.4K | 30.0% | Unknown | Unknown |
| 5 | QBTC | Unavailable | $130.9K | $9.0K | 31.7% | Off | Off |
| 6 | BITCOINER | Unavailable | $1.07M | $21.9K | 31.8% | Unknown | Unknown |
| 7 | SATINU | Unavailable | $2.52M | $20.7K | 17.8% | Off | Off |
| 8 | mihao | Found | $931.7K | $253.9K | 25.2% | Off | Off |
| 9 | QI | Found | $230.8K | $57.8K | 25.8% | Off | Off |
| 10 | PsyopAnime | Found | $988.9K | $88.4K | 30.9% | Off | Off |

## Aggregate status

Total: 60 evidence checks.

| Status | Count | Share |
|---|---:|---:|
| Supported | 46 | 76.7% |
| Contradicted | 5 | 8.3% |
| Unavailable | 9 | 15.0% |

Breakdown:

| Check | Supported | Contradicted | Unavailable |
|---|---:|---:|---:|
| Verified market cap available | 5 | 0 | 5 |
| 24h volume ≥ $50K | 10 | 0 | 0 |
| Requested-token reserve ≥ $25K | 5 | 5 | 0 |
| Top-10 holder share ≤ 35% | 10 | 0 | 0 |
| Mint authority disabled | 8 | 0 | 2 |
| Freeze authority disabled | 8 | 0 | 2 |

## Klaim yang boleh dibuat dari dataset ini

- Pada snapshot tersebut, seluruh 10 token melewati rule volume 24 jam $50K.
- Pada snapshot tersebut, 5 dari 10 token berada di bawah rule requested-token reserve $25K.
- Pada snapshot tersebut, verified market cap tidak tersedia untuk 5 dari 10 token.
- PostProof mempertahankan `unavailable` dan `unknown` sebagai hasil, bukan mengubahnya menjadi angka atau kesimpulan palsu.
- Satu metrik aktivitas tidak cukup untuk mendukung klaim tentang kedalaman reserve, market cap, atau authority status.

## Klaim yang tidak boleh dibuat

- “Lima token ini tidak aman.”
- “Token dengan reserve lebih tinggi adalah investasi lebih baik.”
- “Semua trending token memiliki likuiditas rendah atau tinggi.”
- “Market cap token yang unavailable sama dengan FDV.”
- “Unknown authority berarti authority aktif.”
- Kesimpulan umum tentang seluruh ekosistem Solana dari sample 10 token pada satu waktu.

## Bukti yang tersedia

- `postproof_audit_matrix_16x9.png`: hero chart 1920×1080.
- `postproof_audit_matrix_16x9.svg`: editable vector chart.
- `postproof_trending_solana_audit.csv`: dataset terstruktur.
- `methodology.json`: source, selection rule, threshold, dan caveat.
- `raw/geckoterminal_trending_pools.json`: raw sample yang mengunci urutan.
- `raw/*_postproof.json`: response PostProof per mint.

## Link produk dan sumber

- PostProof: https://postproof-solana-vanz.woodymap64.chatgpt.site
- Source code: https://github.com/Sirpai-eth/PostProof-Solana
- GeckoTerminal Solana pools: https://www.geckoterminal.com/solana/pools
- CoinGecko Onchain Token Data: https://docs.coingecko.com/reference/token-data-contract-address
- CoinGecko Onchain Token Info: https://docs.coingecko.com/reference/token-info-contract-address

