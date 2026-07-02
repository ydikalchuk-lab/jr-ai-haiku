"use strict";

const LANGS = [
  { code: "uk", label: "Українська", native: "Українська" },
  { code: "en", label: "English", native: "English" },
  { code: "ja", label: "Japanese", native: "日本語" },
  { code: "pl", label: "Polski", native: "Polski" },
  { code: "de", label: "Deutsch", native: "Deutsch" },
  { code: "fr", label: "Français", native: "Français" },
  { code: "es", label: "Español", native: "Español" },
  { code: "it", label: "Italiano", native: "Italiano" },
  { code: "pt", label: "Português", native: "Português" },
  { code: "zh", label: "Chinese", native: "中文" },
  { code: "ko", label: "Korean", native: "한국어" },
  { code: "ar", label: "Arabic", native: "العربية" },
];

const SPICE_LABELS = [
  "Спокій",
  "Легкість",
  "Гра",
  "Гострота",
  "Вогонь",
  "Полум'я",
  "Шаленство",
];

const WASABI_DOT_ICONS = ["🌶️", "🌶️", "🌶️", "🌶️", "🌶️", "🌶️"];

// hue-rotate transforms the red pepper through green→yellow→orange→crimson
const WASABI_DOT_HUES = [120, 90, 55, 25, 5, 0];

const state = {
  keywords: "",
  lang: "",
  spice: 0,
  langOpen: false,
  resultState: "empty",
  errorMsg: "",
  lines: [],
  doneLang: "",
  doneSpice: "",
  history: [],
  activeHistoryId: null,
};

const els = {};

function labelOf(code) {
  const lang = LANGS.find((item) => item.code === code);
  return lang ? lang.label : "";
}

function cap(value) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function phrases() {
  return state.keywords
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatTime(date) {
  const now = new Date();
  const diff = Math.floor((now - date) / 60000);
  if (diff < 1) return "щойно";
  if (diff < 60) return diff + " хв тому";
  const hours = Math.floor(diff / 60);
  if (hours < 24) return hours + " год тому";
  return date.toLocaleDateString("uk-UA");
}

// ====== RENDER ======

function renderEmpty() {
  els.resultStage.innerHTML = `
    <div class="empty-state">
      <div class="empty-ring"></div>
      <div class="empty-title">Немає хайку</div>
      <div class="empty-copy">Введіть ключові слова та натисніть «Згенерувати хайку»</div>
    </div>
  `;
  els.doneMeta.classList.add("is-hidden");
  els.doneActions.classList.add("is-hidden");
}

function renderLoading() {
  els.resultStage.innerHTML = `
    <div class="loader">
      <div class="loader-ring"></div>
      <div class="loader-text">Складаю рядки…</div>
    </div>
  `;
  els.doneMeta.classList.add("is-hidden");
  els.doneActions.classList.add("is-hidden");
}

function renderError() {
  els.resultStage.innerHTML = `
    <div class="error-state">
      <div class="error-icon">!</div>
      <div class="error-text"></div>
    </div>
  `;
  els.resultStage.querySelector(".error-text").textContent = state.errorMsg;
  els.doneMeta.classList.add("is-hidden");
  els.doneActions.classList.add("is-hidden");
}

function renderDone() {
  els.resultStage.innerHTML = '<div class="done-state"></div>';
  const wrap = els.resultStage.querySelector(".done-state");

  state.lines.forEach((line, i) => {
    const item = document.createElement("div");
    item.className = "haiku-line";
    item.style.animationDelay = (i * 0.15) + "s";
    item.textContent = line;
    wrap.append(item);
  });

  els.doneMeta.innerHTML = "";
  const lang = document.createElement("span");
  lang.textContent = state.doneLang;
  const spice = document.createElement("span");
  spice.textContent = state.doneSpice;
  els.doneMeta.append(lang, spice);
  els.doneMeta.classList.remove("is-hidden");

  // Action bar
  els.doneActions.classList.remove("is-hidden");

  // Favorite star state
  const favBtn = els.doneActions.querySelector("#fav-btn");
  if (favBtn && state.activeHistoryId) {
    const entry = state.history.find(e => e.id === state.activeHistoryId);
    favBtn.classList.toggle("is-favorite", !!(entry && entry.isFavorite));
  }
}

function renderResult() {
  if (state.resultState === "loading") renderLoading();
  else if (state.resultState === "error") renderError();
  else if (state.resultState === "done") renderDone();
  else renderEmpty();
}

function renderKeywords() {
  if (els.keywords.value !== state.keywords) {
    els.keywords.value = state.keywords;
  }

  const count = phrases().length;
  els.countLabel.textContent = count === 0
    ? "3–7 потрібно"
    : count + (count >= 3 && count <= 7 ? " з 3–7 ✓" : " з 3–7");

  els.clearKeywords.disabled = count === 0;
  if (count === 0) {
    els.clearKeywords.setAttribute("aria-disabled", "true");
  } else {
    els.clearKeywords.removeAttribute("aria-disabled");
  }
}

function renderLanguage() {
  els.languageLabel.textContent = state.lang ? labelOf(state.lang) : "Оберіть мову";
  els.languageButton.classList.toggle("has-value", Boolean(state.lang));
  els.languageButton.setAttribute("aria-expanded", String(state.langOpen));
  els.languageMenu.classList.toggle("is-hidden", !state.langOpen);
  els.languageMenu.innerHTML = "";

  LANGS.forEach((lang) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "language-option";
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(state.lang === lang.code));
    option.classList.toggle("is-selected", state.lang === lang.code);
    option.innerHTML = `<span></span><span class="language-native"></span>`;
    option.children[0].textContent = lang.label;
    option.children[1].textContent = lang.native;
    option.addEventListener("click", () => {
      state.lang = lang.code;
      state.langOpen = false;
      render();
    });
    els.languageMenu.append(option);
  });
}

