# PRD: SnapVibe — Interactive Web Photobooth, Gacha Card & Creative Studio (Build from Scratch)

**Versi Dokumen:** 1.0 (Greenfield / From Scratch)  
**Target Eksekusi:** Antigravity / Modern Frontend Workflow  
**Tech Stack:** React 19 + TypeScript + Vite + Tailwind CSS + Framer Motion + Lucide React + HTML5 Canvas API (100% Client-Side, Privacy-First)

---

## 1. Ringkasan Produk & Visi

**SnapVibe** adalah aplikasi *web photobooth* interaktif berbasis *browser* (*mobile-first*) yang menggabungkan pengalaman foto cepat ala bilik foto (*photobooth*), koleksi **filter kamera kreatif & lucu secara real-time**, mekanik **Gacha Reveal ber-rarity**, serta **Studio Edit Kartu** yang sangat fleksibel.

Seluruh pemrosesan gambar, filter piksel, dan ekspor kartu berjalan **100% di sisi klien (*client-side*)** menggunakan HTML5 Canvas sehingga cepat, hemat biaya *server*, dan menjaga privasi foto pengguna (tidak ada foto yang diunggah ke *server*).

### Tujuan Utama
1. **Pengalaman UI/UX Hidup & Tactile:** Transisi antar layar yang mulus, animasi *spring* yang nyaman di ibu jari (*mobile-first*), efek *3D card tilt + holographic foil*, dan animasi *gacha* yang memicu rasa penasaran.
2. **Eksplorasi Filter Luas & Lucu:** Menyediakan filter estetik, retro, hingga filter distorsi lucu (*fisheye, wavy, mirror twin, 8-bit, thermal*, dll.) yang berjalan mulus di *live preview*.
3. **Kustomisasi Kartu Semaksimal Mungkin:** Menyediakan 10 varian template kartu estetik dengan kendali penuh atas teks, warna, font, tata letak tiap foto (*zoom/pan/swap/retake*), ornamen, stiker, dan *doodle*.

---

## 2. Alur Pengguna Utama (User Flow)

1. **Landing / Capture Screen:**
   - Pengguna membuka aplikasi → langsung disambut *viewport* kamera yang bersih (atau memilih mode **Upload dari Galeri** jika tidak ingin memakai kamera).
   - Pengguna memilih jumlah foto (default 3 atau 4 slot), mengatur *timer* (Off / 3s / 5s), mengaktifkan *mirror* atau *grid 3x3*, dan memilih filter (tab *Aesthetic / Retro / Lucu*) beserta intensitasnya.
   - Pengguna menekan tombol *Shutter* → *countdown* dengan suara *beep* + efek *flash* → hasil masuk ke *Shot Tray*. Pengguna bisa *retake* slot tertentu atau langsung klik **Buat Kartu**.
2. **Gacha Reveal Screen:**
   - Sistem secara acak menentukan *Rarity* kartu (*Common, Rare, Epic, SSR / Secret*) beserta bonus efek visualnya.
   - Animasi 3 fase berjalan: **Anticipation (bergetar)** → **Burst (kilatan + konfeti)** → **3D Card Flip** menampilkan kartu yang baru dicetak.
3. **Creative Editor Screen:**
   - Kartu tampil di area atas (`CardStage`) dengan efek **3D Perspective Tilt** dan kilauan *holographic* sesuai *rarity*.
   - Di area bawah/samping, pengguna bebas mengedit melalui 4 tab utama: **Card Studio** (template, teks, warna, font, atur foto, efek), **Stiker**, **Doodle**, dan **Export**.
4. **Export & Share:**
   - Pengguna memilih rasio ekspor (**Kartu Original**, **IG Story 9:16**, atau **Feed 4:5**), lalu klik **Download PNG** atau **Share Langsung** (Web Share API).

---

## 3. Spesifikasi Fitur Mendetail

### 3.1 Modul Kamera & Filter (`Capture Module`)
- **Input Fleksibel:** Mendukung `getUserMedia` (kamera depan/belakang) **dan** unggah foto dari galeri perangkat (`<input type="file" accept="image/*" multiple />`).
- **Kontrol Kamera:**
  - *Timer Toggle*: 0s (instan), 3s, 5s dengan *visual countdown* + suara *beep*.
  - *Mirror Toggle*: Membalik tampilan kamera depan secara horizontal.
  - *Grid Guide*: Garis bantu *rule-of-thirds* (3x3) opsional.
  - *Audio Mute Toggle*: Saklar global untuk suara *shutter*, *beep*, dan *gacha reveal*.
