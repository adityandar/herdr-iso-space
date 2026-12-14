# Laporan Penggunaan Resource

**Project:** Herdr Isometric Space
**Tanggal pengukuran:** 14 Desember 2026
**Mode:** live, 2 workspace, 7 agent, 2 client
**VPS:** 4 vCPU, 11 GiB RAM

Dokumen ini adalah snapshot penggunaan resource saat dashboard berjalan. Angka dapat berubah sesuai jumlah agent, jumlah client, dan frekuensi perubahan state.

## Ringkasan

| Komponen | CPU | RAM (RSS) | Catatan |
| --- | ---: | ---: | --- |
| Node app (`dist/index.js`) | ±0.4% dari 1 core | ±93.6 MB | 11 thread, melayani 2 client |
| `hc events --json` | ±0% | ±4.7 MB | proses persistent, baca Unix socket lokal |
| `cloudflared` (Docker) | ±0.6% dari 1 core | ±39.7 MB | shared untuk semua hostname tunnel |
| **Project-specific** | **±0.4% dari 1 core** | **±98.3 MB** | app + hc events |
| Termasuk cloudflared | ±1.0% dari 1 core | ±138 MB | cloudflared sudah ada untuk layanan lain |

Konversi ke kapasitas VPS:

- CPU project-specific: sekitar **0.1% dari total 4 core**.
- CPU termasuk cloudflared: sekitar **0.25% dari total 4 core**.
- RAM project-specific: sekitar **0.9% dari 11 GiB**.
- RAM termasuk cloudflared: sekitar **1.2% dari 11 GiB**.
- Load average VPS saat pengukuran: `0.63`, dipakai bersama layanan lain (n8n, Immich, Portainer, dan lain-lain).
- Tidak ada GPU yang dipakai di VPS. Render isometrik berjalan di browser client.

## Metode pengukuran

- CPU dihitung dari delta `utime + stime` di `/proc/<pid>/stat` selama 5 detik, dengan `HZ=100`.
- RAM memakai `VmRSS` dari `/proc/<pid>/status`.
- Container memakai `docker stats --no-stream` dan `docker inspect`.
- Ukuran file memakai `wc -c` dan `du -sh`.
- Ukuran payload WebSocket dihitung dengan client `ws` selama 21 detik.
- JS heap client diukur dengan Chromium headless melalui Playwright.

## CPU dan memori

### Node app

- CPU sampel: **0.4% dari satu core**.
- RSS: **93.6 MB**.
- Thread: **11**.
- VSZ: 1.08 GB, tetapi ini alamat virtual, bukan RAM terpakai.
- Client aktif saat pengukuran: **2**.

Node app menangani HTTP statis, WebSocket, dan adapter hc. Beban render canvas tidak ada di proses ini.

### hc events

- CPU sampel: **0%**.
- RSS: **4.7 MB**.
- Thread: **1**.
- Proses ini membaca event dari hc core melalui Unix socket lokal.

Adapter juga menjalankan `hc ls --json` setiap 1.5 detik dan `hc server status --json` setiap 30 detik. Waktu eksekusi `hc ls` terukur di bawah 10 ms, jadi overhead poll sangat kecil.

### cloudflared

- CPU sampel: **0.6% dari satu core**.
- RSS proses host: **39.7 MB**.
- `docker stats`: **0.24% CPU**, **40.28 MiB**, **10 PID**.
- Restart policy: `unless-stopped`.
- Container writable layer: **4.1 KB**.
- Image: **96 MB**, shared dengan tunnel yang sudah dipakai layanan lain.

Cloudflared bukan biaya tambahan khusus project ini karena container yang sama sudah melayani beberapa hostname. Angka CPU/RAM container tidak bisa sepenuhnya diatribusikan ke `agentify`.

## Disk

| Item | Ukuran |
| --- | ---: |
| Total repo project | 39 MB |
| `node_modules` | 38 MB |
| `dist` | 72 KB |
| `public` | 172 KB |
| `.git` | 684 KB |
| `server` | 68 KB |
| `scripts` | 12 KB |
| `deploy` | 8 KB |
| Docker image cloudflared | 96 MB (shared) |
| Container writable layer | 4.1 KB |
| Log aplikasi | 149 B |

Rincian `node_modules` terbesar:

- TypeScript: 23 MB
- `@esbuild`: 11 MB
- `@types`: 2.6 MB
- `tsx`: 508 KB
- `ws`: 208 KB

Hampir seluruh 38 MB adalah **dev dependency**. Untuk produksi, `npm prune --omit=dev` menyisakan `ws` saja. Runtime `node_modules` menjadi di bawah 1 MB, dan total deployment sekitar 1 MB.

Catatan: `/tmp/opencode` berisi artefak QA sekitar **290 MB** (screenshot dan file tes). Ini bukan bagian deployment dan bisa dihapus.

## Jaringan dan payload

### Page load

| Halaman | Ukuran mentah | Perkiraan gzip |
| --- | ---: | ---: |
| Dashboard core | 147,358 B | 42,355 B |
| Features (HTML + CSS) | 27,101 B | 7,050 B |
| Features (WebP) | 31,104 B | 31,104 B, sudah terkompresi |
| Features total | 58,205 B | ±38,154 B |

Cloudflare biasanya mengompresi HTML, CSS, dan JS di edge. WebP tidak perlu dikompresi ulang.

