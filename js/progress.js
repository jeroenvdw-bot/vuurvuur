import { LEVELS } from "./levels.js";

const STORAGE_KEY = "vuurvuur.progress.v1";

const emptyProgress = () => ({
  unlocked: 1,
  lastPlayed: 1,
  levels: {}
});

function readProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw);
    return {
      ...emptyProgress(),
      ...parsed,
      levels: parsed.levels && typeof parsed.levels === "object" ? parsed.levels : {}
    };
  } catch {
    return emptyProgress();
  }
}

let progress = readProgress();

function writeProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Private mode or full storage: the game still works for this session.
  }
}

export function getProgress() {
  return progress;
}

export function setLastPlayed(levelId) {
  progress.lastPlayed = levelId;
  writeProgress();
}

export function levelRecord(levelId) {
  return progress.levels[String(levelId)] || null;
}

export function isLevelUnlocked(levelId) {
  return levelId <= progress.unlocked;
}

export function starsFor(level, stats) {
  let stars = 1;
  if (stats.hearts >= 2) stars += 1;
  if (stats.hearts === 3 && stats.extinguished >= Math.ceil(level.fires.length * 0.7)) {
    stars += 1;
  }
  return stars;
}

export function completeLevel(level, stats) {
  const stars = starsFor(level, stats);
  const key = String(level.id);
  const previous = progress.levels[key];
  const entry = {
    stars: Math.max(stars, previous?.stars || 0),
    bestTime: previous?.bestTime
      ? Math.min(previous.bestTime, stats.time)
      : stats.time,
    extinguished: Math.max(stats.extinguished, previous?.extinguished || 0),
    totalFires: level.fires.length
  };

  progress.levels[key] = entry;
  progress.unlocked = Math.max(
    progress.unlocked,
    Math.min(LEVELS.length, level.id + 1)
  );
  progress.lastPlayed = level.id;
  writeProgress();

  return { stars, entry };
}