- **Shot Tray Interaktif:** Menampilkan *thumbnail* tiap slot foto yang sudah diambil. Pengguna dapat menekan satu slot untuk **Retake (ulang 1 slot)** atau **Ganti dari Galeri**.
- **Sistem Filter Kamera (3 Tab Kategori + Slider Intensitas `0%–100%`):**

| Kategori | Daftar Filter | Deskripsi Teknis (Canvas / `ImageData`) |
| :--- | :--- | :--- |
| **Aesthetic** | `Normal`, `Dreamy Glow`, `Soft Peach`, `Matcha Film`, `Clean Bright` | Penyesuaian kurva warna, *soft highlight bloom*, *warm/earthy tint*, dan *subtle contrast*. |
| **Retro & Color** | `CCD 2000s`, `Sunset Warmth`, `Noir Contrast`, `Vintage Sepia`, `Cyber Duotone` | *Cyan/magenta tint*, kontras tinggi hitam-putih + *grain*, pemetaan duotone. |
| **Lucu / Fun** | `Fisheye (Big Head)`, `Pinch (Tiny Face)`, `Mirror Twin`, `Kaleidoscope 4x`, `Wavy / Jelly`, `8-Bit GameBoy`, `Comic Pop Art`, `RGB Glitch / VHS`, `Thermal Vision`, `Kawaii Sparkle` | Distorsi koordinat polar (*barrel/pincushion*), refleksi simetris, gelombang sinusoidal, *downscale* blok piksel 4-warna, posterisasi + *edge outline*, *chromatic aberration* + *scanline*, gradien termal, dan overlay bintang *sparkle*. |

---

### 3.2 Modul Gacha & Interaksi 3D (`Gacha & Stage Module`)
- **Sistem Rarity:**
  - `Common` (50%) — *Matte finish*, border standar.
  - `Rare` (30%) — *Soft sheen*, kilauan cahaya halus.
  - `Epic` (15%) — *Prismatic foil*, aksen kilau ungu-biru.
  - `SSR / Secret` (5%) — *Full Rainbow Holographic Foil* + *sparkle* animasi + badge spesial.
- **Animasi Gacha 3 Fase (`GachaReveal`):**
  1. *Anticipation (0–0.8s):* Kartu tertutup bergetar makin cepat dengan aura warna *rarity*.
  2. *Burst (0.8–1.2s):* *Flash* putih lembut + ledakan partikel konfeti ringan.
  3. *Reveal Flip (1.2–1.8s):* Rotasi 3D `rotateY(180deg)` membuka kartu + animasi *stamp* untuk `RarityBadge`. (Sediakan tombol *Skip* kecil di pojok).
- **Interactive 3D Card Stage (`CardStage`):**
  - Merespons posisi kursor (desktop) atau sentuhan (mobile) dengan kemiringan 3D lembut (`±12deg`) dan kilauan *holographic* dinamis yang mengikuti sudut miring.
  - **Smart Lock:** Efek 3D tilt otomatis berhenti sementara saat pengguna sedang menggambar (*Doodle*) atau menggeser stiker (*Sticker*) agar editing tetap presisi.

---

### 3.3 Modul Card Studio — 10 Varian Template & Edit Maksimal (`Card Engine`)

#### A. 10 Varian Template Kartu
Seluruh template dirender secara prosedural di HTML5 Canvas resolusi tinggi (misal `1080 x 1620 px` atau rasio kartu *portrait* tajam):
1. **Y2K Cyber Chrome:** Aksen metalik/krom, ikon bintang Y2K, bingkai futuristik era 2000-an.
2. **Grunge Newspaper:** Gaya kliping koran *editorial*, tekstur kertas tua, tipografi *headline* tebal.
3. **Thermal Receipt:** Tampilan struk belanja panjang dengan tepi bergerigi, daftar *item* "vibe", dan barcode.
4. **Coquette Ribbon:** Nuansa lembut dengan aksen pita, bingkai renda tipis, dan palet pastel.
5. **Retro Grid Pop:** Gaya pop-art berpola kotak-kotak (*grid*), warna cerah, dan bayangan tegas (*hard shadow*).
6. **Idol / K-Pop Photocard:** Sudut *rounded* khas photocard, border mengilap, overlay *sparkle*, dan area tanda tangan di bawah.
7. **Polaroid / Instax Classic:** Margin bawah lebar untuk tulisan tangan, tekstur *paper grain*, dan bayangan dalam (*inner shadow*) pada slot foto.
8. **Campus / Cyber ID Card:** Format kartu member/mahasiswa lengkap dengan header *"MEMBER PASS"*, nomor ID otomatis, barcode, dan stempel *"VERIFIED"*.
9. **Manga / Comic Strip:** Panel komik garis hitam tegas, tekstur *screentone/halftone*, *action lines*, dan balon kata (*speech bubble*) untuk *caption*.
10. **35mm Vintage Film Strip:** Bingkai gelap dengan lubang *sprocket* di sisi kiri-kanan, nomor frame (`01A`, `02A`, `03A`), dan *timestamp* oranye klasik di pojok foto.