function renderWasabi() {
  els.wasabiDots.innerHTML = "";

  for (let index = 0; index < 6; index += 1) {
    const dot = document.createElement("span");
    dot.className = "wasabi-dot";
    dot.textContent = WASABI_DOT_ICONS[index];
    dot.classList.toggle("is-active", index < state.spice);
    els.wasabiDots.append(dot);
  }

  const label = SPICE_LABELS[state.spice];
  els.spiceLabel.textContent = "Рівень гостроти: " + state.spice + " — " + label;
  els.spiceLabel.classList.toggle("is-active", state.spice > 0);
  els.spiceMax.classList.toggle("is-hidden", state.spice !== 6);

  // Color the wasabi button based on level
  const colors = ["#eef3e9", "#eef3e9", "#fef9e7", "#fef5e7", "#fde8e2", "#fde0dc", "#f3e5f5"];
  const borders = ["#d6e3cc", "#d6e3cc", "#f0e2a0", "#f0c890", "#f0a090", "#e08880", "#c89ad0"];
  const texts = ["#3f6433", "#3f6433", "#8a6d20", "#a05020", "#a03020", "#901820", "#702080"];
  els.wasabiButton.style.background = colors[state.spice];
  els.wasabiButton.style.borderColor = borders[state.spice];
  els.wasabiButton.style.color = texts[state.spice];
}

function renderHistory() {
  els.historyCount.textContent = state.history.length > 0 ? state.history.length + " збережено" : "";
  els.historyEmpty.classList.toggle("is-hidden", state.history.length > 0);
  els.historyList.classList.toggle("is-hidden", state.history.length === 0);
  els.historyList.innerHTML = "";

  state.history.forEach((item) => {
    const card = document.createElement("div");
    card.className = "history-item";

    const lines = document.createElement("div");
    lines.className = "history-lines";
    item.lines.forEach((line) => {
      const row = document.createElement("div");
      row.textContent = line;
      lines.append(row);
    });

    const tags = document.createElement("div");
    tags.className = "history-tags";

    const lang = document.createElement("span");
    lang.textContent = item.langLabel;

    const spice = document.createElement("span");
    spice.textContent = "wasabi " + item.spice;

    // Favorite indicator
    if (item.isFavorite) {
      const fav = document.createElement("span");
      fav.className = "fav-indicator";
      fav.textContent = "⭐";
      tags.append(fav);
    }

    const time = document.createElement("span");
    time.textContent = item.timeLabel;
    tags.append(lang, spice, time);

    card.append(lines, tags);
    els.historyList.append(card);
  });
}

function renderGenerateButton() {
  const loading = state.resultState === "loading";
  const count = phrases().length;
  const valid = count >= 3 && count <= 7 && state.lang;
  els.generateButton.textContent = loading ? "Генерація…" : "Згенерувати хайку";
  els.generateButton.disabled = loading || !valid;
}

function render() {
  renderResult();
  renderKeywords();
  renderLanguage();
  renderWasabi();
  renderHistory();
  renderGenerateButton();
}

// ====== GENERATE ======

