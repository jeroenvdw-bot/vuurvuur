import { loadAssets } from "./assets.js";
import { AudioEngine } from "./audio.js";
import { Game } from "./game.js";
import { InputController } from "./input.js";
import { LEVELS, levelById } from "./levels.js";
import {
  completeLevel,
  getProgress,
  isLevelUnlocked,
  levelRecord,
  setLastPlayed
} from "./progress.js";
import {
  canInstall,
  enterGameMode,
  isIos,
  isStandalone,
  leaveGameMode,
  promptInstall,
  setupPwa
} from "./pwa.js";

const overlay = document.getElementById("overlay");
const hud = document.getElementById("hud");
const hudLevel = document.getElementById("hud-level");
const hudHearts = document.getElementById("hud-hearts");
const hudWater = document.getElementById("hud-water");
const hudWaterFill = document.getElementById("hud-water-fill");
const hudFires = document.getElementById("hud-fires");
const hudTime = document.getElementById("hud-time");
const pauseButton = document.getElementById("pause-button");
const stageToast = document.getElementById("stage-toast");
const bootProgress = document.getElementById("boot-progress");
const bootLabel = document.getElementById("boot-label");
const canvas = document.getElementById("game");
const topZone = document.getElementById("top-zone");
const bottomZone = document.getElementById("bottom-zone");

let assets;
let audio;
let game;
let input;
let currentScreen = "boot";
let currentLevelId = 1;
let toastTimeout = null;

