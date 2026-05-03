const questionNumberEl = document.querySelector("#questionNumber");
const levelEl = document.querySelector("#level");
const timeLeftEl = document.querySelector("#timeLeft");
const timeBarEl = document.querySelector("#timeBar");
const scoreEl = document.querySelector("#score");
const missCountEl = document.querySelector("#missCount");
const stageNameEl = document.querySelector("#stageName");
const enemyNameEl = document.querySelector("#enemyName");
const gamePanelEl = document.querySelector("#gamePanel");
const problemEl = document.querySelector("#problem");
const answerForm = document.querySelector("#answerForm");
const answerInput = document.querySelector("#answerInput");
const messageEl = document.querySelector("#message");
const soundButton = document.querySelector("#soundButton");
const restartButton = document.querySelector("#restartButton");

const TOTAL_QUESTIONS = 100;
const MAX_MISSES = 3;
const TIME_BY_ONES_DIGIT = {
  1: 19,
  2: 18,
  3: 17,
  4: 16,
  5: 15,
  6: 14,
  7: 13,
  8: 12,
  9: 11,
  0: 11,
};

const STAGES = [
  { name: "草原・旅立ちの丘", enemy: "ぷるぷるスライム", theme: "grass", species: "slime" },
  { name: "草原・古い森の入口", enemy: "森のゴブリン", theme: "grass", species: "goblin" },
  { name: "海・浅瀬の浜辺", enemy: "はさみクラブ", theme: "sea", species: "crab" },
  { name: "海・深海の神殿", enemy: "シーサーペント", theme: "sea", species: "serpent" },
  { name: "砂漠・風化した遺跡", enemy: "砂のゴーレム", theme: "desert", species: "golem" },
  { name: "砂漠・蜃気楼の祭壇", enemy: "ミラージュメイジ", theme: "desert", species: "mage" },
  { name: "マグマ・灼熱の洞窟", enemy: "ラーヴァビースト", theme: "magma", species: "beast" },
  { name: "マグマ・火竜の火口", enemy: "フレイムドラゴン", theme: "magma", species: "dragon" },
  { name: "城内・黒鉄の回廊", enemy: "暗黒騎士", theme: "castle", species: "knight" },
  { name: "城内・玉座の間", enemy: "魔王", theme: "castle", species: "demon" },
];

const BGM_PATTERNS = {
  grass: {
    melody: [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 329.63],
    bass: [130.81, 130.81, 196, 196, 146.83, 146.83, 196, 196],
  },
  sea: {
    melody: [293.66, 349.23, 440, 493.88, 440, 392, 349.23, 293.66],
    bass: [98, 146.83, 98, 146.83, 110, 164.81, 110, 164.81],
  },
  desert: {
    melody: [220, 261.63, 311.13, 329.63, 311.13, 261.63, 233.08, 220],
    bass: [110, 110, 82.41, 82.41, 98, 98, 82.41, 82.41],
  },
  magma: {
    melody: [196, 246.94, 293.66, 392, 369.99, 293.66, 246.94, 196],
    bass: [73.42, 73.42, 92.5, 92.5, 98, 98, 92.5, 92.5],
  },
  castle: {
    melody: [146.83, 185, 220, 277.18, 246.94, 220, 185, 164.81],
    bass: [73.42, 73.42, 61.74, 61.74, 55, 55, 61.74, 61.74],
  },
};

let correctCount = 0;
let score = 0;
let missCount = 0;
let currentProblem = null;
let questionStartedAt = 0;
let questionLimit = 19;
let currentRemaining = 19;
let timerId = 0;
let actionTimerId = 0;
let isCleared = false;
let isGameOver = false;
let isSoundOn = false;
let audioContext = null;
let bgmTimerId = 0;
let bgmStep = 0;
let dangerSoundPlayed = false;

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getQuestionNumber() {
  return correctCount + 1;
}

function getLevel() {
  return Math.min(10, Math.floor(correctCount / 10) + 1);
}

function getTimeLimit(questionNumber) {
  return TIME_BY_ONES_DIGIT[questionNumber % 10];
}

function makeDivisionProblem(divisorMin, divisorMax, answerMin, answerMax) {
  const divisor = randomInt(divisorMin, divisorMax);
  const answer = randomInt(answerMin, answerMax);
  return { text: `${divisor * answer} ÷ ${divisor}`, answer };
}