async function generate() {
  if (state.resultState === "loading") return;

  const parts = phrases();
  if (parts.length < 3) {
    state.resultState = "error";
    state.errorMsg = "Введіть щонайменше 3 ключових слова.";
    render();
    return;
  }

  if (parts.length > 7) {
    state.resultState = "error";
    state.errorMsg = "Максимум 7 ключових слів. Ви ввели " + parts.length + ".";
    render();
    return;
  }

  if (!state.lang) {
    state.resultState = "error";
    state.errorMsg = "Будь ласка, оберіть мову генерації.";
    render();
    return;
  }

  const langName = labelOf(state.lang);
  const spice = state.spice;
  state.resultState = "loading";
  state.errorMsg = "";
  state.activeHistoryId = null;
  render();

  try {
    const response = await fetch("/api/generate-haiku", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keywords: parts,
        language: state.lang,
        wasabiLevel: spice,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      state.resultState = "error";
      state.errorMsg = data.error || "Помилка сервера";
      render();
      return;
    }

    const lines = data.lines;
    const id = data.id || crypto.randomUUID();

    const item = {
      id: id,
      lines: lines,
      langLabel: langName,
      spice: spice,
      timeLabel: formatTime(new Date()),
      keywords: parts,
      isFavorite: false,
    };

    const history = [item, ...state.history].slice(0, 100);
    try {
      localStorage.setItem("haiku50_history", JSON.stringify(history));
    } catch (e) {
      // QuotaExceeded — trim half and retry
      const trimmed = history.slice(0, 50);
      try { localStorage.setItem("haiku50_history", JSON.stringify(trimmed)); } catch (_) {}
    }

    state.resultState = "done";
    state.lines = lines;
    state.doneLang = langName;
    state.doneSpice = "wasabi " + spice;
    state.history = history;
    state.activeHistoryId = id;
  } catch (err) {
    state.resultState = "error";
    state.errorMsg = "Не вдалося з'єднатися з сервером. Перевірте інтернет-з'єднання.";
  }

  render();
}

// ====== ACTIONS ======

function copyHaiku() {
  const text = state.lines.join("\n");
  navigator.clipboard.writeText(text).then(() => {
    const btn = els.doneActions.querySelector("#copy-btn");
    const orig = btn.textContent;
    btn.textContent = "✅";
    setTimeout(() => { btn.textContent = orig; }, 1500);
  }).catch(() => {
    // Fallback
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  });
}

function toggleFavoriteCurrent() {
  if (!state.activeHistoryId) return;
  const entry = state.history.find(e => e.id === state.activeHistoryId);
  if (!entry) return;
  entry.isFavorite = !entry.isFavorite;
  try { localStorage.setItem("haiku50_history", JSON.stringify(state.history)); } catch (_) {}
  render();
}

function regenerate() {
  if (state.resultState === "loading") return;
  generate();
}

function clearHistory() {
  if (!confirm("Ви впевнені, що хочете очистити всю історію?")) return;
  state.history = [];
  localStorage.removeItem("haiku50_history");
  state.activeHistoryId = null;
  renderHistory();
}

// ====== HISTORY LOAD ======

function loadHistory() {
  try {
    const raw = localStorage.getItem("haiku50_history");
    if (raw) state.history = JSON.parse(raw);
  } catch (error) {
    state.history = [];
  }
}

// ====== BINDINGS ======

function bindElements() {
  els.resultStage = document.getElementById("result-stage");
  els.doneMeta = document.getElementById("done-meta");
  els.doneActions = document.getElementById("done-actions");
  els.keywords = document.getElementById("keywords");
  els.countLabel = document.getElementById("count-label");
  els.clearKeywords = document.getElementById("clear-keywords");
  els.languageButton = document.getElementById("language-button");
  els.languageLabel = document.getElementById("language-label");
  els.languageMenu = document.getElementById("language-menu");
  els.languageCard = document.getElementById("language-card");
  els.wasabiButton = document.getElementById("wasabi-button");
  els.wasabiDots = document.getElementById("wasabi-dots");
  els.spiceLabel = document.getElementById("spice-label");
  els.spiceMax = document.getElementById("spice-max");
  els.historyCount = document.getElementById("history-count");
  els.historyEmpty = document.getElementById("history-empty");
  els.historyList = document.getElementById("history-list");
  els.generateButton = document.getElementById("generate-button");
}

function bindEvents() {
  els.keywords.addEventListener("input", (event) => {
    state.keywords = event.target.value;
    renderKeywords();
    renderGenerateButton();
  });

  els.clearKeywords.addEventListener("click", () => {
    state.keywords = "";
    els.keywords.value = "";
    renderKeywords();
    renderGenerateButton();
  });

  els.languageButton.addEventListener("click", () => {
    state.langOpen = !state.langOpen;
    renderLanguage();
  });

  document.addEventListener("click", (event) => {
    if (!els.languageCard.contains(event.target) && state.langOpen) {
      state.langOpen = false;
      renderLanguage();
    }
  });

  els.wasabiButton.addEventListener("click", () => {
    state.spice = state.spice < 6 ? state.spice + 1 : 0;
    renderWasabi();
  });

  els.generateButton.addEventListener("click", generate);

  // Action buttons
  const copyBtn = document.getElementById("copy-btn");
  const favBtn = document.getElementById("fav-btn");
  const regenBtn = document.getElementById("regen-btn");
  if (copyBtn) copyBtn.addEventListener("click", copyHaiku);
  if (favBtn) favBtn.addEventListener("click", toggleFavoriteCurrent);
  if (regenBtn) regenBtn.addEventListener("click", regenerate);

  // Clear history
  const clearHistoryBtn = document.getElementById("clear-history");
  if (clearHistoryBtn) clearHistoryBtn.addEventListener("click", clearHistory);
}

document.addEventListener("DOMContentLoaded", () => {
  bindElements();
  loadHistory();
  bindEvents();
  render();
});
