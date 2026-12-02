# Mat.

Šachová appka ve stylu chess.com, která skoro celá funguje **bez internetu** a má **hodně vzhledů** (seriózní i funny).

<p>
  <img src="docs/domu.png" width="200" alt="Domů">
  <img src="docs/hra-klasik.png" width="200" alt="Hra – Klasik">
  <img src="docs/hra-kresleny.png" width="200" alt="Hra – Kreslený">
  <img src="docs/hra-retro.png" width="200" alt="Hra – Retro">
</p>

## Co už funguje (v0.3)

**Hraní (offline)**
- 12 botů, 3 trenéři (hodnotí každý tah), 5 hráčů-osobností, vlastní soupeři s fotkou a hláškami
- Varianty: klasické, Šachy 960, Král kopce, Tři šachy, Atomové šachy
- 2 hráči na 1 mobilu, hra z libovolné pozice (editor), kampaň 20 soupeřů
- Zvuky, vibrace, animace tahů, premove, nabídka remízy, rychlé hlášky botovi, plačící figurky v Kresleném stylu
- Časovač, zápis tahů (CZ/EN), vrácení tahu, nápověda, otočení, hodnocení pozice

**Trénink**
- Rozbor partie: přesnost v %, graf, brilantní / nejlepší / … / hrubá chyba, lepší tah
- 1017 úloh (17 základních + 1000 z databáze Lichess, CC0), rating úloh, denní úloha, Puzzle Rush
- 10 lekcí pro začátečníky, 11 zahájení k natrénování, 7 koncovek
- Analýza s enginem (nastavitelná hloubka a počet variant), název zahájení

**Profil**
- Elo proti botům, statistiky podle barvy, nejhranější zahájení, průměr chyb
- 23 odznaků, historie partií + export PGN, záloha a obnova dat

**Styly** – 12 stylů (6 seriózních/funny + Anime, Halloween, Vánoce, Bloky, Kostky, Vesmír – odemykají se za odznaky a kampaň), vlastní styl z barev, šachovnice a figurky zvlášť.

**Jazyky** – čeština a angličtina (Profil → Nastavení).

**Další** – kontrola nové verze APK, rozložení na šířku pro tablety. Online s kamarády zatím ne.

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
