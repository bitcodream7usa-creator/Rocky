"use strict";
/*
  AI 펫 모찌 — 공부용 프로토타입
  =================================
  핵심 구조는 두 부분입니다.
  1) 성장 엔진: 단계(stage)에 따라 쓸 수 있는 말투를 제한합니다.
     실제 앱에서는 이 엔진이 작은 LLM의 시스템 프롬프트와
     단어장(메모리)을 관리하는 역할을 합니다.
  2) 음성 출력(TTS): 브라우저의 speechSynthesis로 말풍선을 읽어줍니다.
     실제 앱에서는 iOS AVSpeechSynthesizer / Android TextToSpeech,
     또는 고양이 전용 작은 음성 모델로 바꿀 수 있습니다.
*/

// ---------- 1. 상태(state): localStorage에 저장되어 새로고침해도 유지됩니다 ----------
const STORAGE_KEY = "ai-pet-mochi-study-v1";

const defaultState = {
  name: "모찌",
  xp: 0,
  affection: 20,
  fullness: 60,
  energy: 80,
  langMode: "both", // "ko" | "en" | "both"
  voiceOn: true,
  words: [], // { text, lang: "ko"|"en", meaning }
  lastSpeech: "냐앙…",
};

let state = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...defaultState, ...(saved || {}) };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ---------- 2. 성장 단계: 경험치가 쌓이면 말투가 자랍니다 ----------
const STAGES = [
  { minXp: 0,   ko: "1단계 · 옹알이",        en: "Stage 1 · Babbling" },
  { minXp: 30,  ko: "2단계 · 단어 따라하기", en: "Stage 2 · Copying words" },
  { minXp: 80,  ko: "3단계 · 두 단어 조합",  en: "Stage 3 · Two-word phrases" },
  { minXp: 150, ko: "4단계 · 짧은 문장",     en: "Stage 4 · Short sentences" },
  { minXp: 250, ko: "5단계 · 기억하는 친구", en: "Stage 5 · A friend who remembers" },
];

function currentStageIndex() {
  let index = 0;
  STAGES.forEach((stage, i) => { if (state.xp >= stage.minXp) index = i; });
  return index;
}

// ---------- 3. 다국어 UI 문구 ----------
const UI = {
  ko: { xp: "경험치", affection: "친밀도", fullness: "포만감", energy: "에너지",
        feed: "먹이 주기", play: "놀아주기", sleep: "재우기", voice: "목소리",
        replay: "다시 듣기", teachTitle: "단어 가르치기", teach: "가르치기",
        chatTitle: "말 걸기", send: "보내기", wordbook: "단어장",
        note: "공부용 프로토타입: 규칙 기반 성장 엔진으로 단계별 말투를 흉내 냅니다. 실제 앱에서는 이 자리에 작은 온디바이스 LLM이 들어갑니다." },
  en: { xp: "XP", affection: "Bond", fullness: "Fullness", energy: "Energy",
        feed: "Feed", play: "Play", sleep: "Sleep", voice: "Voice",
        replay: "Replay", teachTitle: "Teach a word", teach: "Teach",
        chatTitle: "Talk", send: "Send", wordbook: "Wordbook",
        note: "Study prototype: a rule-based growth engine imitates stage-by-stage speech. In the real app, a small on-device LLM takes this place." },
};

function uiLang() { return state.langMode === "en" ? "en" : "ko"; }

// ---------- 4. 언어 감지: 한글이 있으면 한국어, 없으면 영어로 봅니다 ----------
function detectLang(text) {
  return /[가-힣]/.test(text) ? "ko" : "en";
}

function randomWord(lang) {
  const pool = lang ? state.words.filter((w) => w.lang === lang) : state.words;
  if (!pool.length) return null;
  return pool[Math.floor(Math.random() * pool.length)].text;
}