### Theme packs (lazy)

| Pack | Raw | Gzip |
| --- | ---: | ---: |
| Night (default) | 2,456 B | 1,202 B |
| Blueprint | 2,470 B | 1,203 B |
| Ember | 2,453 B | 1,206 B |
| Paper | 2,655 B | 1,298 B |

Hanya satu pack yang di-fetch saat boot atau saat tema diganti. Muatan awal adalah dashboard core plus satu pack, sekitar 150 KB raw dan 43,6 KB gzip untuk Night.

### WebSocket

Pengukuran 21 detik:

- `STATE_UPDATE` awal: **2,152 B** untuk 2 room / 7 agent.
- `HEARTBEAT`: **138 B setiap 10 detik**.
- `STATE_UPDATE` berikutnya: **2,151 B**, hanya saat state berubah.
- Total dalam 21 detik: **4,717 B** dalam 5 pesan.

Perkiraan idle per client:

- 138 B × 6 heartbeat/menit = sekitar **50 KB/jam**.
- Sekitar **1.2 MB/hari** per client.
- Dua client sekitar **2.4 MB/hari**, ditambah page load dan update state.

### Socket ke tunnel

Pada dua koneksi aktif dari container cloudflared ke app:

- `bytes_sent`: 12,381 B dan 18,628 B.
- `bytes_received`: 3,229 B dan 3,328 B.
- Total sekitar **31 KB keluar / 6.6 KB masuk** untuk koneksi tersebut.

Container cloudflared mencatat **39.6 MB in / 71.1 MB out** selama 38 jam. Angka itu gabungan semua hostname tunnel, bukan hanya `agentify`.

## Sisi client

- Satu elemen `<canvas>` 2D, tanpa WebGL dan tanpa Three.js.
- DOM sekitar **119 node**.
- JS heap headless Chromium sekitar **3.8 MB**.
- Target 60fps, throttle ke 15fps saat tab hidden.
- Beban render ada di perangkat client, bukan VPS.

## Cloudflare dan biaya

- **Cloudflare Tunnel** tidak menagih per request.
- **Cloudflare Access** memakai free tier untuk jumlah user kecil. Saat ini hanya satu user.
- Tidak ada database, object storage, GPU, atau layanan tambahan.
- Tidak ada biaya incremental selain resource VPS yang sudah ada.
- Trafik project ini sangat kecil dibandingkan penggunaan normal sebuah tunnel.

## Scaling dan batas

- Penggunaan tumbuh linear terhadap jumlah room, agent, dan client.
- 2 room / 7 agent / 2 client saat ini praktis tidak terasa di VPS.
- Dengan 100 agent, payload state bisa mencapai puluhan KB per update. VPS tetap ringan, tetapi browser client akan bekerja lebih keras.
- Server membroadcast ke setiap client WebSocket. Untuk satu operator atau tim kecil, ini cukup. Untuk ratusan viewer bersamaan, perlu load testing dan mungkin throttling per client.
- Tidak ada database atau file state yang tumbuh. Memori relatif stabil selama proses berjalan.
- Poll hc setiap 1.5 detik dan status hc setiap 30 detik memberikan overhead yang kecil.

## Catatan dan keterbatasan

- Angka CPU adalah sampel 5 detik saat idle. Page load atau banyak perubahan state dapat menyebabkan spike singkat.
- RSS 93.6 MB adalah memori nyata. VSZ 1.08 GB bukan RAM terpakai.
- cloudflared dihitung terpisah karena shared dengan layanan lain.
- Aplikasi masih berjalan sebagai proses background, bukan systemd. Jika proses restart, baseline memori akan kembali sekitar 90 MB.
- Docker log tidak bisa dibaca tanpa akses root, tetapi container writable layer hanya 4.1 KB. Jika error tunnel berulang, aktifkan rotasi log Docker.
- Saat pengukuran terlihat dua koneksi aktif dari container cloudflared ke app, jadi origin URL tunnel sudah reachable dan dashboard sudah tersambung lewat tunnel.
- Angka ini bukan benchmark beban puncak. Untuk kapasitas produksi, ulangi pengukuran dengan jumlah agent dan client yang realistis.

## Cara mengukur ulang

```bash
# proses utama dan child hc
ps -o pid,etime,%cpu,%mem,rss,nlwp,cmd -p <pid-app>
ps --ppid <pid-app> -o pid,ppid,etime,%cpu,%mem,rss,cmd

# container tunnel
docker stats --no-stream cloudflare-tunnel
docker ps -s --filter name=cloudflare-tunnel

# disk
du -sh ~/projects/coding/herdr-iso-space
du -sh ~/projects/coding/herdr-iso-space/node_modules
wc -c public/index.html public/styles.css public/app.js public/iso-engine.js

# ukuran gzip
for f in public/index.html public/styles.css public/app.js public/iso-engine.js; do
  printf '%s %s -> %s\n' "$f" "$(wc -c < "$f")" "$(gzip -c "$f" | wc -c)"
done
```

Untuk pengukuran CPU yang lebih akurat, sampel `/proc/<pid>/stat` selama 5 detik seperti yang dipakai di laporan ini. Untuk byte WebSocket, hubungkan client `ws` ke `ws://127.0.0.1:7420/ws`, hitung `Buffer.byteLength` setiap pesan, lalu ekstrapolasi heartbeat 10 detik.