function formatTime(seconds) {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

function starSvg(active, extraClass = "") {
  return `<svg class="star ${active ? "is-on" : ""} ${extraClass}" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 .7 7.6 4l3.7.5-2.7 2.6.7 3.7L6 9.1 2.7 10.8l.7-3.7L.7 4.5 4.4 4Z"/></svg>`;
}

function levelCardStars(stars) {
  return `<span class="stars">${Array.from({ length: 3 }, (_, index) => {
    return starSvg(index < stars, index < stars ? "stars__on" : "");
  }).join("")}</span>`;
}

function showBootError(error) {
  currentScreen = "error";
  overlay.classList.add("is-open");
  overlay.innerHTML = `
    <section class="screen screen--boot">
      <div class="boot-mark">VUUR<span>VUUR</span></div>
      <p>De game kon niet worden geladen.</p>
      <p class="menu-footer">${String(error?.message || error || "Onbekende fout")}</p>
      <button class="btn btn--primary" data-action="reload">Opnieuw proberen</button>
    </section>
  `;
}

function openOverlay(markup, options = {}) {
  overlay.innerHTML = markup;
  overlay.classList.add("is-open");
  overlay.classList.toggle("is-clear", Boolean(options.clear));
  const firstFocusable = overlay.querySelector("button:not(:disabled), a[href]");
  if (firstFocusable) {
    requestAnimationFrame(() => firstFocusable.focus({ preventScroll: true }));
  }
}

function closeOverlay() {
  overlay.classList.remove("is-open", "is-clear");
  overlay.innerHTML = "";
}

function hideHud() {
  hud.hidden = true;
  pauseButton.hidden = false;
  clearStageToast();
}

function showHud() {
  hud.hidden = false;
}

function clearStageToast() {
  if (toastTimeout) {
    clearTimeout(toastTimeout);
    toastTimeout = null;
  }
  stageToast.classList.remove("is-visible");
  stageToast.textContent = "";
}

function stageNotification(message, duration = 900) {
  clearStageToast();
  stageToast.textContent = message;
  stageToast.classList.add("is-visible");
  toastTimeout = setTimeout(() => {
    stageToast.classList.remove("is-visible");
    toastTimeout = null;
  }, duration);
}

function updateHud(state) {
  if (hud.hidden) return;
  hudLevel.textContent = `LEVEL ${state.levelId}`;
  hudHearts.innerHTML = Array.from({ length: state.maxHearts }, (_, index) => {
    const source = index < state.hearts
      ? "./assets/kenney/tiles/heart_full.png"
      : "./assets/kenney/tiles/heart_empty.png";
    return `<img class="hud__heart" src="${source}" alt="">`;
  }).join("");
  hudHearts.setAttribute("aria-label", `${state.hearts} van ${state.maxHearts} levens`);
  const water = Math.max(0, Math.min(state.maxWater, state.water ?? state.maxWater));
  const waterPercent = Math.round((water / Math.max(1, state.maxWater)) * 100);
  hudWaterFill.style.width = `${waterPercent}%`;
  hudWater.setAttribute("aria-valuemax", String(state.maxWater));
  hudWater.setAttribute("aria-valuenow", String(Math.round(water)));
  hudWater.setAttribute("aria-valuetext", `${Math.round(water)} van ${state.maxWater} water`);
  hudWater.classList.toggle("is-low", waterPercent <= 20);
  hudFires.textContent = `${state.extinguished}/${state.totalFires}`;
  hudFires.title = `${state.extinguished} van ${state.totalFires} branden geblust`;
  hudTime.textContent = formatTime(state.time);
}

function installButtonMarkup() {
  if (isStandalone()) return "";
  if (canInstall()) {
    return `<button class="install-pill" data-action="install">Installeer app</button>`;
  }
  if (isIos()) {
    return `<button class="install-pill" data-action="ios-install">Zet op beginscherm</button>`;
  }
  return "";
}

function showMenu() {
  currentScreen = "menu";
  game.stop();
  hideHud();
  leaveGameMode();
  const progress = getProgress();
  const unlocked = progress.unlocked;
  const allDone = LEVELS.every((level) => progress.levels[String(level.id)]);
  const installMarkup = installButtonMarkup();

  openOverlay(`
    <section class="screen screen--menu">
      <div class="title-art" aria-hidden="true">
        <div class="title-flame"></div>
        <img class="title-art__hero" src="./assets/kenney/characters/hero_c.png" alt="">
        <div class="title-water"><span></span><small>WATER</small></div>
      </div>

      <div class="logo-wrap">
        <h1 class="logo">VUUR<span class="logo__water">VUUR</span><span class="logo__spark"></span></h1>
        <p class="tagline">${
          allDone
            ? "Alle branden zijn bedwongen. <strong>Jullie zijn een echt blusteam.</strong>"
            : "Eén scherm, twee helden. <strong>Spring over het vuur of blus het samen.</strong>"
        }</p>
      </div>

      <div class="menu-actions">
        <button class="btn btn--primary" data-action="play">Spelen</button>
        <button class="btn btn--water" data-action="levels">Levels</button>
      </div>

      <div class="control-cards">
        <div class="control-card control-card--bottom">
          <svg class="control-card__icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3 5.5 10h4v11h5V10h4L12 3Z" fill="#ffd36a"/>
          </svg>
          <div><strong>ONDER: SPRINGEN</strong><span>Tik om over vuur te springen en waterflessen te pakken.</span></div>
        </div>
        <div class="control-card control-card--top">
          <svg class="control-card__icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2c0 0-7 8-7 13a7 7 0 0 0 14 0C19 10 12 2 12 2Z" fill="#6ee3ff"/>
          </svg>
          <div><strong>BOVEN: BLUSSEN</strong><span>Houd vast en sleep om te richten. De watertank is beperkt.</span></div>
        </div>
      </div>

      <div class="menu-footer">
        <span>Assets: <a href="https://kenney.nl" target="_blank" rel="noopener">Kenney.nl</a> · CC0</span>
        ${installMarkup}
        <button class="install-pill install-pill--plain" data-action="mute">${audio.muted ? "Geluid: uit" : "Geluid: aan"}</button>
        <span>v1.0</span>
      </div>
    </section>
  `);
}

function showLevels() {
  currentScreen = "levels";
  game.stop();
  hideHud();
  leaveGameMode();
  const progress = getProgress();
  const cards = LEVELS.map((level) => {
    const unlocked = isLevelUnlocked(level.id);
    const record = levelRecord(level.id);
    return `
      <button class="level-card" data-action="level" data-level="${level.id}" ${unlocked ? "" : "disabled"}>
        <span class="level-card__number">${level.id}</span>
        <span class="level-card__body">
          <span class="level-card__name">${level.name}</span>
          <span class="level-card__meta">
            ${levelCardStars(record?.stars || 0)}
            <span>${record?.bestTime ? formatTime(record.bestTime) : "Nog niet gehaald"}</span>
          </span>
        </span>
        ${unlocked ? "" : `<span class="level-card__lock" aria-label="Vergrendeld"></span>`}
        ${record?.bestTime ? `<span class="level-card__best">${record.extinguished}/${record.totalFires} geblust</span>` : ""}
      </button>
    `;
  }).join("");

  openOverlay(`
    <section class="screen screen--levels">
      <div class="screen-head">
        <div>
          <h2>KIES EEN LEVEL</h2>
          <p>${progress.unlocked} van ${LEVELS.length} vrijgespeeld</p>
        </div>
        <button class="btn btn--ghost btn--small" data-action="menu">Terug</button>
      </div>
      <div class="level-grid">${cards}</div>
      <div class="screen-actions">
        <button class="btn btn--primary" data-action="play">Verder spelen</button>
      </div>
      <div class="menu-footer">
        <span>Haal sterren door weinig schade te nemen en genoeg branden te blussen.</span>
      </div>
    </section>
  `);
}

function showIntro(levelId) {
  const level = levelById(levelId);
  if (!isLevelUnlocked(level.id)) {
    showLevels();
    return;
  }
  currentScreen = "intro";
  currentLevelId = level.id;
  game.stop();
  hideHud();
  leaveGameMode();
  const record = levelRecord(level.id);

  openOverlay(`
    <section class="screen screen--intro">
      <div class="panel">
        <p class="kicker">LEVEL ${level.id} VAN ${LEVELS.length}</p>
        <h2>${level.name}</h2>
        <p class="panel__tagline">${level.tagline}</p>
        <ul class="tips">
          ${level.intro.map((tip) => `<li>${tip}</li>`).join("")}
        </ul>
        ${record ? `<p class="menu-footer">Beste resultaat: ${levelCardStars(record.stars)} · ${formatTime(record.bestTime)}</p>` : ""}
        <div class="screen-actions">
          <button class="btn btn--primary" data-action="start-level" data-level="${level.id}">Start level</button>
          <button class="btn btn--ghost" data-action="levels">Levels</button>
        </div>
      </div>
    </section>
  `);
}

function beginLevel(levelId) {
  const level = levelById(levelId);
  if (!isLevelUnlocked(level.id)) {
    showLevels();
    return;
  }

  currentScreen = "playing";
  currentLevelId = level.id;
  setLastPlayed(level.id);
  closeOverlay();
  showHud();
  clearStageToast();
  game.loadLevel(level.id);
  game.start();
  audio.unlock();
  enterGameMode();
}

function pauseGame() {
  if (game.state !== "playing") return;
  game.pause();
  input.cancelAll();
  clearStageToast();
  currentScreen = "pause";
  const level = levelById(currentLevelId);

  openOverlay(`
    <section class="screen screen--intro">
      <div class="panel panel--pause">
        <p class="kicker">LEVEL ${level.id}</p>
        <h2>PAUZE</h2>
        <p class="panel__tagline">Even op adem komen. Het water wacht.</p>
        <div class="screen-actions">
          <button class="btn btn--primary" data-action="resume">Doorgaan</button>
          <button class="btn" data-action="restart">Opnieuw</button>
          <button class="btn btn--ghost" data-action="mute">${audio.muted ? "Geluid: uit" : "Geluid: aan"}</button>
          <button class="btn btn--ghost" data-action="levels">Levels</button>
        </div>
      </div>
    </section>
  `);
}

function resumeGame() {
  closeOverlay();
  currentScreen = "playing";
  game.resume();
  enterGameMode();
}

function showResult(stats) {
  const level = levelById(stats.levelId);
  const previous = levelRecord(level.id);
  const { stars, entry } = completeLevel(level, stats);
  const isNewBest = !previous || stars > previous.stars;
  const isLast = level.id === LEVELS.length;
  const allDone = LEVELS.every((item) => {
    const record = levelRecord(item.id);
    return record && record.stars > 0;
  });
  currentScreen = "result";
  leaveGameMode();
  clearStageToast();

  const nextButton = !isLast
    ? `<button class="btn btn--primary" data-action="next">Volgende level</button>`
    : `<button class="btn btn--primary" data-action="levels">Bekijk je sterren</button>`;

  openOverlay(`
    <section class="screen screen--result">
      <div class="panel">
        <p class="kicker">LEVEL ${level.id} VOLTOOID</p>
        <div class="result-art">
          <img class="result-art__hero" src="./assets/kenney/characters/hero_c.png" alt="">
          <div class="title-water"><span></span></div>
        </div>
        <h2>${isLast && allDone ? "GEWELDIG!" : "GOED GEBLUST!"}</h2>
        <p class="panel__tagline">${
          isLast && allDone
            ? "Je hebt alle vijf de levels uitgespeeld. Het vuur heeft geen kans meer."
            : isNewBest
              ? "Nieuw sterrenrecord! Blijf samenwerken voor de laatste ster."
              : "Level gehaald. Probeer minder schade te nemen voor meer sterren."
        }</p>
        <div class="result-stars" aria-label="${entry.stars} van 3 sterren">
          ${Array.from({ length: 3 }, (_, index) => starSvg(index < entry.stars)).join("")}
        </div>
        <div class="result-stats">
          <div class="result-stat"><span>Tijd</span><strong>${formatTime(stats.time)}</strong></div>
          <div class="result-stat"><span>Geblust</span><strong>${stats.extinguished}/${stats.totalFires}</strong></div>
          <div class="result-stat"><span>Harten</span><strong>${stats.hearts}/3</strong></div>
        </div>
        <div class="screen-actions">
          ${nextButton}
          <button class="btn" data-action="restart">Opnieuw</button>
          <button class="btn btn--ghost" data-action="levels">Levels</button>
        </div>
      </div>
    </section>
  `);
}

function showGameOver(stats) {
  const level = levelById(stats.levelId);
  currentScreen = "gameover";
  leaveGameMode();
  clearStageToast();
  openOverlay(`
    <section class="screen screen--result">
      <div class="panel">
        <p class="kicker">LEVEL ${level.id}</p>
        <h2>AFGEBRAND</h2>
        <p class="panel__tagline">De vlammen waren te snel. Richt de slang iets eerder en houd de straal op de hoge vuurmuren.</p>
        <div class="result-stats">
          <div class="result-stat"><span>Tijd</span><strong>${formatTime(stats.time)}</strong></div>
          <div class="result-stat"><span>Geblust</span><strong>${stats.extinguished}/${stats.totalFires}</strong></div>
          <div class="result-stat"><span>Harten</span><strong>0/3</strong></div>
        </div>
        <div class="screen-actions">
          <button class="btn btn--primary" data-action="restart">Opnieuw proberen</button>
          <button class="btn btn--ghost" data-action="levels">Levels</button>
          <button class="btn btn--ghost" data-action="menu">Menu</button>
        </div>
      </div>
    </section>
  `);
}

function showIosInstallHelp() {
  currentScreen = "ios-install";
  openOverlay(`
    <section class="screen screen--intro">
      <div class="panel">
        <p class="kicker">INSTALLEREN OP IPHONE / IPAD</p>
        <h2>ZET OP JE BEGINSCHERM</h2>
        <ul class="tips">
          <li>Tik in Safari op het deel-icoon onderaan of bovenin.</li>
          <li>Kies "Zet op beginscherm".</li>
          <li>Start VuurVuur daarna als een echte app, zonder adresbalk.</li>
        </ul>
        <div class="screen-actions">
          <button class="btn btn--primary" data-action="menu">Terug</button>
        </div>
      </div>
    </section>
  `);
}

function toggleMute() {
  if (!audio) return;
  audio.unlock();
  audio.toggleMuted();
  document.querySelectorAll('[data-action="mute"]').forEach((button) => {
    button.textContent = audio.muted ? "Geluid: uit" : "Geluid: aan";
  });
}

overlay.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  event.preventDefault();
  audio?.unlock();

  const action = button.dataset.action;
  const levelId = Number(button.dataset.level);

  if (action !== "mute") audio?.play("ui", 0.2, 1.02);

  switch (action) {
    case "play": {
      const progress = getProgress();
      showIntro(progress.unlocked);
      break;
    }
    case "levels":
      showLevels();
      break;
    case "level":
      showIntro(levelId);
      break;
    case "start-level":
      beginLevel(levelId);
      break;
    case "menu":
      showMenu();
      break;
    case "resume":
      resumeGame();
      break;
    case "restart":
      showIntro(currentLevelId);
      break;
    case "next":
      showIntro(Math.min(LEVELS.length, currentLevelId + 1));
      break;
    case "pause":
      pauseGame();
      break;
    case "mute":
      toggleMute();
      break;
    case "install":
      promptInstall();
      break;
    case "ios-install":
      showIosInstallHelp();
      break;
    case "reload":
      window.location.reload();
      break;
    default:
      break;
  }
});