function makeSubtractionProblem(min, max) {
  const a = randomInt(min, max);
  const b = randomInt(min, a);
  return { text: `${a} - ${b}`, answer: a - b };
}

function makeProblem(level) {
  if (level <= 2) {
    const max = level === 1 ? 20 : 50;
    const a = randomInt(2, max);
    const b = randomInt(2, max);
    return { text: `${a} + ${b}`, answer: a + b };
  }

  if (level <= 4) {
    const max = level === 3 ? 80 : 150;
    return makeSubtractionProblem(2, max);
  }

  if (level <= 6) {
    const mode = randomInt(1, 3);
    if (mode === 1) {
      const a = randomInt(3, level === 5 ? 12 : 19);
      const b = randomInt(3, level === 5 ? 12 : 19);
      return { text: `${a} × ${b}`, answer: a * b };
    }
    if (mode === 2) {
      const a = randomInt(100, level === 5 ? 399 : 699);
      const b = randomInt(100, level === 5 ? 399 : 699);
      return { text: `${a} + ${b}`, answer: a + b };
    }
    return makeSubtractionProblem(100, level === 5 ? 499 : 899);
  }

  if (level <= 8) {
    const mode = randomInt(1, 4);
    if (mode === 1) {
      return makeDivisionProblem(2, 9, 112, level === 7 ? 699 : 999);
    }
    if (mode === 2) {
      const a = randomInt(200, 999);
      const b = randomInt(200, 999);
      return { text: `${a} + ${b}`, answer: a + b };
    }
    if (mode === 3) {
      return makeSubtractionProblem(200, 999);
    }
    return makeDivisionProblem(10, 24, 10, level === 7 ? 49 : 79);
  }

  const mode = randomInt(1, 6);
  if (mode === 1) {
    return makeDivisionProblem(2, 9, 112, 1111);
  }

  if (mode === 2) {
    const a = randomInt(300, 999);
    const b = randomInt(300, 999);
    return { text: `${a} + ${b}`, answer: a + b };
  }

  if (mode === 3) {
    return makeSubtractionProblem(300, 999);
  }

  if (mode === 4) {
    return makeDivisionProblem(10, 99, 10, 99);
  }

  if (mode === 5) {
    const a = randomInt(12, 29);
    const b = randomInt(12, 29);
    const c = randomInt(100, 499);
    return { text: `${a} × ${b} + ${c}`, answer: a * b + c };
  }

  const a = randomInt(300, 999);
  const b = randomInt(100, a);
  const c = randomInt(10, 99);
  return { text: `${a} - ${b} + ${c}`, answer: a - b + c };
}

function setMessage(text, type = "") {
  messageEl.textContent = text;
  messageEl.className = `message ${type}`.trim();
}

function getAudioContext() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioContext;
}

