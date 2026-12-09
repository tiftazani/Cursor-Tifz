# Kunci: konteks untuk Claude Code

Proyek aktif adalah `kunci/`, bukan aplikasi di root repo. Baca `kunci/HANDOFF.md`
pada awal sesi. Baca `kunci/docs/MAINTENANCE.md` sebelum menyentuh area terkait.
Kedua dokumen berdiri sendiri; tidak membutuhkan memori atau tools Hermes.

## Batas kerja

- Repo lokal: `/Users/tiftazani/Documents/Hermes-AI/Kunci`.
- Folder aplikasi: `/Users/tiftazani/Documents/Hermes-AI/Kunci/kunci`.
- Branch: `cursor/kunci-password-manager-4eaf`. Periksa git lagi sebelum bekerja.
- Jangan sentuh `cuan-yuk-guys/`. Jangan merge ke `main`.
- Jangan commit, push, stash, checkout ulang branch, atau reset kecuali diminta.
- Ada commit lokal yang belum dikirim. Jangan mengganti tree ini dengan clone remote.
- Jangan hapus file untracked milik pekerjaan sebelumnya tanpa persetujuan.
- Script npm di root menjalankan Cuan Yuk Guys. Semua perintah Kunci harus dari `kunci/`.

## Cara kerja

Baca definisi dan pemanggil sebelum mengedit. Pakai fitur bawaan atau dependency yang
sudah terpasang. Buat perubahan sekecil mungkin. Jangan refactor area lain.
Untuk bug, tambahkan tes yang gagal karena bug itu, lalu perbaiki kedua sisi bila ada
salinan web dan ekstensi. Jangan memutasi kode sementara saat build/deploy berjalan.

Sebelum menyatakan selesai, dari `kunci/` jalankan berurutan:

```sh
npx tsc -b
npx vitest run
npm run lint
npm run build
```

Perubahan UI/ekstensi perlu uji browser selain unit test. Tes yang membaca teks source
bukan bukti perilaku UI. Laporkan apa yang diuji dan apa yang belum terbukti.
`npm run build` dapat mengubah PNG hasil generator; cek git diff dan jangan ikutkan
perubahan aset yang tidak diminta. Jangan memakai reporter Vitest `basic`.

## Data dan keamanan

- Jangan meminta, menerima, mencetak, atau memasukkan master password, recovery key,
  password tersimpan, token helper, kode OTP, atau API key melalui percakapan/log.
- Jangan membuka `.env`, credential files, isi `~/.kunci/`, storage vault pengguna,
  atau profil browser pribadi untuk mengambil rahasia.
- Gunakan vault contoh dan profil browser terpisah untuk tes. Pengguna membuka vault
  nyata sendiri; ukur struktur/jumlah saja, bukan isi entri.
- Enkripsi terjadi di klien. Cloud menyimpan ciphertext, bukan vault plaintext.
- Ada pengecualian lama: fitur kirim recovery key lewat email melewatkan key ke Worker
  dan penyedia email. Jangan menyebut alur itu zero-knowledge penuh.
- Jangan mengubah format blob, kunci enkripsi, origin allowlist, atau aturan lock tanpa
  tes migrasi/round-trip dan kajian dampak kehilangan data.
- Fitur tim belum dibuat. `TEAM-SECURITY-DESIGN.md` hanya proposal, bukan fitur selesai.

## Produk dan komunikasi

Jawab Bahasa Indonesia dengan kalimat pendek. Mulai dari hasil, bukan basa-basi.
Jangan mengarang hasil tes, angka, pengalaman, atau sumber. Bedakan fakta dan dugaan.
Pengguna meminta bukti nyata dan pemeriksaan regresi, bukan sekadar build hijau.

Sebelum perubahan tampilan baru, tunjukkan mockup hasil render browser dan tunggu
persetujuan. Pertahankan arah dashboard personal v2 yang sudah ada; jangan otomatis
mengganti dengan iterasi mockup terakhir. Uji desktop/tablet/ponsel serta dua tema.