pauseButton.addEventListener("click", () => {
  audio?.unlock();
  pauseGame();
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && game && game.state === "playing") {
    pauseGame();
  }
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Escape" && game) {
    if (game.state === "playing") {
      event.preventDefault();
      pauseGame();
    } else if (game.state === "paused") {
      event.preventDefault();
      resumeGame();
    }
  }
});

async function boot() {
  try {
    assets = await loadAssets((progress) => {
      bootProgress.style.width = `${Math.max(4, Math.round(progress * 100))}%`;
      if (progress > 0.74) {
        bootLabel.textContent = "Waterdruppels en vonken klaarzetten…";
      } else if (progress > 0.42) {
        bootLabel.textContent = "Vuur blussen, sterren tellen…";
      }
    });

    audio = new AudioEngine(assets.audio);
    game = new Game(canvas, assets, audio, {
      onHud: updateHud,
      onComplete: showResult,
      onGameOver: showGameOver,
      onToast: stageNotification
    });
    input = new InputController({ topZone, bottomZone, game });

    setupPwa({
      onInstallAvailable: () => {
        if (currentScreen === "menu") showMenu();
      },
      onInstalled: () => {
        if (currentScreen === "menu") showMenu();
      }
    });

    audio.setMuted(audio.muted);
    showMenu();

    if (new URLSearchParams(location.search).has("debug")) {
      window.__vuurvuur = {
        get game() { return game; },
        get audio() { return audio; },
        get screen() { return currentScreen; },
        showMenu,
        showLevels,
        showIntro,
        beginLevel,
        pauseGame,
        resumeGame
      };
    }
  } catch (error) {
    console.error(error);
    showBootError(error);
  }
}

boot();