function playTone(frequency, duration, type = "square", volume = 0.05, delay = 0) {
  if (!isSoundOn) {
    return;
  }

  const context = getAudioContext();
  if (context.state === "suspended") {
    context.resume();
  }
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume * 2.4, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function playCorrectSound() {
  playTone(523.25, 0.1, "triangle", 0.09);
  playTone(659.25, 0.1, "triangle", 0.09, 0.08);
  playTone(987.77, 0.16, "square", 0.08, 0.16);
}

function playWrongSound() {
  playTone(196, 0.14, "sawtooth", 0.09);
  playTone(146.83, 0.18, "sawtooth", 0.08, 0.11);
}

function playDangerSound() {
  playTone(110, 0.08, "sawtooth", 0.035);
  playTone(82.41, 0.08, "sawtooth", 0.035, 0.09);
}

function playGameOverSound() {
  playTone(246.94, 0.18, "sawtooth", 0.06);
  playTone(185, 0.22, "sawtooth", 0.055, 0.18);
  playTone(123.47, 0.35, "sawtooth", 0.05, 0.38);
}

function playClearSound() {
  [523.25, 659.25, 783.99, 1046.5].forEach((note, index) => {
    playTone(note, 0.18, "triangle", 0.07, index * 0.12);
  });
}

function startBgm() {
  clearInterval(bgmTimerId);
  if (!isSoundOn) {
    return;
  }

  const playBgmStep = () => {
    const level = getLevel();
    const stage = STAGES[level - 1];
    const pattern = BGM_PATTERNS[stage.theme];
    const i = bgmStep % pattern.melody.length;
    const speedBoost = level >= 7 ? 1.18 : 1;
    playTone(pattern.bass[i], 0.22, "sawtooth", 0.055);
    playTone(pattern.melody[i] * speedBoost, 0.18, "square", 0.05, 0.04);
    if (level >= 9 && i % 2 === 0) {
      playTone(pattern.melody[(i + 2) % pattern.melody.length] * 1.5, 0.12, "triangle", 0.04, 0.1);
    }
    bgmStep += 1;
  };

  playBgmStep();
  bgmTimerId = setInterval(playBgmStep, 260);
}

async function toggleSound() {
  isSoundOn = !isSoundOn;
  soundButton.textContent = isSoundOn ? "BGM OFF" : "BGM ON";
  soundButton.setAttribute("aria-pressed", String(isSoundOn));

  if (isSoundOn) {
    const context = getAudioContext();
    await context.resume();
    playTone(880, 0.08, "triangle", 0.08);
    startBgm();
  } else {
    clearInterval(bgmTimerId);
  }
}

async function ensureSoundStarted() {
  if (isSoundOn) {
    return;
  }
  isSoundOn = true;
  soundButton.textContent = "BGM OFF";
  soundButton.setAttribute("aria-pressed", "true");
  const context = getAudioContext();
  await context.resume();
  startBgm();
}

function setBodyMode(level, ratio = 1) {
  const stage = STAGES[level - 1];
  document.body.className = `level-${level} theme-${stage.theme} enemy-${stage.species}`;
  if (ratio <= 0.45) {
    document.body.classList.add("tense");
  }
  if (ratio <= 0.25) {
    document.body.classList.add("danger");
  }
  if (ratio <= 0.12) {
    document.body.classList.add("critical");
  }
  if (ratio <= 3 / questionLimit && !isCleared && !isGameOver) {
    document.body.classList.add("enemy-windup");
  }
  document.body.style.setProperty("--danger", String(Math.max(0, 1 - ratio)));
}

function renderStage(level) {
  const stage = STAGES[level - 1];
  stageNameEl.textContent = stage.name;
  enemyNameEl.textContent = stage.enemy;
}

function renderScore() {
  scoreEl.textContent = score.toLocaleString("ja-JP");
}

function renderMisses() {
  missCountEl.textContent = missCount;
}

function renderStaticState() {
  const questionNumber = Math.min(getQuestionNumber(), TOTAL_QUESTIONS);
  const level = getLevel();
  questionNumberEl.textContent = questionNumber;
  levelEl.textContent = level;
  questionLimit = getTimeLimit(questionNumber);
  renderStage(level);
  setBodyMode(level);
}

function renderTimer() {
  if (isCleared || isGameOver) {
    return;
  }

  const elapsed = (performance.now() - questionStartedAt) / 1000;
  currentRemaining = Math.max(0, questionLimit - elapsed);
  const ratio = currentRemaining / questionLimit;
  const level = getLevel();

  timeLeftEl.textContent = currentRemaining.toFixed(1);
  timeBarEl.style.transform = `scaleX(${ratio})`;
  timeBarEl.style.background = ratio <= 0.25 ? "var(--warn)" : "var(--accent)";
  setBodyMode(level, ratio);

  if (currentRemaining <= 3 && !dangerSoundPlayed) {
    dangerSoundPlayed = true;
    playDangerSound();
  }

  if (currentRemaining <= 0) {
    registerMiss(true, "時間切れ。");
  }
}

function startTimer() {
  clearInterval(timerId);
  currentRemaining = questionLimit;
  dangerSoundPlayed = false;
  questionStartedAt = performance.now();
  renderTimer();
  timerId = setInterval(renderTimer, 50);
}

function nextQuestion() {
  clearTimeout(actionTimerId);
  gamePanelEl.classList.remove("hit-action", "wrong-action");
  renderStaticState();
  currentProblem = makeProblem(getLevel());
  problemEl.textContent = currentProblem.text;
  answerInput.value = "";
  answerInput.disabled = false;
  answerForm.querySelector("button").disabled = false;
  setMessage("");
  startTimer();
  requestAnimationFrame(() => answerInput.focus());
}

function addScoreForCorrect() {
  const nextCorrectCount = correctCount + 1;
  const timeBonus = Math.ceil(currentRemaining * 100);
  const streakBonus = nextCorrectCount * 10;
  const levelBonus = getLevel() * 50;
  const gained = timeBonus + streakBonus + levelBonus;
  score += gained;
  renderScore();
  return gained;
}

function registerMiss(changeProblem, message) {
  missCount += 1;
  renderMisses();
  playWrongSound();

  if (missCount >= MAX_MISSES) {
    gameOver(`ミスが3回になりました。${correctCount}問正解、スコア${score.toLocaleString("ja-JP")}でゲームオーバーです。`);
    return;
  }

  answerInput.value = "";
  gamePanelEl.classList.remove("wrong-action");
  void gamePanelEl.offsetWidth;
  gamePanelEl.classList.add("wrong-action");

  if (changeProblem) {
    nextQuestion();
    setMessage(`${message} ミス${missCount}/${MAX_MISSES}。新しい問題です。`, "error");
    return;
  }

  setMessage(`${message} ミス${missCount}/${MAX_MISSES}。同じ問題にもう一度挑戦できます。`, "error");
  answerInput.focus();
}

function playWrongAnswerAction() {
  answerInput.value = "";
  setMessage("不正解。ミスにはなりません。もう一度入力できます。", "error");
  gamePanelEl.classList.remove("wrong-action");
  void gamePanelEl.offsetWidth;
  gamePanelEl.classList.add("wrong-action");
  playWrongSound();
  answerInput.focus();
}


function playCorrectAction(gained) {
  clearInterval(timerId);
  answerInput.disabled = true;
  answerForm.querySelector("button").disabled = true;
  gamePanelEl.classList.remove("hit-action", "wrong-action");
  void gamePanelEl.offsetWidth;
  gamePanelEl.classList.add("hit-action");
  setMessage(`命中。+${gained.toLocaleString("ja-JP")}点`, "clear");
  playCorrectSound();

  actionTimerId = setTimeout(() => {
    gamePanelEl.classList.remove("hit-action");
    nextQuestion();
  }, 520);
}

function gameOver(message = `時間切れ。${correctCount}問正解、スコア${score.toLocaleString("ja-JP")}でゲームオーバーです。`) {
  isGameOver = true;
  clearInterval(timerId);
  clearTimeout(actionTimerId);
  gamePanelEl.classList.remove("hit-action");
  timeLeftEl.textContent = "0.0";
  timeBarEl.style.transform = "scaleX(0)";
  answerInput.value = "";
  answerInput.disabled = true;
  answerForm.querySelector("button").disabled = true;
  setBodyMode(getLevel(), 0);
  playGameOverSound();
  setMessage(message, "error");
}

function clearGame() {
  isCleared = true;
  clearInterval(timerId);
  clearTimeout(actionTimerId);
  gamePanelEl.classList.add("hit-action");
  questionNumberEl.textContent = TOTAL_QUESTIONS;
  levelEl.textContent = 10;
  timeLeftEl.textContent = "0.0";
  timeBarEl.style.transform = "scaleX(1)";
  problemEl.textContent = "CLEAR";
  answerInput.value = "";
  answerInput.disabled = true;
  answerForm.querySelector("button").disabled = true;
  setBodyMode(10, 1);
  playClearSound();
  setMessage(`100問クリアです。最終スコアは${score.toLocaleString("ja-JP")}です。`, "clear");
}

function handleAnswer(event) {
  event.preventDefault();
  ensureSoundStarted();

  if (isCleared || isGameOver || !currentProblem) {
    return;
  }

  const value = Number(answerInput.value.trim());
  if (!Number.isFinite(value)) {
    answerInput.value = "";
    setMessage("数字で入力してください。", "error");
    return;
  }

  if (value !== currentProblem.answer) {
    playWrongAnswerAction();
    return;
  }

  const gained = addScoreForCorrect();
  correctCount += 1;
  if (correctCount >= TOTAL_QUESTIONS) {
    clearGame();
    return;
  }

  playCorrectAction(gained);
}

function restartGame() {
  correctCount = 0;
  score = 0;
  missCount = 0;
  isCleared = false;
  isGameOver = false;
  clearTimeout(actionTimerId);
  gamePanelEl.classList.remove("hit-action", "wrong-action");
  renderScore();
  renderMisses();
  nextQuestion();
}

answerForm.addEventListener("submit", handleAnswer);
soundButton.addEventListener("click", toggleSound);
restartButton.addEventListener("click", restartGame);

restartGame();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // The game still works if offline caching is unavailable.
    });
  });
}