#### B. Fitur Edit Kartu Semaksimal Mungkin (5 Sub-Tab di `CardPanel`)
1. **Tab Template:** Grid pilihan 10 template dengan pratinjau cepat.
2. **Tab Teks:**
   - Input bebas untuk **Judul Kartu**, **Subtitle / Username** (`@nama`), dan **Tanggal**.
   - Tombol **"Acak Vibe Quote"** untuk mengisi *caption* otomatis secara kreatif.
3. **Tab Warna & Font:**
   - **Preset Palettes:** 6 tema warna cepat (*Default Template, Pastel Cream, Midnight Neon, Sakura, Matcha, Monochrome*).
   - **Custom Color Pickers:** Ubah bebas `backgroundColor`, `accentColor`, dan `textColor` + tombol *Reset Default*.
   - **Typography Picker (5 Google Fonts):** *Plus Jakarta Sans* (Clean), *Press Start 2P / VT323* (Retro Pixel), *Caveat* (Handwriting), *Playfair Display* (Editorial Serif), *Syne / Anton* (Bold Street).
4. **Tab Atur Foto (Per-Slot Controls):**
   - Pilih slot foto (1, 2, 3, dst.) → atur **Zoom (`1.0x–2.0x`)**, **Geser Posisi (`Offset X / Y`)**, dan **Flip Horizontal**.
   - **Swap Slot:** Tukar urutan foto antar slot dengan 1 klik.
   - **Replace / Retake:** Ganti foto pada slot tertentu dari galeri atau kembali ke kamera khusus slot tersebut.
5. **Tab Efek & Ornamen:**
   - Toggle *On/Off*: **Tanggal**, **Rarity Badge**, **Barcode / Ornamen**, dan **Sudut Membulat (*Rounded*)**.
   - Slider **Film / Paper Grain (`0%–100%`)**.

---

### 3.4 Modul Stiker, Doodle & Export
- **Sticker Layer:**
  - Kategori stiker: *Cute/Kawaii, Y2K/Cyber, Teks/Stempel, Doodle/Sparkle* (berbasis SVG/Vector agar tajam saat diekspor).
  - Interaksi langsung di atas kartu: *drag*, *resize*, *rotate*, *flip horizontal*, *duplicate*, *delete*, dan panduan *snap-to-center*.
  - Dilengkapi tombol **Undo / Redo**.
- **Doodle Layer:**
  - Kuas gambar bebas (*freehand*), pilihan warna kuas, ukuran kuas (*slider*), *glow brush* opsional, *eraser*, **Undo / Redo**, dan **Clear All**.
- **Export & Share Panel:**
  - Pilihan format kanvas ekspor:
    - **Original Card** (hanya kartu).
    - **IG Story (9:16)** (kartu diletakkan di tengah latar gradien/pola estetik yang serasi).
    - **IG Feed (4:5)**.
  - Tombol **Download PNG** (resolusi penuh, tajam) dan tombol **Share Langsung** menggunakan `navigator.share` (dengan *fallback* otomatis jika browser tidak mendukung).

---

## 4. Arsitektur & Struktur Folder Project (Dari 0)

