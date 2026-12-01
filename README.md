# Mat.

Šachová appka ve stylu chess.com, která skoro celá funguje **bez internetu** a má **hodně vzhledů** (seriózní i funny).

<p>
  <img src="docs/domu.png" width="200" alt="Domů">
  <img src="docs/hra-klasik.png" width="200" alt="Hra – Klasik">
  <img src="docs/hra-kresleny.png" width="200" alt="Hra – Kreslený">
  <img src="docs/hra-retro.png" width="200" alt="Hra – Retro">
</p>

## Co už funguje (v0.2)

**Offline**
- Hra proti počítači – 12 botů od Bramboráka (250) po engine Mat. (3000)
- **Trenéři** (Satoru Gojo, Trenérka Jana, Trenér Hugo) – hrají s tebou a hodnotí každý tah (nejlepší / dobrý / nepřesnost / chyba / hrubá chyba + lepší tah)
- **Hráči-osobnosti** (Kapitán Gambit, Šampion Max, Kouzelník Kryštof, Speedrun Sára, Babička Božena) s vlastními hláškami
- 2 hráči na jednom mobilu (volitelně otáčení šachovnice)
- Šachové úlohy + denní úloha + série dní
- Analýza partie s enginem přímo v mobilu (eval bar, nejlepší pokračování, import FEN/PGN)
- Rozehrané partie se ukládají a jde v nich pokračovat
- Časovač, zápis tahů (české zkratky), vrácení tahu, nápověda, otočení šachovnice, hodnocení pozice, proměna pěšce, tah tapnutím i přetažením

**Styly**
- Seriózní: Klasik, Velmistr, Geometrie
- Funny: Kreslený (figurky s očima, co se lekají), Retro 8-bit / PIXEL („INSERT COIN“), Neon
- Každý styl mění barvy, šachovnici, figurky a fonty; funny styly mají bota, který kecá
- Šachovnici a sadu figurek jde nakombinovat zvlášť

**Online** – zatím jen připravená obrazovka a datové typy (`src/online/types.ts`).

## Spuštění

```bash
npm install
npm run dev      # vývoj
npm run build    # produkční build do dist/
npm run preview  # náhled buildu
```

`npm run engine` (spouští se samo před `dev` i `build`) zkopíruje Stockfish z `node_modules` do `public/engine/`.

## Technologie

- **Vite + React + TypeScript**, Android přes **Capacitor**, na webu PWA (`vite-plugin-pwa`) – po prvním otevření se vše uloží do cache a appka jede offline; jde „přidat na plochu“
- **chess.js** – pravidla
- **Stockfish 19 lite (WASM, single-thread)** ve Web Workeru – boti, nápověda, analýza. Single-thread verze nepotřebuje speciální hlavičky, takže běží i na GitHub Pages
- Fonty jsou přibalené přes `@fontsource` (fungují offline)
- Data (partie, nastavení, statistiky) v `localStorage`

## Struktura

```
src/
  chess/       engine (Stockfish), boti, úlohy, pomocné funkce
  components/  šachovnice, figurky, UI prvky
  screens/     Domů, Nová hra, Hra, Úlohy, Analýza, Přátelé, Styly, Profil
  theme/       styly (themes.ts) a sady figurek (pieces.ts)
  store/       ukládání do zařízení
  online/      typy pro budoucí online režim
design/        původní návrhy z Claude Design (obrazovky + SVG figurky)
```

Nový styl = přidat položku do `THEMES` v `src/theme/themes.ts` (+ případně CSS úpravy `[data-theme='…']` v `src/index.css`).

## Android APK

Appka je zabalená přes **Capacitor** (složka `android/`). APK se staví v GitHub Actions (`.github/workflows/android.yml`), Android Studio není potřeba:

- každý push do `main` → APK jako artifact v záložce **Actions**
- **Release**: Actions → *Android APK* → *Run workflow* → zaškrtnout **Vydat release**. Vytvoří tag `v<verze z package.json>` a release s `Mat-<verze>.apk`. (Funguje i push tagu `v*`.)

Nová verze: zvýšit `version` v `package.json`, pushnout a spustit workflow s „Vydat release“.

**Podpis:** klíč není v repu. Workflow ho bere z GitHub Secrets (Settings → Secrets and variables → Actions):
`ANDROID_KEYSTORE_BASE64` (keystore v base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
Bez nich se postaví debug APK – jde nainstalovat, ale další verze se přes ni nenainstaluje (každý build má jiný klíč). Keystore si dobře zálohuj, bez něj nejde vydat aktualizaci.

Lokálně (s Android SDK): `npm run android:sync` a pak `cd android && ./gradlew assembleRelease` (podpis přes `android/keystore/keystore.properties`, který je v `.gitignore`).

## Další kroky

- [ ] Online: účty, přátelé, stav online, realtime tahy (Supabase Realtime / vlastní WebSocket server)
- [ ] Chat a rychlé hlášky (GG, LOL, Bruh…), nabídka remízy, odveta, vzdání online
- [ ] Víc úloh (import z databáze Lichess puzzles)
- [ ] Zvuky a animace tahů