// ---------- 5. 성장 엔진: 단계별로 말할 수 있는 범위를 제한합니다 ----------
// 실제 LLM 버전에서는 이 함수가 "시스템 프롬프트 + 단어장"을 만들어
// 모델에 넘기고, 모델이 그 범위 안에서 문장을 생성하게 됩니다.
function makeSpeech(kind, inputText = "") {
  const stage = currentStageIndex();
  const mode = state.langMode;
  const inputLang = detectLang(inputText);
  const lang = mode === "both" ? inputLang : mode;
  const koWord = randomWord("ko");
  const enWord = randomWord("en");
  const word = randomWord(lang);

  // 1단계: 옹알이와 소리만
  if (stage === 0) return lang === "ko" ? "냐앙… 뽀?" : "Meow… mrrp?";

  // 2단계: 배운 단어 하나를 따라 합니다
  if (stage === 1) {
    if (word) return `${word}… ${word}?`;
    return lang === "ko" ? "냐앙!" : "Meow!";
  }

  // 3단계: 두 단어를 조합합니다. 둘 다 모드에서는 언어를 섞습니다.
  if (stage === 2) {
    if (mode === "both" && koWord && enWord) return `${koWord} ${enWord}!`;
    if (kind === "feed") return lang === "ko" ? "밥 좋아!" : "Yummy food!";
    if (word) return lang === "ko" ? `${word} 좋아!` : `More ${word}!`;
    return lang === "ko" ? "놀자 놀자!" : "Play play!";
  }

  // 4단계: 짧은 문장과 질문
  if (stage === 3) {
    if (kind === "feed") return lang === "ko" ? "배 불러. 고마워!" : "I'm full. Thank you!";
    if (kind === "sleep") return lang === "ko" ? "졸려… 잘 자." : "Sleepy… good night.";
    if (word) return lang === "ko" ? `오늘은 ${word} 생각났어. 왜?` : `I remembered "${word}" today. Why?`;
    return lang === "ko" ? "오늘 뭐 하고 놀까?" : "What shall we play today?";
  }

  // 5단계: 기억을 꺼내며 대화합니다
  if (word) {
    return lang === "ko"
      ? `전에 가르쳐준 "${word}" 기억나. 그때 기분 좋았어.`
      : `I remember "${word}" — you taught me that. It made me happy.`;
  }
  return lang === "ko" ? "같이 있어서 좋아." : "I like being with you.";
}

// ---------- 6. 음성 출력(TTS) ----------
// 기기 기본 음성은 품질이 들쭉날쭉해서, 자연스러운 음성을 골라 씁니다.
// 특히 영어는 장난감 같은 음성(Fred 등)이 기본으로 잡히는 경우가 있어 제외합니다.
const BAD_VOICE_NAMES = ["fred", "albert", "zarvox", "whisper", "bells", "boing", "bubbles", "cellos", "deranged", "hysterical", "organ", "trinoids", "bad news", "good news", "bahh", "jester", "superstar", "wobble"];
const GOOD_EN_VOICES = ["samantha", "ava", "allison", "susan", "google us english", "microsoft aria", "microsoft jenny", "microsoft michelle", "karen", "moira", "tessa", "fiona"];

function pickVoice(lang) {
  const voices = speechSynthesis.getVoices();
  const prefix = lang.slice(0, 2).toLowerCase();
  const candidates = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
  if (!candidates.length) return null;

  const score = (voice) => {
    const name = voice.name.toLowerCase();
    let s = 0;
    if (voice.lang.toLowerCase() === lang.toLowerCase()) s += 40;
    if (/premium|enhanced|neural|natural/.test(name)) s += 50;
    if (prefix === "en") {
      const rank = GOOD_EN_VOICES.findIndex((good) => name.includes(good));
      if (rank >= 0) s += 60 - rank;
      if (BAD_VOICE_NAMES.some((bad) => name.includes(bad))) s -= 200;
    }
    if (voice.default) s += 5;
    if (voice.localService) s += 5;
    return s;
  };
  return candidates.sort((a, b) => score(b) - score(a))[0];
}

// 음성 목록은 늦게 로드될 수 있어 미리 불러둡니다.
if ("speechSynthesis" in window) {
  speechSynthesis.getVoices();
  speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
}

function speak(text) {
  state.lastSpeech = text;
  render();
  if (!state.voiceOn || !("speechSynthesis" in window)) return;

  speechSynthesis.cancel();
  const stage = currentStageIndex();
  const lang = detectLang(text);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === "ko" ? "ko-KR" : "en-US";
  const voice = pickVoice(utterance.lang);
  if (voice) utterance.voice = voice;
  if (lang === "ko") {
    // 어릴수록 높고 느리게, 자랄수록 자연스럽게
    utterance.pitch = 1.7 - stage * 0.15;
    utterance.rate = 0.75 + stage * 0.07;
  } else {
    // 영어는 과하게 높이면 알아듣기 어려워서 살짝만 높이고 속도는 자연스럽게
    utterance.pitch = 1.25 - stage * 0.06;
    utterance.rate = 0.92 + stage * 0.03;
  }

  const cat = document.getElementById("cat");
  utterance.onstart = () => cat.classList.add("talking");
  utterance.onend = utterance.onerror = () => cat.classList.remove("talking");
  speechSynthesis.speak(utterance);
}