## Rilis

Kunci memakai Cloudflare Worker `kunci`, bukan Surge, Netlify, atau Vercel.
Tidak ada deployment yang diperlukan untuk perubahan dokumentasi/tes saja.
Untuk perubahan runtime yang akan dirilis: ikuti urutan versi, tes, build, deploy,
restart helper bila perlu, lalu cek bundle LIVE dalam `HANDOFF.md`.
Jangan mengubah secret cloud yang sudah ada tanpa permintaan.

## Status migrasi dari Claude Code (15 Okt 2026)

### Konteks teknis
- Repo GitHub `tiftazani/Cursor-Tifz`. `main` punya histori yang tidak berkaitan (berisi cuan-yuk-guys, laundry-ops, .github), jadi PR dari branch kerja tidak bisa di-merge; PR #6 sudah CLOSED atas permintaan user.
- Akses: https://kunci.tiftazani-cuciin.workers.dev (email + OTP, lalu master password); helper lokal http://127.0.0.1:8780 (`/health` versi 1.4.13 saat dicek 3 Des 2026); situs Netlify lama `kunci-tifta` sudah dihapus (18 Nov 2026).
- Output Bash kadang tercampur hook graft; arahkan output tes ke log di /tmp lalu baca dari sana.
- Tes tidak boleh memanggil Worker produksi. Timeout tes tidak diatasi dengan menaikkan batas waktu.
- Warning lint `startNew` di `AppShell.tsx:138` dinilai false positive (function declaration ter-hoist); dibiarkan.
- Harness e2e ekstensi lama di /tmp/kunci-ext-e2e/run.mjs sudah hilang. Harness sementara terbaru (bisa hilang juga): `$TMPDIR/opencode/kunci-picker/run.mjs` (picker login, `chrome.runtime` palsu, 3 akun contoh). Tidak ada tes DOM di repo; Vitest berjalan di mode node.
- Helper: LaunchAgent `com.kunci.daemon` (`RunAtLoad`, `KeepAlive`). Item "node" di Login Items → Allow in the Background harus menyala; saat `disallowed`, helper tidak jalan setelah reboot. Bila helper hidup tapi UI 000 atau versi kosong di `/health`, `launchctl kickstart -k gui/$(id -u)/com.kunci.daemon`. Bila tidak terdaftar, `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.kunci.daemon.plist`. Penyebab EPERM ke `~/Documents` belum terbukti.
- Rilis runtime: bump versi (lihat HANDOFF), gate, commit, `npm run deploy` (bukan `wrangler deploy`), cek hash bundle LIVE, lalu pengguna reload ekstensi di Brave.
- Kredensial hanya di vault terenkripsi (IndexedDB `kunci-vault`, blob di Worker `kunci`); tidak ada file plaintext.

