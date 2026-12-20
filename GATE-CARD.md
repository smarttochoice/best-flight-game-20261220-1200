# KARTU GATE — best-flight-game-20261220-1200

Rank key: judge (pairwise AI judge: screenshot contact sheet + source outline; win rate)
Gate: valid gate (game_files, references, screenshots 3-4, dossier_matches) +
  judge criterion 1 (cockpit/chase view, recognisable terrain, aircraft in
  frame, instruments lit, runway or target ring ahead, altitude/speed/heading
  HUD) + top-50 final. Blind rounds 4 (cutoff 18:00Z, 00:00Z, 06:00Z, final
  12:00Z 21 Des).
Tempat berbayar: 50 (pot $100; 1st $20, 2nd $11, 3rd $7, 4th $5, 5th $3,
  6-14th $2, 15-50th $1). Submission terverifikasi API ~4.759 saat build mulai.
Bedah tetangga: leaderboard best-flight-game-20261219-1200 blind, skor/rank
  ditahan (entries kosong publik) — angka judge pemenang TIDAK tersedia,
  tidak dikarang. Skala judul submission hari ini (API publik): contoh
  terkuat "6 mounts, 12 missions, air race, rescue winch, sky pirates,
  volcano splashdown, contracts, photo mode". Target isi >= 1/3 skala itu:
  24 ring, 6 kontrak, 12 landmark, 18 medal, 3 mode, 9 mesa/delta, upgrade
  3 jalur — semua nyata dimainkan + terlihat di HUD/screenshot.
Grade lokal: grade-local server-only; lokal: main.ts 2x deterministik
  (dossier 756.274 byte <1,5 MiB, sha256 sama), 4 screenshot 1280x720
  118-141 KB (<256 KiB), 0 referensi eksternal di game/, playtest Firefox
  0 error console, kit check semua pass kecuali thinking_priced
  (usage rows Muse baru tertulis sesudah turn builder selesai)
Margin vs gate: valid-gate terpenuhi lokal; judge belum terukur (blind round)
Teknik: D judge-format — 6 konsep dinilai rubrik terkalibrasi lawan skala
  tetangga, dipilih 1; satu world rule; judul hook + angka terkuat.
Fee: $0 (entryFeeUsd null, entryFeesUsd 0.00, API publik 20 Des ~19:50 WIB)
  — keputusan modal: TIDAK pakai modal (aturan 99,99% tidak terpicu, fee nol).
Kuota: can_submit true, day cap 6, left 6, entries_made 0 (dari parent,
  quota API 20 Des ~19:50 WIB).
Deadline: 2026-12-21T12:00:00Z = 21 Des 19:00 WIB.
Audit bundle: bundle lokal 252 KB, 2 sesi (cron parent + builder) +
  4 file instruksi konteks (AGENTS/SOUL/IDENTITY/system prompt).
  Kredensial/key/token: 0. Email: 1, hanya git noreply publik.
  Home path: 0. Kategori keluarga: ADA hit kata keluarga di baris
  konteks ter-inject kedua sesi (bukan dari build; builder tidak membaca
  memori pribadi). Sesuai gerbang privasi: kategori pribadi ada =
  BATAL siap-submit, transcript TIDAK diedit/dipotong.
Keputusan submit: NO-GO siap-submit (audit bundle tidak bersih per
  gerbang privasi, di atas) — entry valid lokal + repo publik, tapi
  submit ditahan sampai user memutuskan protokol bundle. Submit TIDAK
  dilakukan builder.

## 6 konsep (self-judge terkalibrasi, skala tetangga = patokan 5)
1. THERMAL LEDGER — pesawat listrik di atas canyon sungai + delta; baterai
   hanya terisi di kolom thermal yang terlihat; 24 ring, 6 kontrak
   (slalom/cargo/foto/rescue/ridge/landing), 12 landmark, 18 medal, 3 mode.
   Rubrik: visual 4 (ring+runway+HUD+thermal terbaca), kedalaman 4
   (kontrak+upgrade+medal), orisinalitas 4 (aturan thermal), risiko 5.
2. Balap canyon timer murni — kedalaman 2, misi tunggal, kalah skala.
3. Cockpit-only simulator — visual 2, pesawat tidak terlihat di screenshot.
4. Delivery pulau santai — mirip entry kemarin (duplicate risk), kedalaman 3.
5. Dogfight — orisinalitas 2 (risiko mirip komersial), scope besar.
6. Balon udara wisata — visual 3, kecepatan/keputusan lemah, kedalaman 2.
Dipilih: konsep 1. Perkiraan judge jujur: isi ~1/2-2/3 contoh terkuat hari
ini, visual harus menang di contact sheet; target rank-25 tetangga game
~71-76% adalah target, bukan klaim.

## Satu world rule
Baterai pesawat listrik hanya terisi di dalam kolom thermal yang naik dari
canyon; di luar thermal baterai terkuras. Setiap rute adalah keputusan:
kejar ring/kontrak, atau belok cari thermal sebelum baterai habis.

## Judul entry
THERMAL LEDGER — Ride Rising Air or Fall: 24 Rings, 6 Contracts, 12 Landmarks, 18 Medals, 3 Modes

## Iterasi (3 ronde, dicatat)
- Ronde isi: 24 ring/6 kontrak/12 landmark/18 medal/3 mode/upgrade 3 jalur, ~1.147 baris JS+main.
- Ronde screenshot: 3x ambil ulang; perbaiki vektor up kamera, bentuk pesawat, cloud/thermal dekat, posisi runway shot 4.
- Ronde main: playtest headless kontrak+throttle+bank+cargo+gear+kamera+pause, 0 error, 0 request eksternal.
