# VuurVuur 🔥💧

Een korte, handgemaakte 2D-pixelplatformer voor **twee spelers op één smartphone of tablet**. Leg het toestel plat op tafel, rechtop in portretstand: de onderste speler springt, de bovenste speler richt en bedient de waterslang.

- **Onderste speler:** tik in het onderste vlak om te springen en spring onderweg naar zwevende waterflessen.
- **Bovenste speler:** houd vast in het bovenste vlak om te spuiten en sleep horizontaal om de waterstraal te richten.
- **Samen:** blus brandende obstakels of spring er op tijd overheen. Hoge vuurmuren móeten geblust worden.
- **Water is beperkt:** spuiten verbruikt water, flessen vullen de tank weer aan. Raakt de straal de onderste speler, dan vertraagt die even.
- **Doel:** haal alle vijf korte levels, verlies niet al je harten en verzamel sterren.

## Spelen

De game is volledig statisch: HTML, CSS, vanilla JavaScript en Canvas 2D. Er is geen build-stap en geen Node.js nodig.

Online spelen: **https://jeroenvdw-bot.github.io/vuurvuur/**

Lokaal draaien (service workers vereisen `http://` of `https://`):

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

De app is installeerbaar als PWA (manifest + service worker + offline cache) en vraagt waar ondersteund om volledig scherm en een wake lock tijdens het spelen.

## Levels

1. **Proeftuin** — kennismaken met springen en blussen.
2. **Houtstapel** — bredere branden vragen om een natte aanpak.
3. **Fabriek** — hoge vuurmuren kun je niet springen.
4. **Dorp in brand** — kies je doelen en bewaar water voor de muren.
5. **De grote brand** — de finale met een reusachtige brand.

Voortgang, sterren en beste tijden worden lokaal in `localStorage` bewaard.

## Projectstructuur

```
index.html               app-shell, HUD en bedieningsvlakken
css/style.css            pixel-art UI, portrait layout en overlays
js/main.js               boot, menu's, levelkeuze, resultaten, PWA-hooks
js/game.js               game loop, physics, vuur, water, particles, rendering
js/levels.js             vijf handgemaakte levels en vuurtypes
js/input.js              multitouch: richtvlak boven, springvlak onder
js/audio.js              WebAudio-effects en procedurele waterstraal
js/assets.js             image/audio/font-manifest en loader
js/progress.js           voortgang, ontgrendeling en sterren
js/pwa.js                service worker, install prompt, fullscreen, wake lock
manifest.webmanifest     PWA-manifest (portrait, standalone/fullscreen)
sw.js                    offline service worker met versie-cache
assets/                  Kenney CC0-assets, lettertypen, geluid en icons
```

## Techniek

- Zero-build, zero-dependency frontend.
- Canvas-resolutie 320×180, pixel-perfect geschaald met `image-rendering: pixelated`.
- Water gebruikt een vaste ballistische boog met een vaste vliegtijd; de horizontale vingerpositie bepaalt het doelpunt op de grond.
- De watertank is eindig; flessen hangen op springhoogte en vullen de tank aan.
- Multitouch via Pointer Events, met pointer capture per zone.
- Relatieve paden (`./`) zodat de app zowel op GitHub Pages in een subpad als lokaal werkt.
- GitHub Actions workflow publiceert de map automatisch naar GitHub Pages.

## Licentie

De spelcode is vrijgegeven onder de MIT-licentie (zie `LICENSE`). De gebruikte assets zijn CC0 van [Kenney.nl](https://kenney.nl); zie `CREDITS.md` en de licentieteksten in `assets/kenney/licenses/`.