```text
snapvibe/
├── index.html                        # Load Google Fonts & meta viewport mobile-first
├── package.json                      # react, react-dom, framer-motion, lucide-react, tailwindcss, vite, typescript
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx                       # Screen router + AnimatePresence transitions
    ├── index.css                     # Tailwind setup, holo shimmer, custom scrollbars, tactile keyframes
    ├── types/
    │   └── photobooth.ts             # Seluruh TypeScript interfaces & types
    ├── state/
    │   └── useSessionStore.ts        # State management (React Context/Reducer atau Zustand) + Undo/Redo history
    ├── config/
    │   ├── filters.ts                # Metadata 20+ filter & kategorinya (Aesthetic, Retro, Fun)
    │   ├── cardTemplates.ts          # Metadata 10 template, default colors, & slot layouts
    │   ├── fonts.ts                  # Definisi 5 Google Fonts untuk UI & Canvas
    │   ├── stickers.ts               # Daftar aset stiker SVG/Vector per kategori
    │   └── vibes.ts                  # Kumpulan quote & caption acak
    ├── hooks/
    │   ├── useCamera.ts              # Manajemen MediaStream, switch camera, error handling
    │   ├── useCaptureSequence.ts     # Logika countdown, flash, multi-shot capture
    │   └── useAudio.ts               # Web Audio API synth untuk shutter, countdown beep, & gacha reveal
    ├── lib/
    │   ├── pixelFilters.ts           # Engine pemrosesan ImageData (color + distorsi lucu)
    │   ├── captureFrame.ts           # Capture frame resolusi penuh + apply filter & mirror
    │   ├── exportCard.ts             # Composite akhir (Card + Stickers + Doodle + Ratio Backdrop) -> PNG / Share
    │   └── cardRenderer/
    │       ├── renderCard.ts         # Orchestrator utama renderer Canvas
    │       ├── canvasUtils.ts        # Helper: roundedRect, grain, barcode, text wrap, drawImageCoverWithTransform
    │       └── templates/
    │           ├── index.ts
    │           ├── y2kCyberChrome.ts
    │           ├── grungeNewspaper.ts
    │           ├── thermalReceipt.ts
    │           ├── coquetteRibbon.ts
    │           ├── retroGridPop.ts
    │           ├── kpopPhotocard.ts
    │           ├── polaroidClassic.ts
    │           ├── cyberIdCard.ts
    │           ├── mangaComicStrip.ts
    │           └── vintageFilm35mm.ts
    └── components/
        ├── ui/                       # Komponen dasar (Button, Slider, Tabs, ColorPicker, AudioToggle)
        ├── camera/
        │   ├── CaptureScreen.tsx
        │   ├── CameraViewport.tsx    # Live canvas preview, grid 3x3, flash overlay
        │   ├── FilterPicker.tsx      # 3 tab kategori filter + intensity slider
        │   ├── ShotTray.tsx          # Thumbnail slot + retake/upload per slot
        │   └── CameraErrorPanel.tsx  # Fallback ramah ke Upload Galeri jika izin kamera ditolak
        └── editor/
            ├── GachaReveal.tsx       # Animasi 3 fase (shake -> burst -> 3D flip)
            ├── EditorScreen.tsx      # Layout mobile-first (CardStage atas, Panel bawah)
            ├── CardStage.tsx         # 3D tilt, holographic foil, wrapper Canvas + Sticker + Doodle
            ├── RarityBadge.tsx
            ├── StickerLayer.tsx      # Interactive drag/scale/rotate + snap-to-center
            ├── DoodleLayer.tsx       # Interactive freehand canvas
            └── panels/
                ├── CardPanel.tsx     # 5 sub-tab: Template, Teks, Warna & Font, Atur Foto, Efek
                ├── StickerPanel.tsx
                ├── DoodlePanel.tsx
                └── ExportPanel.tsx
```

---

## 5. Data Model Utama (`src/types/photobooth.ts`)

```ts
export type AppScreen = 'capture' | 'gacha' | 'editor';
export type FilterCategory = 'aesthetic' | 'retro' | 'fun';
export type RarityTier = 'common' | 'rare' | 'epic' | 'ssr';
export type ExportRatio = 'original' | 'story_9_16' | 'feed_4_5';

export interface SlotTransform {
  zoom: number;       // 1.0 - 2.0
  offsetX: number;    // -100 to 100 (%)
  offsetY: number;    // -100 to 100 (%)
  flipX: boolean;
}

export interface CapturedShot {
  id: string;
  dataUrl: string;
  filterId: string;
  transform: SlotTransform;
}

export interface CardCustomization {
  templateId: string;
  title: string;
  subtitle: string;
  dateText: string;
  fontId: string;
  colors: {
    background: string | null; // null = pakai default template
    accent: string | null;
    text: string | null;
  };
  toggles: {
    showDate: boolean;
    showRarityBadge: boolean;
    showBarcode: boolean;
    roundedCorners: boolean;
  };
  grainIntensity: number; // 0 - 100
}

export interface StickerItem {
  id: string;
  stickerKey: string;
  x: number;          // normalized 0 - 1 terhadap lebar kartu
  y: number;          // normalized 0 - 1 terhadap tinggi kartu
  scale: number;
  rotation: number;   // degrees
  flipX: boolean;
}

export interface DoodleStroke {
  id: string;
  color: string;
  size: number;
  isEraser: boolean;
  points: Array<{ x: number; y: number }>; // normalized 0 - 1
}
```

