const IMAGE_FILES = {
  grass: "tiles/grass.png",
  dirt: "tiles/dirt.png",
  rock: "tiles/rock.png",
  bushSmall: "tiles/bush_small.png",
  bushBig: "tiles/bush_big.png",
  bushWide: "tiles/bush_wide.png",
  bushDark: "tiles/bush_dark.png",
  plant: "tiles/plant.png",
  plantAlt: "tiles/plant_alt.png",
  plank: "tiles/plank.png",
  plankAlt: "tiles/plank_alt.png",
  fence: "tiles/fence.png",
  barrierWood: "tiles/barrier_wood.png",
  barrierOrange: "tiles/barrier_orange.png",
  barrel: "tiles/barrel.png",
  crate: "tiles/crate.png",
  signWarning: "tiles/sign_warning.png",
  warningTriangle: "tiles/warning_triangle.png",
  lightRed: "tiles/light_red.png",
  lightBlue: "tiles/light_blue.png",
  pipe: "tiles/pipe.png",
  tankGreen: "tiles/tank_green.png",
  tankBlue: "tiles/tank_blue.png",
  water: "tiles/water.png",
  heartFull: "tiles/heart_full.png",
  heartEmpty: "tiles/heart_empty.png",
  heroA: "characters/hero_a.png",
  heroB: "characters/hero_b.png",
  heroC: "characters/hero_c.png",
  heroD: "characters/hero_d.png"
};

const AUDIO_FILES = {
  jump: "audio/jump.ogg",
  splash: "audio/splash.ogg",
  complete: "audio/complete.ogg",
  hit: "audio/hit.ogg",
  ui: "audio/ui.ogg",
  select: "audio/select.ogg",
  extinguish: "audio/extinguish.ogg",
  land: "audio/land.ogg",
  crackle: "audio/crackle.ogg"
};

function assetUrl(relativePath) {
  return new URL(`../assets/kenney/${relativePath}`, import.meta.url).href;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Kon afbeelding niet laden: ${src}`));
    image.src = src;
  });
}

async function loadFont(family, weight = "400") {
  if (!document.fonts || !document.fonts.load) return;
  await document.fonts.load(`${weight} 16px "${family}"`).catch(() => {});
}

export async function loadAssets(onProgress = () => {}) {
  const imageEntries = Object.entries(IMAGE_FILES);
  const audioEntries = Object.entries(AUDIO_FILES);
  const total = imageEntries.length + audioEntries.length + 2;
  let completed = 0;

  const report = () => {
    completed += 1;
    onProgress(Math.min(1, completed / total));
  };

  const images = {};
  await Promise.all(
    imageEntries.map(async ([key, path]) => {
      images[key] = await loadImage(assetUrl(path));
      report();
    })
  );

  const audio = {};
  await Promise.all(
    audioEntries.map(async ([key, path]) => {
      const response = await fetch(assetUrl(path), { cache: "force-cache" });
      if (!response.ok) throw new Error(`Kon geluid niet laden: ${path}`);
      audio[key] = await response.arrayBuffer();
      report();
    })
  );

  await Promise.all([
    loadFont("Kenney Pixel"),
    loadFont("Kenney Mono")
  ]);
  report();
  report();

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }

  return { images, audio };
}