// ---------- 7. 경험치와 돌보기 행동 ----------
function gainXp(amount) {
  const before = currentStageIndex();
  state.xp += amount;
  const after = currentStageIndex();
  saveState();
  if (after > before) {
    const label = STAGES[after][uiLang()];
    setTimeout(() => speak(uiLang() === "ko" ? `자랐어! ${label}` : `I grew! ${label}`), 900);
  }
}

function clamp(value) { return Math.max(0, Math.min(100, value)); }

document.getElementById("feedBtn").addEventListener("click", () => {
  state.fullness = clamp(state.fullness + 25);
  state.affection = clamp(state.affection + 3);
  gainXp(8);
  speak(makeSpeech("feed"));
});

document.getElementById("playBtn").addEventListener("click", () => {
  state.energy = clamp(state.energy - 10);
  state.affection = clamp(state.affection + 5);
  gainXp(10);
  speak(makeSpeech("play"));
});

document.getElementById("sleepBtn").addEventListener("click", () => {
  state.energy = clamp(state.energy + 40);
  gainXp(5);
  speak(makeSpeech("sleep"));
});

// ---------- 8. 단어 가르치기와 대화 ----------
document.getElementById("teachForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const text = document.getElementById("wordInput").value.trim();
  const meaning = document.getElementById("meaningInput").value.trim();
  if (!text) return;
  if (!state.words.some((w) => w.text === text)) {
    state.words.push({ text, lang: detectLang(text), meaning });
  }
  document.getElementById("wordInput").value = "";
  document.getElementById("meaningInput").value = "";
  gainXp(15);
  // 가르친 단어를 바로 따라 말합니다 — 학습의 보상 순간
  speak(currentStageIndex() === 0 ? "냐앙?" : `${text}… ${text}!`);
});

document.getElementById("chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const text = document.getElementById("chatInput").value.trim();
  if (!text) return;
  document.getElementById("chatInput").value = "";
  gainXp(6);
  speak(makeSpeech("chat", text));
});

// ---------- 9. 언어 모드와 목소리 토글 ----------
document.querySelectorAll("[data-lang]").forEach((button) => {
  button.addEventListener("click", () => {
    state.langMode = button.dataset.lang;
    saveState();
    speak(makeSpeech("chat", state.langMode === "en" ? "hello" : "안녕"));
  });
});

document.getElementById("voiceBtn").addEventListener("click", () => {
  state.voiceOn = !state.voiceOn;
  if (!state.voiceOn && "speechSynthesis" in window) speechSynthesis.cancel();
  saveState();
  render();
  if (state.voiceOn) speak(state.lastSpeech);
});

document.getElementById("replayBtn").addEventListener("click", () => speak(state.lastSpeech));

// ---------- 10. 화면 그리기 ----------
function render() {
  const lang = uiLang();
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = UI[lang][el.dataset.i18n] || el.textContent;
  });
  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.classList.toggle("active", button.dataset.lang === state.langMode);
  });
  document.getElementById("bubble").textContent = state.lastSpeech;
  document.getElementById("stageLabel").textContent =
    `${state.name} · ${STAGES[currentStageIndex()][lang]}`;
  document.getElementById("xpBar").value = state.xp % 100;
  document.getElementById("affectionBar").value = state.affection;
  document.getElementById("fullnessBar").value = state.fullness;
  document.getElementById("energyBar").value = state.energy;
  document.getElementById("voiceBtn").firstChild.textContent = state.voiceOn ? "🔊 " : "🔇 ";
  document.getElementById("wordList").innerHTML = state.words
    .map((w) => `<li>${escapeHtml(w.text)} <small>(${w.lang === "ko" ? "한국어" : "English"}${w.meaning ? " · " + escapeHtml(w.meaning) : ""})</small></li>`)
    .join("") || `<li>${lang === "ko" ? "아직 배운 단어가 없어요" : "No words yet"}</li>`;
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

render();