---

## 6. Rencana Eksekusi Bertahap (Antigravity Roadmap)

Instruksikan AI/Agent untuk membangun project secara berurutan dalam **5 Fase** agar mudah diuji (`npm run dev` & `npm run build`) di setiap tahap:

### Phase 1: Project Setup, Design System & Core State
- Inisialisasi Vite + React + TypeScript + Tailwind CSS + Framer Motion + Lucide React.
- Muat 5 Google Fonts di `index.html` dan siapkan CSS variabel, efek *tactile*, serta *holographic shimmer* di `src/index.css`.
- Buat `src/types/photobooth.ts`, `src/state/useSessionStore.ts` (termasuk mekanisme Undo/Redo), dan `src/hooks/useAudio.ts` (synthesizer Web Audio API tanpa perlu file MP3 eksternal).

### Phase 2: Camera Engine, Gallery Upload & 20+ Filters (Termasuk Filter Lucu)
- Bangun `useCamera.ts`, `CaptureScreen.tsx`, `CameraViewport.tsx`, dan `ShotTray.tsx`.
- Implementasikan `src/lib/pixelFilters.ts` untuk seluruh filter **Aesthetic, Retro, dan Lucu/Fun** (*fisheye, pinch, mirrorTwin, kaleidoscope, wavy, pixel8bit, comicPop, rgbGlitch, thermal, kawaiiSparkle*).
- Pastikan *live preview* berjalan di 30–60fps (gunakan *preview buffer* teroptimasi untuk filter distorsi) dan hasil *capture* menggunakan resolusi penuh.
- Tambahkan *Upload Foto dari Galeri* sebagai alternatif penuh jika kamera tidak tersedia atau pengguna ingin memakai foto lama.

### Phase 3: Card Rendering Engine & 10 Varian Template
- Bangun `canvasUtils.ts` (`drawImageCoverWithTransform`, generator *barcode*, *grain overlay*, *rounded rect*, *text wrap*) dan `renderCard.ts`.
- Implementasikan ke-10 template di `src/lib/cardRenderer/templates/` agar semuanya membaca objek `CardCustomization` (custom colors, font, teks, toggles, grain, dan per-slot transform).
- Pastikan font menunggu `document.fonts.ready` sebelum merender ulang Canvas.

### Phase 4: Gacha Reveal, 3D Card Stage & Creative Editor
- Bangun `GachaReveal.tsx` (3 fase animasi + konfeti ringan + audio reveal) dan `CardStage.tsx` (3D tilt + *holographic foil* + *smart lock* saat mode edit aktif).
- Bangun `EditorScreen.tsx` beserta `CardPanel.tsx` (5 sub-tab lengkap + *swap* & *retake* per slot), `StickerLayer.tsx` + `StickerPanel.tsx`, dan `DoodleLayer.tsx` + `DoodlePanel.tsx` lengkap dengan **Undo/Redo**.

### Phase 5: High-Res Export, Sharing & Mobile QA
- Bangun `exportCard.ts` dan `ExportPanel.tsx` yang menggabungkan kanvas kartu, stiker (dengan koordinat *normalized* sehingga tajam di resolusi tinggi), coretan *doodle*, dan *backdrop* rasio (Original / IG Story 9:16 / Feed 4:5).
- Implementasikan Download PNG dan Web Share API (`navigator.share`).
- Jalankan `tsc --noEmit` dan `npm run build`, lalu uji responsivitas di *viewport* mobile (`375px–430px`) dan desktop.

---

## 7. Kriteria Kualitas & Non-Functional Requirements
- **Zero Backend Dependency:** Semua fitur berjalan 100% di *browser* (siap *deploy* instan ke Vercel).
- **Koordinat Normalized (`0..1`):** Posisi stiker dan titik *doodle* disimpan dalam rasio relatif `0..1` agar hasil ekspor resolusi tinggi (`1080px+`) 100% identik dengan tampilan di layar HP yang kecil.
- **Performa Filter Lucu:** Untuk filter distorsi berat (*fisheye, pinch, wavy*), gunakan *downscale* ringan pada buffer *live preview* jika FPS turun, namun tetap gunakan resolusi penuh saat `captureFrame.ts` dipanggil agar foto akhir tetap tajam.
- **Desain Bersih & Modern:** Hindari tampilan *generic* atau terlalu ramai; gunakan palet warna tenang, kontras teks yang jelas, dan ruang bernapas yang cukup agar fokus utama selalu tertuju pada kartu foto pengguna.