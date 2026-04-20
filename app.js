const STORAGE_KEY = "law-promotion-save-v1";
const TIMER_SECONDS = 15;

const elements = {
  noticeBanner: document.getElementById("notice-banner"),
  sourceList: document.getElementById("source-list"),
  homeView: document.getElementById("home-view"),
  quizView: document.getElementById("quiz-view"),
  resultView: document.getElementById("result-view"),
  summarySessions: document.getElementById("summary-sessions"),
  summaryAntiScore: document.getElementById("summary-anti-score"),
  summaryAntiCopy: document.getElementById("summary-anti-copy"),
  summaryLawStage: document.getElementById("summary-law-stage"),
  summaryLawCopy: document.getElementById("summary-law-copy"),
  antiProgressCopy: document.getElementById("anti-progress-copy"),
  lawProgressCopy: document.getElementById("law-progress-copy"),
  modeChip: document.getElementById("mode-chip"),
  stageChip: document.getElementById("stage-chip"),
  timerChip: document.getElementById("timer-chip"),
  questionCounter: document.getElementById("question-counter"),
  questionTitle: document.getElementById("question-title"),
  questionSubtitle: document.getElementById("question-subtitle"),
  questionPrompt: document.getElementById("question-prompt"),
  modeTip: document.getElementById("mode-tip"),
  progressFill: document.getElementById("progress-fill"),
  optionList: document.getElementById("option-list"),
  feedbackPanel: document.getElementById("feedback-panel"),
  feedbackLabel: document.getElementById("feedback-label"),
  feedbackExplanation: document.getElementById("feedback-explanation"),
  nextQuestionButton: document.getElementById("next-question-button"),
  scoreValue: document.getElementById("score-value"),
  backHomeButton: document.getElementById("back-home-button"),
  resultCard: document.getElementById("result-card"),
  resultBadge: document.getElementById("result-badge"),
  resultTitle: document.getElementById("result-title"),
  resultSummary: document.getElementById("result-summary"),
  resultScore: document.getElementById("result-score"),
  resultAccuracy: document.getElementById("result-accuracy"),
  resultRecord: document.getElementById("result-record"),
  resultDetails: document.getElementById("result-details"),
  restartButton: document.getElementById("restart-button"),
  resultHomeButton: document.getElementById("result-home-button"),
};

const state = {
  bank: null,
  profile: createDefaultProfile(),
  run: null,
  noticeTimer: null,
};

function createDefaultProfile() {
  return {
    antiFraud: { bestScore: 0, lastScore: 0, played: 0, bestAccuracy: 0, quickHits: 0 },
    lawQuest: {
      bestScore: 0,
      lastScore: 0,
      played: 0,
      highestStage: 0,
      lastReachedStage: 0,
      cleared: false,
    },
    meta: { totalSessions: 0, lastPlayedMode: "", updatedAt: "" },
  };
}

function cloneDeep(value) {
  return JSON.parse(JSON.stringify(value));
}

function mergeProfile(raw) {
  const defaults = createDefaultProfile();
  if (!raw || typeof raw !== "object") {
    return defaults;
  }

  return {
    antiFraud: { ...defaults.antiFraud, ...(raw.antiFraud || {}) },
    lawQuest: { ...defaults.lawQuest, ...(raw.lawQuest || {}) },
    meta: { ...defaults.meta, ...(raw.meta || {}) },
  };
}

function readProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? mergeProfile(JSON.parse(raw)) : createDefaultProfile();
  } catch (error) {
    showNotice("本地存档读取失败，已自动回退到默认进度。", "warning", 4200);
    return createDefaultProfile();
  }
}

function persistProfile() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.profile));
  } catch (error) {
    showNotice("本地存档写入失败，本轮成绩不会保存。", "warning", 4200);
  }
}

function setView(viewId) {
  [elements.homeView, elements.quizView, elements.resultView].forEach((view) => {
    view.classList.toggle("hidden", view.id !== viewId);
  });
}

function showNotice(message, tone = "info", duration = 3200) {
  clearTimeout(state.noticeTimer);
  elements.noticeBanner.textContent = message;
  elements.noticeBanner.dataset.tone = tone;
  elements.noticeBanner.classList.remove("hidden");

  if (duration > 0) {
    state.noticeTimer = window.setTimeout(() => {
      elements.noticeBanner.classList.add("hidden");
    }, duration);
  }
}

function validateQuestionBank(bank) {
  if (!bank || !bank.modes || !bank.sources) {
    throw new Error("invalid question bank");
  }
}