### Pekerjaan pending
- [x] Race antara tulisan ekstensi dan `persist()` web di `VaultContext.tsx`: selesai 3 Des 2026 (lihat riwayat). Blob ekstensi kini masuk `persistChain` dan digabung lewat `mergeVaults`; `vault-merge.test.ts` ikut gate penuh tanpa `--exclude`.
- [ ] Perbaikan race di atas sudah di-deploy (3 Des 2026, version `2127206f`), tetapi belum diuji di Brave asli dengan ekstensi unpacked.
- [ ] Pencocokan host persis (1.4.14, 9 Des 2026) belum diuji di Brave asli. Entri yang URL-nya domain induk tidak lagi muncul di subdomain; pengguna perlu menambah URL subdomain atau menyimpan ulang.
- [ ] Batas merge: daftar id yang dihapus permanen hanya di memori sesi; setelah reload, perlindungan bergantung pada batas `savedAt` awal sesi. Simpanan ekstensi yang tiba persis saat pulihkan cadangan bisa memasukkan lagi salinan entri yang lebih baru.
- [ ] Bug UI lama (ada sejak sebelum perbaikan race): sesudah simpan entri baru, `startNew` di `AppShell.tsx` meminta `confirmDiscard`. Bila dibatalkan, form tetap mode "baru" dengan id yang sudah tersimpan; simpan lagi menghasilkan dua entri ber-id sama. Belum diperbaiki.
- [ ] Untracked lain: `.ignore` (graft) dan `kunci/.audit/port-ab.mjs`, `kunci/.audit/port-live.mjs`. Jangan hapus tanpa persetujuan.
- [ ] Belum diuji: Brave asli, situs nyata, sinkronisasi cloud. Khusus: buka ekstensi dari aplikasi (1.4.12) dan tombol Batal di picker login (1.4.13) belum dicek di Brave dengan vault asli.
- [ ] Helper hidup sendiri setelah reboot belum terbukti sejak izin background dinyalakan.
- [ ] Ekstensi hanya ikut terbuka saat master password diketik di aplikasi; sesi hasil refresh tidak membukanya (key non-extractable). dek melewati `postMessage`; jalur lebih aman: `externally_connectable` dengan ID ekstensi tetap.
- [ ] Fitur tim masih proposal; recovery email belum zero-knowledge penuh; belum ada audit kriptografi independen.
- [ ] User perlu memindahkan sesi ke label sidebar "Kunci" secara manual.

### Riwayat sesi
- 2026-10-09 — Migrasi Kunci dari Hermes — gate hijau (tsc, vitest 485/485, lint 0 error, build hash sama dengan LIVE); commit `cb6aa4d` (handoff + `/graft/` di .gitignore), `ef3ca9f` (tes audit background ekstensi dibuat offline), `a2a1ce3` (`rewrapWithPassword` memperbarui savedAt; vitest 486/486), semua di-push; e2e ekstensi 17/17; thread Bugbot di-resolve; PR #6 ditutup.
- Okt–Des 2026 (opencode) — `29aaa96` ekstensi terbuka saat app di-unlock (1.4.12); `3700c22` helper tidak crash saat file UI gagal dibaca (`helper/static-file.mjs`); `e4a36ce` Netlify `kunci-tifta` dihapus permanen; `ec35fd2` tombol Batal di picker login (1.4.13). Gate: tsc 0, vitest 493/493 (tanpa vault-merge), lint 0, build 0. Deploy LIVE Worker version `4ca3aa30-efda-42e6-ba17-b119a4c316fc`, bundle `index-Bs3rIaKv.js` sama hash dengan `dist`. Semua di-push; HEAD = origin = `ec35fd2`.
- 2026-12-03 (Claude Code via T3 Code) — `3efac2f` memperbarui AGENTS.md. Lalu perbaikan race ekstensi vs web: `src/lib/vault-merge.ts` (versi baru diambil yang `updatedAt`-nya lebih baru, `lastUsedAt` diambil yang paling akhir, sampah web menang, id yang dihapus permanen tidak hidup lagi, entri lokal ber-id ganda tidak dilebur) dan integrasi di `VaultContext.tsx` (listener ekstensi di dalam `persistChain`, `persist()` menggabungkan simpanan ekstensi yang datang belakangan, blob di bawah batas sesi diabaikan). Gate: tsc 0, vitest 73 file/503 tes, lint 0 error (11 warning lama), build 0, PNG tidak berubah. Uji browser Playwright headless dengan vault sintetis dan `/api` serta port 8780 dijawab lokal: 12/12 lulus; harness sama pada kode HEAD lama gagal (login ekstensi hilang). Harness di scratch sesi, bukan di repo. Commit `13c0225`, di-push dan di-deploy (Worker version `2127206f`, bundle `index-BsWxfMHc.js` sama hash dengan `dist`).
- 2026-12-09 (Claude Code via T3 Code) — Pencocokan login jadi host persis, ekstensi 1.4.14 (lihat HANDOFF). Tes baru `tests/match-exact-host.test.ts` gagal 7/15 pada kode lama; empat tes lama yang menetapkan aturan subdomain disesuaikan.