async function loadQuestionBank() {
  if (window.location.protocol === "file:" && window.LAW_PROMOTION_FALLBACK_BANK) {
    showNotice(
      "检测到本地直开模式，已直接使用内置题库。若要验证 questions.json，请用静态服务器打开页面。",
      "warning",
      5200,
    );
    return cloneDeep(window.LAW_PROMOTION_FALLBACK_BANK);
  }

  try {
    const response = await fetch("./data/questions.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const bank = await response.json();
    validateQuestionBank(bank);
    return bank;
  } catch (error) {
    if (window.LAW_PROMOTION_FALLBACK_BANK) {
      showNotice(
        "当前浏览器没有直接开放本地 JSON 读取，已自动切换到内置题库。若要验证 questions.json，请用静态服务器打开页面。",
        "warning",
        5200,
      );
      return cloneDeep(window.LAW_PROMOTION_FALLBACK_BANK);
    }

    showNotice("题库加载失败，请检查 data/questions.json 是否存在。", "error", 0);
    throw error;
  }
}

function renderSources() {
  elements.sourceList.innerHTML = state.bank.sources
    .map(
      (source) =>
        `<li><strong>${source.title}</strong><br /><span>${source.publisher}</span></li>`,
    )
    .join("");
}

function renderHome() {
  stopTimer();
  setView("home-view");
  elements.summarySessions.textContent = String(state.profile.meta.totalSessions);
  elements.summaryAntiScore.textContent = `${state.profile.antiFraud.bestScore} / 10`;
  elements.summaryAntiCopy.textContent =
    state.profile.antiFraud.played > 0
      ? `最近一次得分 ${state.profile.antiFraud.lastScore} / 10，最佳正确率 ${state.profile.antiFraud.bestAccuracy}%。`
      : "还没开始快答。";
  elements.summaryLawStage.textContent = `第 ${state.profile.lawQuest.highestStage} 关`;
  elements.summaryLawCopy.textContent =
    state.profile.lawQuest.played > 0
      ? `最近一次到达第 ${state.profile.lawQuest.lastReachedStage} 关。`
      : "还没点亮任何关卡。";
  elements.antiProgressCopy.textContent = `最高分 ${state.profile.antiFraud.bestScore} / 10`;
  elements.lawProgressCopy.textContent = `最高到达第 ${state.profile.lawQuest.highestStage} 关`;
}

function buildRunQuestions(mode) {
  const questions = [];

  mode.stages.forEach((stage, stageIndex) => {
    stage.questions.forEach((question, index) => {
      questions.push({
        ...question,
        stageId: stage.id,
        stageLabel: stage.label,
        stageIndex,
        stagePosition: index + 1,
        stageTotal: stage.questions.length,
        stagePassScore: stage.passScore || stage.questions.length,
      });
    });
  });

  return questions;
}

function startMode(modeId) {
  const mode = state.bank.modes[modeId];
  state.run = {
    modeId,
    mode,
    questions: buildRunQuestions(mode),
    index: 0,
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    quickHits: 0,
    locked: false,
    timerId: null,
    timeLeft: mode.type === "speed" ? TIMER_SECONDS : 0,
    answers: [],
    stageProgress: mode.stages.map((stage) => ({
      label: stage.label,
      correct: 0,
      answered: 0,
      total: stage.questions.length,
      passScore: stage.passScore || stage.questions.length,
      passed: false,
    })),
  };

  setView("quiz-view");
  renderQuestion();
}

function getCurrentQuestion() {
  return state.run ? state.run.questions[state.run.index] || null : null;
}

function renderQuestion() {
  const run = state.run;
  const question = getCurrentQuestion();
  if (!run || !question) {
    renderHome();
    return;
  }

  run.locked = false;
  elements.feedbackPanel.classList.add("hidden");
  elements.modeChip.textContent = run.mode.title;
  elements.stageChip.textContent = `${question.stageLabel} · 第 ${question.stageIndex + 1} 段`;
  elements.questionCounter.textContent = `第 ${run.index + 1} 题 / 共 ${run.questions.length} 题`;
  elements.questionTitle.textContent = question.title || run.mode.shortTitle;
  elements.questionSubtitle.textContent = question.caption || run.mode.description;
  elements.questionPrompt.textContent = question.prompt;
  elements.modeTip.textContent = run.mode.tip;
  elements.scoreValue.textContent = String(run.score);
  elements.progressFill.style.width = `${((run.index + 1) / run.questions.length) * 100}%`;

  if (run.mode.type === "speed") {
    resetTimer();
    elements.timerChip.textContent = `剩余 ${run.timeLeft} 秒`;
    elements.timerChip.classList.remove("hidden");
  } else {
    elements.timerChip.classList.add("hidden");
    stopTimer();
  }

  elements.optionList.innerHTML = question.options
    .map(
      (option, index) =>
        `<button class="option-button" type="button" data-option-id="${option.id}">
          <strong>${String.fromCharCode(65 + index)}</strong>${option.text}
        </button>`,
    )
    .join("");
}

function resetTimer() {
  stopTimer();
  state.run.timeLeft = TIMER_SECONDS;
  elements.timerChip.textContent = `剩余 ${state.run.timeLeft} 秒`;
  state.run.timerId = window.setInterval(() => {
    state.run.timeLeft -= 1;
    elements.timerChip.textContent = `剩余 ${state.run.timeLeft} 秒`;
    if (state.run.timeLeft <= 0) {
      stopTimer();
      handleAnswer("__timeout__", true);
    }
  }, 1000);
}

function stopTimer() {
  if (state.run && state.run.timerId) {
    window.clearInterval(state.run.timerId);
    state.run.timerId = null;
  }
}

function handleAnswer(selectedId, timedOut = false) {
  const run = state.run;
  const question = getCurrentQuestion();
  if (!run || !question || run.locked) {
    return;
  }

  run.locked = true;
  stopTimer();

  const stage = run.stageProgress[question.stageIndex];
  const isCorrect = selectedId === question.answer;
  stage.answered += 1;

  if (isCorrect) {
    run.score += 1;
    run.correctCount += 1;
    stage.correct += 1;
    if (run.modeId === "antiFraud" && run.timeLeft >= 8) {
      run.quickHits += 1;
    }
  } else {
    run.wrongCount += 1;
  }

  run.answers.push({ questionId: question.id, selectedId, isCorrect, timedOut });

  Array.from(elements.optionList.querySelectorAll(".option-button")).forEach((button) => {
    const optionId = button.dataset.optionId;
    button.classList.add("is-disabled");
    if (optionId === question.answer) {
      button.classList.add("is-correct");
    } else if (!timedOut && optionId === selectedId) {
      button.classList.add("is-wrong");
    }
  });

  const stageMessage =
    run.modeId === "lawQuest"
      ? `当前关卡已答 ${stage.answered} / ${stage.total}，需至少答对 ${stage.passScore} 题才能继续。`
      : `本轮快答已累计答对 ${run.correctCount} 题。`;

  elements.feedbackLabel.textContent = timedOut ? "超时了" : isCorrect ? "答对了" : "答错了";
  elements.feedbackExplanation.textContent = timedOut
    ? `这题超时了，真实场景里也要先稳住节奏。${question.explanation} ${stageMessage}`
    : `${question.explanation} ${stageMessage}`;
  elements.nextQuestionButton.textContent = getNextButtonLabel(question);
  elements.feedbackPanel.classList.remove("hidden");
  elements.scoreValue.textContent = String(run.score);
}

function getNextButtonLabel(question) {
  const run = state.run;
  const atLastQuestion = run.index === run.questions.length - 1;
  const isStageEnd = question.stagePosition === question.stageTotal;
  const stage = run.stageProgress[question.stageIndex];

  if (atLastQuestion) {
    return "查看结果";
  }
  if (run.modeId === "lawQuest" && isStageEnd) {
    return stage.correct >= stage.passScore ? "进入下一关" : "查看结果";
  }
  return "下一题";
}

function goToNextStep() {
  const run = state.run;
  const question = getCurrentQuestion();
  if (!run || !question) {
    return;
  }

  const stage = run.stageProgress[question.stageIndex];
  const isStageEnd = question.stagePosition === question.stageTotal;
  const isLastQuestion = run.index === run.questions.length - 1;
  const isLastStage = question.stageIndex === run.stageProgress.length - 1;

  if (run.modeId === "lawQuest" && isStageEnd && !isLastStage) {
    if (stage.correct >= stage.passScore) {
      stage.passed = true;
      showNotice(`${stage.label} 通关，继续下一关。`, "success", 2400);
    } else {
      finishRun("stage_failed");
      return;
    }
  }

  if (run.modeId === "lawQuest" && isStageEnd && isLastStage) {
    if (stage.correct >= stage.passScore) {
      stage.passed = true;
    } else {
      finishRun("stage_failed");
      return;
    }
  }

  if (isLastQuestion) {
    finishRun("completed");
    return;
  }

  run.index += 1;
  renderQuestion();
}

function finishRun(status) {
  const run = state.run;
  if (!run) {
    return;
  }

  stopTimer();
  const accuracy = Math.round((run.correctCount / Math.max(run.answers.length, 1)) * 100);
  const reachedStage = run.modeId === "lawQuest" ? (getCurrentQuestion()?.stageIndex || 0) + 1 : 0;

  state.profile.meta.totalSessions += 1;
  state.profile.meta.lastPlayedMode = run.modeId;
  state.profile.meta.updatedAt = new Date().toLocaleString("zh-CN");

  if (run.modeId === "antiFraud") {
    state.profile.antiFraud.bestScore = Math.max(state.profile.antiFraud.bestScore, run.score);
    state.profile.antiFraud.lastScore = run.score;
    state.profile.antiFraud.played += 1;
    state.profile.antiFraud.bestAccuracy = Math.max(state.profile.antiFraud.bestAccuracy, accuracy);
    state.profile.antiFraud.quickHits = Math.max(state.profile.antiFraud.quickHits, run.quickHits);
  } else {
    state.profile.lawQuest.bestScore = Math.max(state.profile.lawQuest.bestScore, run.score);
    state.profile.lawQuest.lastScore = run.score;
    state.profile.lawQuest.played += 1;
    state.profile.lawQuest.highestStage = Math.max(state.profile.lawQuest.highestStage, reachedStage);
    state.profile.lawQuest.lastReachedStage = reachedStage;
    state.profile.lawQuest.cleared =
      state.profile.lawQuest.cleared || (status === "completed" && reachedStage === run.stageProgress.length);
  }

  persistProfile();
  renderResult(status, accuracy, reachedStage);
}

function renderResult(status, accuracy, reachedStage) {
  const run = state.run;
  if (!run) {
    return;
  }

  setView("result-view");
  elements.resultCard.classList.remove("is-anti", "is-law");
  elements.resultCard.classList.add(run.modeId === "antiFraud" ? "is-anti" : "is-law");
  elements.resultBadge.textContent = run.modeId === "antiFraud" ? "反诈快答结果" : "法律闯关结果";
  elements.resultScore.textContent = `${run.score} / ${run.questions.length}`;
  elements.resultAccuracy.textContent = `${accuracy}%`;

  if (run.modeId === "antiFraud") {
    elements.resultTitle.textContent =
      run.score >= 9 ? "防诈雷达已点亮" : run.score >= 7 ? "识骗直觉在线" : run.score >= 5 ? "基础防线正在建立" : "再练一轮更安心";
    elements.resultSummary.textContent =
      run.score >= 8 ? "你的识骗反应已经很稳，可以继续刷题巩固细节。" : "套路能认出一部分了，再练一轮会更稳。";
    elements.resultRecord.textContent = `${state.profile.antiFraud.bestScore} / 10`;
    elements.resultDetails.innerHTML = `
      <ul>
        <li>本轮共答对 ${run.correctCount} 题，快速命中 ${run.quickHits} 题。</li>
        <li>如果遇到陌生来电、验证码索取、共享屏幕要求，先停一步再核验身份。</li>
        <li>本模式更看重识别常见诈骗套路，适合反复练习。</li>
      </ul>
    `;
  } else {
    const stageText = status === "stage_failed" ? `停在第 ${reachedStage} 关` : `到达第 ${reachedStage} 关`;
    elements.resultTitle.textContent = status === "stage_failed" ? "本次闯关先停在这里" : "法学小关卡顺利收尾";
    elements.resultSummary.textContent =
      status === "stage_failed" ? "当前章节还差一点点，再来一次就能继续解锁下一关。" : "你已经走完这次闯关路线，可以继续刷题稳住基础法学概念。";
    elements.resultRecord.textContent = `最高到达第 ${state.profile.lawQuest.highestStage} 关`;
    elements.resultDetails.innerHTML = `
      <ul>
        <li>本轮${stageText}，总共答对 ${run.correctCount} 题。</li>
        <li>每关都有通关线，重点不是一次全对，而是稳步解锁下一关。</li>
        <li>继续练习时，优先留意民法典中的年龄、行为能力和家庭责任等基础概念。</li>
      </ul>
    `;
  }
}

function resetCurrentRun() {
  if (state.run) {
    stopTimer();
    state.run = null;
  }
}

function bindEvents() {
  document.body.addEventListener("click", (event) => {
    const modeButton = event.target.closest("[data-mode-start]");
    if (modeButton) {
      startMode(modeButton.dataset.modeStart);
      return;
    }

    const optionButton = event.target.closest("[data-option-id]");
    if (optionButton && state.run && !state.run.locked) {
      handleAnswer(optionButton.dataset.optionId);
    }
  });

  elements.nextQuestionButton.addEventListener("click", goToNextStep);
  elements.backHomeButton.addEventListener("click", () => {
    resetCurrentRun();
    renderHome();
  });
  elements.resultHomeButton.addEventListener("click", () => {
    resetCurrentRun();
    renderHome();
  });
  elements.restartButton.addEventListener("click", () => {
    if (state.run) {
      startMode(state.run.modeId);
    }
  });
}

async function init() {
  bindEvents();
  state.profile = readProfile();

  try {
    state.bank = await loadQuestionBank();
    renderSources();
    renderHome();
  } catch (error) {
    elements.sourceList.innerHTML = "<li>题库加载失败，无法展示依据列表。</li>";
  }
}

init();
