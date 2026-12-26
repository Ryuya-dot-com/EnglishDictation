const LISTENING_CUES = {
    "It to構文": "文頭の評価と、その対象になる動作の境目はどこですか。",
    "It that構文": "最初に評価を表す語が来ます。何を評価しているか、続く節に注目してください。",
    "強調構文": "特に取り上げているのは、人ですか、場所ですか。",
    "関係代名詞": "名詞を説明する部分に、別の主語があるかどうかが手がかりです。",
    "分詞構文": "二つの動作や状態は同時ですか。片方が先に起きていますか。",
    "仮定法過去": "仮定を表す節の動詞と、後半の助動詞を聞き分けてみてください。",
    "仮定法過去完了": "前半と後半で、過去分詞の前に何が聞こえますか。",
    "比較": "二つのものや変化を比べています。比較を表す語はどこにありますか。",
    "倒置": "文頭の強調表現のあとで、主語と動詞の順を確認できます。",
    "疑問詞＋to不定詞": "動作の方法・場所・内容のうち、どれを尋ねていますか。",
    "不定詞": "動詞の原形の前に入る短い音が手がかりです。",
    "動名詞": "どの動作が「〜すること」にあたりますか。動詞の語尾が手がかりです。",
    "現在分詞": "誰が、または何がその動作をしていますか。直前の名詞に注目してください。",
    "過去分詞": "動作を受けるものと、それを説明する語を聞き取ってみてください。",
    "使役動詞": "指示や許可をする人と、実際に動作をする人は誰ですか。",
    "助動詞": "本動詞の前に、義務・助言・能力のどれを表す音が聞こえますか。",
    "最上級": "何の中で一番なのか、文の後半に手がかりがあります。",
    "接続詞": "二つの出来事の関係を示す語は、文頭と文中のどちらにありますか。",
    "条件文": "条件の部分と、条件が満たされたときの結果を聞き分けてみてください。",
    "結果構文": "程度を表す部分のあとに、どんな結果が続きますか。",
    "too〜to構文": "程度が過ぎてできないことは何ですか。",
    "enough構文": "どんな性質や動作が、どの程度なら十分ですか。",
    "存在構文": "後ろの名詞が単数か複数かで、文頭近くの動詞の形が変わります。",
    "形式主語": "文頭の短い表現と、出来事を述べる部分の境目に注目してください。",
    "慣用表現": "短い語が続くところを、一まとまりの表現として聞いてみてください。",
    "受動態": "主語が受けた動作を表す語の前に、どんな動詞が聞こえますか。",
    "仮定法": "願いやたとえを導く表現と、そのあとの動詞の形が手がかりです。",
    "譲歩表現": "どんな場合でも変わらないのは、文のどの部分ですか。",
    "関係副詞": "説明を加えているのは、時・場所・理由・方法のどれですか。",
    "相関接続詞": "二つの要素をつなぐ表現が、前半と後半に分かれています。",
    "形式目的語": "動詞と形容詞の間に入る短い語に注目してください。",
    "仮定法現在": "提案や必要性を述べたあと、主語に続く動詞はどんな形ですか。",
    "知覚動詞": "見たり聞いたりした動作は、原形と進行中の形のどちらで表されていますか。",
    "現在完了": "過去分詞の前後に、期間や経験、完了を示す語が聞こえますか。",
    "過去完了": "過去のある時点より前に起きたことは何ですか。",
    "目的構文": "何のための行動かを説明する部分はどこから始まりますか。",
    "完了不定詞": "先に起こったことを表す過去分詞の直前に、短い動詞が入ります。",
    "名詞節": "一つの名詞と同じ役割をする節は、どこからどこまでですか。",
    "間接疑問": "疑問詞のあとで、主語と動詞のどちらが先に聞こえますか。"
};

const OUTCOME_LABELS = {
    first: "初回再生で正答",
    replay: "再聴後に正答",
    hint: "ヒントを使って正答",
    reference: "解答参照",
    unplayed: "再生前に一致",
    incorrect: "不一致"
};

const STORAGE_KEY = "english-dictation-history-v2";
const MISTAKE_BANK_KEY = "english-dictation-mistake-bank-v1";
const GRAMMAR_QUIZ_SOURCE = "grammar-quiz";
const MAX_HISTORY_ITEMS = 15;

let allQuestions = [];
let questionLookup = new Map();
let playQueue = [];
let currentIndex = 0;
let results = [];
let validationIssues = [];
let currentQuestionState = null;
let studyHistory = [];
let mistakeBank = [];
let shadowingRecorder = null;
let shadowingRecorderStream = null;
let shadowingRecordChunks = [];
let shadowingRecordTimerId = null;
let shadowingPlaybackAudio = null;
let shadowingRecorderDiscardOnStop = false;
let settings = {
    mode: "practice",
    type: "sentence",
    count: 10,
    category: "all",
    difficulty: "all",
    speed: 0.9,
    translation: "show"
};

const screens = {
    setup: document.getElementById("setup-screen"),
    play: document.getElementById("play-screen"),
    result: document.getElementById("result-screen")
};

const elements = {
    startBtn: document.getElementById("start-btn"),
    retryBtn: document.getElementById("retry-btn"),
    retryMissedBtn: document.getElementById("retry-missed-btn"),
    homeBtn: document.getElementById("home-btn"),
    nextBtn: document.getElementById("next-btn"),
    audioBtn: document.getElementById("audio-btn"),
    hintBtn: document.getElementById("hint-btn"),
    answerBtn: document.getElementById("answer-btn"),
    inputArea: document.getElementById("input-area"),
    typeInput: document.getElementById("type-input"),
    rulesBox: document.getElementById("rules-box"),
    setupStatus: document.getElementById("setup-status"),
    studyDashboard: document.getElementById("study-dashboard"),
    historySummary: document.getElementById("history-summary"),
    recommendedCategories: document.getElementById("recommended-categories"),
    mistakeBankSummary: document.getElementById("mistake-bank-summary"),
    quickReviewActions: document.getElementById("quick-review-actions"),
    progressText: document.getElementById("progress-text"),
    categoryBadge: document.getElementById("category-badge"),
    difficultyBadge: document.getElementById("difficulty-badge"),
    audioCount: document.getElementById("audio-count"),
    hintCount: document.getElementById("hint-count"),
    mistakeCount: document.getElementById("mistake-count"),
    focusSummary: document.getElementById("focus-summary"),
    submitBtn: document.getElementById("submit-btn"),
    settingGuidance: document.getElementById("setting-guidance"),
    modeGuide: document.getElementById("mode-guide"),
    scoreBreakdown: document.getElementById("score-breakdown"),
    jaText: document.getElementById("ja-text"),
    enDisplay: document.getElementById("en-display"),
    enHint: document.getElementById("en-hint"),
    liveFeedback: document.getElementById("live-feedback"),
    shadowingPanel: document.getElementById("shadowing-panel"),
    shadowingSummary: document.getElementById("shadowing-summary"),
    shadowingChunkPractice: document.getElementById("shadowing-chunk-practice"),
    shadowingChunkSummary: document.getElementById("shadowing-chunk-summary"),
    shadowingChunkButtons: document.getElementById("shadowing-chunk-buttons"),
    shadowingFinishBtn: document.getElementById("shadowing-finish-btn"),
    questionFeedback: document.getElementById("question-feedback"),
    questionFeedbackTitle: document.getElementById("question-feedback-title"),
    questionFeedbackSummary: document.getElementById("question-feedback-summary"),
    answerReplayPanel: document.getElementById("answer-replay-panel"),
    answerReplayLabel: document.getElementById("answer-replay-label"),
    answerReplayText: document.getElementById("answer-replay-text"),
    feedbackColumns: document.getElementById("feedback-columns"),
    feedbackCorrectLabel: document.getElementById("feedback-correct-label"),
    feedbackUserLabel: document.getElementById("feedback-user-label"),
    feedbackCorrectText: document.getElementById("feedback-correct-text"),
    feedbackUserText: document.getElementById("feedback-user-text"),
    feedbackDiffText: document.getElementById("feedback-diff-text"),
    feedbackTags: document.getElementById("feedback-tags"),
    feedbackDiffVisual: document.getElementById("feedback-diff-visual"),
    feedbackCorrectDiff: document.getElementById("feedback-correct-diff"),
    feedbackUserDiff: document.getElementById("feedback-user-diff"),
    feedbackTipText: document.getElementById("feedback-tip-text"),
    feedbackNextStep: document.getElementById("feedback-next-step"),
    afterListeningSummary: document.getElementById("after-listening-summary"),
    feedbackChunkPractice: document.getElementById("feedback-chunk-practice"),
    feedbackChunkSummary: document.getElementById("feedback-chunk-summary"),
    feedbackChunkButtons: document.getElementById("feedback-chunk-buttons"),
    shadowingRecordingPanel: document.getElementById("shadowing-recording-panel"),
    shadowingRecordingSummary: document.getElementById("shadowing-recording-summary"),
    shadowingRecordBtn: document.getElementById("shadowing-record-btn"),
    shadowingPlaybackBtn: document.getElementById("shadowing-playback-btn"),
    feedbackAudioBtn: document.getElementById("feedback-audio-btn"),
    shadowingGoodBtn: document.getElementById("shadowing-good-btn"),
    shadowingAgainBtn: document.getElementById("shadowing-again-btn"),
    resTotal: document.getElementById("res-total"),
    resTotalLabel: document.getElementById("res-total-label"),
    resCorrect: document.getElementById("res-correct"),
    resCorrectLabel: document.getElementById("res-correct-label"),
    resMiss: document.getElementById("res-miss"),
    resMissLabel: document.getElementById("res-miss-label"),
    resAudio: document.getElementById("res-audio"),
    resAudioLabel: document.getElementById("res-audio-label"),
    resAccuracy: document.getElementById("res-accuracy"),
    resAccuracyLabel: document.getElementById("res-accuracy-label"),
    resShadowing: document.getElementById("res-shadowing"),
    resShadowingLabel: document.getElementById("res-shadowing-label"),
    progressNote: document.getElementById("progress-note"),
    weaknessList: document.getElementById("weakness-list"),
    patternList: document.getElementById("pattern-list"),
    reviewList: document.getElementById("review-list"),
    settingMode: document.getElementById("setting-mode"),
    settingType: document.getElementById("setting-type"),
    settingCount: document.getElementById("setting-count"),
    settingCustomCount: document.getElementById("setting-custom-count"),
    settingCategory: document.getElementById("setting-category"),
    settingDifficulty: document.getElementById("setting-difficulty"),
    settingSpeed: document.getElementById("setting-speed"),
    settingTranslation: document.getElementById("setting-translation")
};

function formatFor(question) {
    return settings.review?.[question.id] ?? settings;
}

const modeNames = { practice: "練習", test: "集中", shadowing: "シャドーイング" };
const lessonProgress = createProgress("listening", validLesson, data => {
    const stage = data.answers.length > data.index ? "振り返り" : "解答中";
    const current = data.settings.review?.[data.ids[data.index]] ?? data.settings;
    const type = data.settings.mode === "shadowing" ? "" : "・" + formatNames[current.type];
    return `${modeNames[data.settings.mode]}${type}　${data.index + 1} / ${data.ids.length}問目（${stage}）`;
}, data => {
    settings = data.settings;
    startSession(data.ids.map(id => questionLookup.get(id)), data);
});

function validFormat(item) {
    return item && Object.hasOwn(formatNames, item.type) && [0.75, 0.9, 1].includes(item.speed);
}

function validLesson(data) {
    const s = data.settings;
    const validState = a => a && typeof a.userAnswer === "string" && Number.isFinite(a.elapsedMs)
        && [a.audioPlays, a.hintsUsed, a.chunkPlays, a.scriptReveals].every(n => Number.isInteger(n) && n >= 0)
        && Array.isArray(a.chunkPlayCounts) && a.chunkPlayCounts.every(n => Number.isInteger(n) && n >= 0)
        && [null, "ready", "again"].includes(a.spokenConfidence);
    return s && Object.hasOwn(modeNames, s.mode) && validFormat(s)
        && Array.isArray(data.ids) && data.ids.every(id => questionLookup.has(id)
            && (!s.review || validFormat(s.review[id])))
        && Number.isInteger(data.index) && data.index >= 0 && data.index < data.ids.length
        && Array.isArray(data.answers) && [data.index, data.index + 1].includes(data.answers.length)
        && data.answers.every(a => validState(a) && ["correct", "submitted", "revealed", "shadowing"].includes(a.status))
        && (data.answers.length > data.index || validState(data.draft));
}

// Save only learner input and counters. Rebuild explanations, scores and audio controls from the question IDs.
function checkpointEntry(state) {
    return {
        status: state.status,
        userAnswer: state.userAnswer ?? elements.typeInput.value,
        elapsedMs: state.elapsedMs ?? Math.max(0, Date.now() - state.startedAt),
        audioPlays: state.audioPlays, hintsUsed: state.hintsUsed,
        chunkPlays: state.chunkPlays, chunkPlayCounts: state.chunkPlayCounts,
        activeChunkIndex: state.activeChunkIndex, scriptReveals: state.scriptReveals,
        transcriptVisible: state.transcriptVisible, hintVisible: state.hintVisible,
        spokenConfidence: state.spokenConfidence ?? null,
        recordingTakes: state.recordingTakes || 0, selfPlaybackCount: state.selfPlaybackCount || 0
    };
}

let draftTimer;
let linkedWordUrl = "";
const formatNames = { sentence: "全文", blank: "穴埋め", word: "単語", phrase: "フレーズ" };
function focusItem(question) {
    return ["word", "phrase"].includes(formatFor(question).type) ? question.learning[0] : null;
}
function saveLesson() {
    clearTimeout(draftTimer);
    if (linkedWordUrl || !currentQuestionState || currentIndex >= playQueue.length) return;
    lessonProgress.save({
        settings, ids: playQueue.map(question => question.id), index: currentIndex,
        answers: results.map(checkpointEntry),
        draft: currentQuestionState.finalized ? null : checkpointEntry(currentQuestionState)
    });
}

window.addEventListener("pagehide", () => {
    stopModelAudio();
    saveLesson();
});
window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    loadWords();
    mistakeBank = loadMistakeBank().filter(entry => questionLookup.has(entry.questionId) || isGrammarQuizEntry(entry));
    studyHistory = loadStudyHistory();
    renderStudyDashboard();
    if (currentQuestionState?.finalized && currentIndex < playQueue.length) renderFeedbackWords(currentQuestionState.question);
});
document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        if (currentQuestionState?.isRecording) stopShadowingRecording();
        saveLesson();
    }
});

function fitAnswer() {
    const field = elements.typeInput;
    if (!field.offsetWidth) return;
    const border = field.offsetHeight - field.clientHeight;
    field.style.height = "auto";
    field.style.height = (field.scrollHeight + border) + "px";
}

// Prefer the prompt and input together if the keyboard leaves too little space for all actions.
function revealAnswerControls() {
    if (document.activeElement !== elements.typeInput) return;
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop || 0;
    const height = viewport?.height || window.innerHeight;
    const prompt = elements.enDisplay.getBoundingClientRect();
    const field = elements.typeInput.getBoundingClientRect();
    const submit = elements.submitBtn.getBoundingClientRect();
    let start = prompt.top;
    let end = submit.bottom;
    if (end - start > height) end = field.bottom;
    if (end - start > height) start = elements.audioBtn.getBoundingClientRect().top;
    if (end - start > height) start = field.top;
    if (end - start <= height && (start < top || end > top + height)) {
        window.scrollBy(0, (start + end - height) / 2 - top);
    }
}

window.addEventListener("resize", fitAnswer);
window.visualViewport?.addEventListener("resize", revealAnswerControls);
elements.typeInput.addEventListener("focus", () => {
    if (window.matchMedia("(pointer: coarse)").matches) {
        document.getElementById("listening-tip").open = false;
        requestAnimationFrame(revealAnswerControls);
    }
});
// A replay tap can keep an existing keyboard open, but must never summon it.
for (const control of [elements.audioBtn, elements.hintBtn]) {
    control.addEventListener("pointerdown", event => {
        if (document.activeElement === elements.typeInput) event.preventDefault();
    });
}

const introduction = [
    { id: "q-18", type: "word" },
    { id: "q-15", type: "phrase" },
    { id: "q-120", type: "sentence" }
];

function trialSettings() {
    const review = Object.fromEntries(introduction.map(({ id, type }) => [id, { type, speed: 0.75 }]));
    return { mode: "practice", type: "sentence", count: 3, category: "all", difficulty: "easy",
        speed: 0.75, translation: "show", guidance: "show", review };
}
function trialQuestions() {
    return introduction.map(({ id }) => questionLookup.get(id)).filter(Boolean);
}
document.getElementById("trial-btn").addEventListener("click", () => {
    const queue = trialQuestions();
    if (queue.length !== 3) return;
    settings = trialSettings();
    startSession(queue);
});

function rootExample(entry) {
    const text = entry.example.match(new RegExp("\\b" + entry.word + "\\b", "i"))[0];
    return {
        id: "roots-" + entry.word, rootWord: entry.word, en: entry.example,
        ja: "注目語の意味　" + entry.ja, category: "語源の例文", explanation: entry.cue,
        difficulty: deriveDifficulty(entry.example), wordCount: countWords(entry.example),
        learning: [{ term: entry.word, text, meaning: entry.ja }]
    };
}

async function loadRootExample(word) {
    try {
        const response = await fetch("../EnglishWordRoots/catalog.json?v=1");
        if (!response.ok) throw new Error("Vocabulary unavailable");
        const data = await response.json();
        const entry = data.words.find(e => e.word === word && /^[a-z]+$/.test(e.word));
        if (entry) return rootExample(entry);
    } catch {
        // A failed request for the companion site must not block the original lessons.
    }
    const notice = document.getElementById("word-notice");
    notice.hidden = false;
    notice.innerHTML = '語源の例文を開けませんでした。<a class="resource-link ghost-btn" href="../EnglishWordRoots/#words">単語一覧に戻る</a>';
    return null;
}

function rememberRootResult(result) {
    const key = "english-word-roots-listening-v1";
    try {
        const updates = JSON.parse(window.localStorage.getItem(key) || "{}");
        updates[result.question.rootWord] = result.isCorrect;
        window.localStorage.setItem(key, JSON.stringify(updates));
    } catch {
        const notice = document.getElementById("word-notice");
        notice.hidden = false;
        notice.textContent = "このブラウザでは語源の復習に結果を保存できません。";
    }
}

window.onload = async () => {
    try {
        const response = await fetch("questions.json?v=8");
        if (!response.ok) {
            throw new Error("Network response was not ok");
        }

        const rawQuestions = await response.json();
        const prepared = prepareQuestions(rawQuestions);
        allQuestions = prepared.questions;
        questionLookup = new Map(allQuestions.map((question) => [question.id, question]));
        validationIssues = prepared.issues;
        studyHistory = loadStudyHistory();
        mistakeBank = loadMistakeBank().filter((entry) => questionLookup.has(entry.questionId) || isGrammarQuizEntry(entry));

        const params = new URLSearchParams(window.location.search);
        const root = params.has("root") ? await loadRootExample(params.get("root")) : null;
        populateCategoryOptions();
        document.getElementById("collection-count").textContent = `全${allQuestions.length}問`;
        document.getElementById("collection-category").textContent = `${new Set(allQuestions.map(q => q.category)).size}カテゴリ`;
        syncModeDependentControls();
        updateSetupStatus();
        renderStudyDashboard();
        document.getElementById("trial-btn").disabled = trialQuestions().length < 3;
        const pending = lessonProgress.offer();
        const example = root || questionLookup.get(params.get("example"));
        const item = example?.learning.find(entry => entry.term === params.get("term"));
        if (root || item) {
            // A one-sentence detour must never replace a pending lesson.
            params.delete("example");
            params.set("q", example.id);
            linkedWordUrl = root ? wordLink(root) : "words.html?" + params;
            settings = { ...trialSettings(), count: 1, speed: 0.9, category: example.category, review: undefined };
            const label = root ? "語源カードに戻る" : "単語・フレーズに戻る";
            elements.homeBtn.textContent = label;
            elements.retryBtn.textContent = label;
            startSession([example]);
        } else if (params.has("resume")) {
            history.replaceState(null, "", "index.html");
            if (pending) lessonProgress.resumeQuestion(params.get("resume"));
        }

        if (validationIssues.length > 0) {
            console.warn("Question data issues:", validationIssues);
        }

    } catch (error) {
        elements.startBtn.disabled = true;
        document.getElementById("trial-panel").hidden = true;
        document.getElementById("collection-count").textContent = "読み込みエラー";
        elements.setupStatus.textContent = "問題を読み込めませんでした。通信を確認し、ページを再読み込みしてください。";
        console.error(error);
    }
};

Object.values(elements)
    .filter((element) => element instanceof HTMLSelectElement)
    .forEach((select) => {
        select.addEventListener("change", updateSetupStatus);
    });

elements.settingCustomCount.addEventListener("input", updateSetupStatus);
elements.settingMode.addEventListener("change", () => {
    syncModeDependentControls();
    updateSetupStatus();
});

elements.recommendedCategories.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) {
        return;
    }

    elements.settingCategory.value = button.dataset.category;
    updateSetupStatus();
    elements.settingCategory.focus();
});

elements.quickReviewActions.addEventListener("click", (event) => {
    const button = event.target.closest("[data-review-action]");
    if (!button || button.disabled) {
        return;
    }

    startQuickReviewSession(button.dataset.reviewAction);
});

elements.startBtn.addEventListener("click", () => {
    settings = readSettings();
    const pool = getFilteredQuestionPool(settings);

    if (pool.length === 0) {
        alert("条件に合う問題がありません。カテゴリや難易度を見直してください。");
        return;
    }

    const count = getEffectiveQuestionCount(settings.count, pool.length);
    if (count === 0) {
        alert("問題数は1問以上で入力してください。");
        updateSetupStatus();
        return;
    }

    startSession(shuffleArray(pool).slice(0, count));
});

elements.audioBtn.addEventListener("click", () => {
    if (currentQuestionState) playAudio();
});

const revealDialog = document.getElementById("reveal-dialog");

function confirmReveal(practice) {
    revealDialog.practice = practice;
    document.getElementById("reveal-note").textContent = practice
        ? "正解を見ながら入力を続けられます。この問題は正答数に含まれません。"
        : "この問題の解答を終了します。正解を見ると、正答数には含まれません。";
    document.getElementById("reveal-confirm").textContent = practice ? "正解を見て練習" : "正解を見る";
    revealDialog.showModal();
}

document.getElementById("reveal-cancel").addEventListener("click", () => revealDialog.close());
document.getElementById("reveal-confirm").addEventListener("click", () => {
    revealDialog.close();
    if (revealDialog.practice) useHint();
    else finalizeQuestion("revealed");
});

elements.hintBtn.addEventListener("click", () => {
    if (!currentQuestionState || currentQuestionState.finalized) return;
    if (settings.mode !== "shadowing" && currentQuestionState.hintsUsed === 2) confirmReveal(true);
    else useHint();
});

function useHint() {
    displayHint(++currentQuestionState.hintsUsed, settings.mode === "shadowing");
    updateQuestionStats();
    saveLesson();
    revealAnswerControls();
}

function displayHint(level, shadowing) {
    currentQuestionState.hintVisible = true;
    elements.enHint.textContent = getHintText(currentQuestionState.question, level);
    if (shadowing) {
        elements.hintBtn.disabled = level >= currentQuestionState.shadowingChunks.length;
        elements.liveFeedback.textContent = "フレーズを表示しました。";
    } else {
        elements.hintBtn.disabled = level >= 3;
        if (level >= 2) elements.hintBtn.textContent = "正解を見て練習";
        if (level >= 3) {
            elements.answerBtn.textContent = "練習を終える";
            elements.answerBtn.setAttribute("aria-haspopup", "false");
        }
        elements.liveFeedback.textContent = level >= 3
            ? "正解を見ながらの練習です。" : "";
    }
}

elements.answerBtn.addEventListener("click", () => {
    if (!currentQuestionState || currentQuestionState.finalized) {
        return;
    }

    if (settings.mode === "shadowing") {
        revealShadowingScript();
        return;
    }

    if (currentQuestionState.hintsUsed >= 3) finalizeQuestion("revealed");
    else confirmReveal(false);
});

elements.feedbackAudioBtn.addEventListener("click", () => {
    if (!currentQuestionState || !currentQuestionState.finalized) {
        return;
    }
    playAudio();
});

elements.shadowingChunkButtons.addEventListener("click", (event) => {
    const button = event.target.closest("[data-chunk-index]");
    if (!button) {
        return;
    }
    playShadowingChunk(parseInt(button.dataset.chunkIndex, 10));
});

elements.feedbackChunkButtons.addEventListener("click", (event) => {
    const button = event.target.closest("[data-chunk-index]");
    if (!button) {
        return;
    }
    playShadowingChunk(parseInt(button.dataset.chunkIndex, 10));
});

elements.shadowingRecordingPanel.addEventListener("toggle", () => {
    if (!elements.shadowingRecordingPanel.open && currentQuestionState?.isRecording) stopShadowingRecording();
});

elements.shadowingRecordBtn.addEventListener("click", () => {
    toggleShadowingRecording();
});

elements.shadowingPlaybackBtn.addEventListener("click", () => {
    playShadowingRecording();
});

elements.shadowingGoodBtn.addEventListener("click", () => {
    updateShadowingConfidence("ready");
});

elements.shadowingAgainBtn.addEventListener("click", () => {
    updateShadowingConfidence("again");
});

elements.shadowingFinishBtn.addEventListener("click", () => {
    if (!currentQuestionState || currentQuestionState.finalized) {
        return;
    }
    finalizeQuestion("shadowing");
});

elements.nextBtn.addEventListener("click", () => {
    if (!currentQuestionState || !currentQuestionState.finalized) {
        return;
    }

    if (elements.nextBtn.disabled) return;
    stopModelAudio();
    stopShadowingPlayback();
    currentIndex += 1;
    if (currentIndex >= playQueue.length) {
        showResult();
    } else {
        loadQuestion();
    }
});

elements.homeBtn.addEventListener("click", () => {
    returnToHome();
});

elements.retryBtn.addEventListener("click", () => {
    returnToHome();
});

elements.retryMissedBtn.addEventListener("click", () => {
    const missed = results.filter(result => result.needsReview)
        .sort((a, b) => b.reviewPriority - a.reviewPriority);
    offerReview(missed, settings);
});

function returnToHome() {
    saveLesson();
    stopModelAudio();
    stopShadowingPlayback();
    stopShadowingRecording({ discard: true });
    releaseSessionRecordings(results);
    if (linkedWordUrl) {
        window.location.href = linkedWordUrl;
        return;
    }
    results = [];
    playQueue = [];
    currentIndex = 0;
    currentQuestionState = null;
    lessonProgress.offer();
    showScreen("setup");
    updateSetupStatus();
    renderStudyDashboard();
}

function submitAnswer() {
    if (normalizeForProgress(elements.typeInput.value)) finalizeQuestion("submitted");
}

elements.submitBtn.addEventListener("click", submitAnswer);
elements.typeInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault();
        submitAnswer();
    }
});

function handleAnswerInput(event) {
    if (!currentQuestionState || currentQuestionState.finalized) return;
    const input = elements.typeInput.value;
    fitAnswer();
    revealAnswerControls();
    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveLesson, 200);
    elements.submitBtn.disabled = event.isComposing || !normalizeForProgress(input);
    if (!event.isComposing && answersMatch(input, getTargetText(currentQuestionState.question))) {
        finalizeQuestion("correct");
    }
}
elements.typeInput.addEventListener("input", handleAnswerInput);
elements.typeInput.addEventListener("compositionend", handleAnswerInput);

function prepareQuestions(rawQuestions) {
    const issues = [];

    const questions = rawQuestions
        .map((question, index) => {
            const normalized = {
                ...question,
                id: question.id || `q-${index + 1}`,
                wordCount: countWords(question.en),
                difficulty: question.difficulty || deriveDifficulty(question.en),
                blankOccurrence: Number.isInteger(question.blankOccurrence) ? question.blankOccurrence : 1
            };

            const blankMatches = countWholeWordMatches(normalized.en, normalized.blankWord);
            normalized.blankMatches = blankMatches;
            normalized.canUseBlank = blankMatches >= normalized.blankOccurrence && blankMatches > 0;

            if (!normalized.en || !normalized.ja || !normalized.category) {
                issues.push(`Question ${index + 1}: required fields are missing.`);
            }

            if (!normalized.canUseBlank) {
                issues.push(`Question ${index + 1}: blankWord "${normalized.blankWord}" does not match the sentence safely.`);
            }

            if (blankMatches > 1 && !question.blankOccurrence) {
                issues.push(`Question ${index + 1}: blankWord "${normalized.blankWord}" appears ${blankMatches} times. Consider setting blankOccurrence.`);
            }

            return normalized;
        })
        .filter((question) => question.en && question.ja && question.category);

    return { questions, issues };
}

function populateCategoryOptions() {
    const categories = [...new Set(allQuestions.map((question) => question.category))].sort((a, b) => a.localeCompare(b, "ja"));

    elements.settingCategory.innerHTML = '<option value="all">すべて</option>';
    categories.forEach((category) => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        elements.settingCategory.appendChild(option);
    });
}

function readSettings() {
    const mode = elements.settingMode.elements.mode.value;
    const type = mode === "shadowing" ? "sentence" : elements.settingType.value;

    return {
        mode,
        type,
        count: readQuestionCount(elements.settingCount, elements.settingCustomCount),
        category: elements.settingCategory.value,
        difficulty: elements.settingDifficulty.value,
        speed: parseFloat(elements.settingSpeed.value),
        guidance: elements.settingGuidance.value,
        translation: elements.settingTranslation.value
    };
}

function updateSetupStatus() {
    syncCustomCountControl(elements.settingCount, elements.settingCustomCount);

    if (allQuestions.length === 0) {
        elements.setupStatus.textContent = "問題データを読み込み中です。";
        return;
    }

    elements.settingCustomCount.max = String(Math.max(allQuestions.length, 1));

    const nextSettings = readSettings();
    document.getElementById("setting-category-value").textContent = nextSettings.category === "all" ? "" : nextSettings.category;
    const shadowing = nextSettings.mode === "shadowing";
    const task = nextSettings.type === "blank" ? "空欄の1語を入力します。" : "聞こえた英文をすべて入力します。";
    document.getElementById("mode-note").textContent = shadowing
        ? "音声に続けて発音し、自己評価を選びます。録音は任意です。"
        : (nextSettings.mode === "test" ? "カテゴリや語数を伏せて出題します。"
            : nextSettings.type === "blank" ? "穴埋めでは、" : "全文では、") + task;
    document.getElementById("guide-title").textContent = shadowing ? "音読の進め方" : "採点について";
    elements.modeGuide.textContent = shadowing
        ? "英文を表示すると、フレーズごとに再生できます。お手本に続けて音読し、自己評価を選びます。録音は任意です。"
        : (nextSettings.mode === "test" ? "集中モードでは文法カテゴリや語数を伏せます。" : "") +
          "最終正答率には音声を聞き、ヒントを使って正解した問題も含みます。ヒントなしの正答率も別に表示します。解答を見た問題はどちらも正答に含めません。日本語訳や打ち直しは採点に影響しません。";
    const pool = getFilteredQuestionPool(nextSettings);
    const count = getEffectiveQuestionCount(nextSettings.count, pool.length);

    if (nextSettings.count === null) {
        elements.startBtn.disabled = true;
        elements.setupStatus.textContent = "問題数は1問以上の整数で入力してください。";
        return;
    }

    const poolNotice = nextSettings.mode === "shadowing"
        ? `シャドーイング対応 ${pool.length}問`
        : nextSettings.type === "blank"
            ? `穴埋め対応 ${pool.length}問`
            : `${pool.length}問が条件に一致`;
    const countNotice = nextSettings.count > pool.length
        ? `選んだ ${nextSettings.count}問は上限を超えるため、${count}問を出題します`
        : `${count}問を出題します`;
    const validationNotice = validationIssues.length > 0
        ? ` / データ注意 ${validationIssues.length}件`
        : "";
    elements.startBtn.disabled = pool.length === 0;
    elements.setupStatus.textContent = pool.length === 0
        ? `条件に合う問題がありません${validationNotice}。カテゴリや難易度を見直してください。`
        : `${poolNotice}${validationNotice}。${countNotice}。`;
}

function syncModeDependentControls() {
    const isShadowing = elements.settingMode.elements.mode.value === "shadowing";
    if (isShadowing) {
        elements.settingType.value = "sentence";
    }
    elements.settingType.disabled = isShadowing;
}

function syncCustomCountControl(selectElement, customInput) {
    const isCustom = selectElement.value === "custom";
    customInput.classList.toggle("hidden", !isCustom);
    customInput.disabled = !isCustom;

    if (!isCustom && Number.isFinite(Number(selectElement.value))) {
        customInput.value = selectElement.value;
    }
}

function readQuestionCount(selectElement, customInput) {
    if (selectElement.value === "custom") {
        const parsed = Number(customInput.value);
        return Number.isInteger(parsed) && parsed >= 1 ? parsed : null;
    }

    const parsed = Number(selectElement.value);
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : null;
}

function getEffectiveQuestionCount(requestedCount, poolLength) {
    if (!Number.isInteger(requestedCount) || requestedCount < 1 || poolLength < 1) {
        return 0;
    }

    return Math.min(requestedCount, poolLength);
}

function loadStudyHistory() {
    try {
        const rawValue = window.localStorage.getItem(STORAGE_KEY);
        if (!rawValue) {
            return [];
        }
        const parsed = JSON.parse(rawValue);
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.warn("Failed to load study history.", error);
        return [];
    }
}

function loadMistakeBank() {
    try {
        const rawValue = window.localStorage.getItem(MISTAKE_BANK_KEY);
        if (!rawValue) {
            return [];
        }
        const parsed = JSON.parse(rawValue);
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.warn("Failed to load mistake bank.", error);
        return [];
    }
}

function persistStudyHistory() {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(studyHistory.slice(0, MAX_HISTORY_ITEMS)));
    } catch (error) {
        console.warn("Failed to persist study history.", error);
    }
}

function persistMistakeBank() {
    try {
        window.localStorage.setItem(MISTAKE_BANK_KEY, JSON.stringify(mistakeBank.slice(0, 100)));
    } catch (error) {
        console.warn("Failed to persist mistake bank.", error);
    }
}

document.getElementById("today-listening").addEventListener("click", () => startQuickReviewSession("today-3"));

function renderToday() {
    const { today3, grammar } = getMistakeBankStats().counts;
    const terms = new Set(allQuestions.flatMap(q => q.learning.map(item => item.term)));
    const due = [...terms].filter(wordDue).length;
    document.getElementById("today-panel").hidden = !due && !today3 && !grammar;
    document.getElementById("today-note").textContent = due
        ? "保存した表現や、聞き直した問題の表現を復習できます。" : "前回までに残った問題にもう一度挑戦しましょう。";
    for (const [key, label, count, unit] of [
        ["words", "単語・フレーズ", due, "件"], ["listening", "聞き取り", today3, "問"], ["grammar", "文法", grammar, "問"]
    ]) {
        const control = document.getElementById("today-" + key);
        control.hidden = !count;
        control.textContent = label + " " + count + unit;
    }
}

function renderStudyDashboard() {
    renderToday();
    if (!studyHistory.length && !mistakeBank.length) {
        elements.studyDashboard.classList.add("hidden");
        elements.recommendedCategories.innerHTML = "";
        elements.quickReviewActions.innerHTML = "";
        return;
    }

    const latest = studyHistory[0] || null;
    const recent = studyHistory.slice(0, 5);
    const comparableRecent = latest ? recent.filter((item) => comparableSession(item, latest)) : [];
    const averageAccuracy = comparableRecent.length > 0
        ? Math.round(comparableRecent.reduce((sum, item) => sum + Number(item.accuracy || 0), 0) / comparableRecent.length)
        : 0;
    const historyRecommended = getRecommendedCategories(recent.filter((item) => item.outcomes));
    const recommended = historyRecommended.length > 0
        ? historyRecommended
        : getRecommendedCategoriesFromBank();
    const patterns = getRecommendedPatterns(comparableRecent);
    const bankStats = getMistakeBankStats();

    elements.studyDashboard.classList.remove("hidden");
    elements.historySummary.textContent = latest
        ? buildDashboardSummary(latest, comparableRecent.length || recent.length, averageAccuracy, patterns)
        : `まだセッション履歴はありませんが、復習バンクに ${bankStats.total} 問あります。短い復習から始められます。`;

    if (!recommended.length) {
        elements.recommendedCategories.innerHTML = '<span class="badge">今回はおすすめカテゴリがありません</span>';
    } else {
        elements.recommendedCategories.innerHTML = recommended
            .map((item) => (
                `<button type="button" class="chip-btn" data-category="${escapeHtml(item.category)}">${escapeHtml(item.category)}</button>`
            ))
            .join("");
    }

    elements.mistakeBankSummary.textContent = bankStats.total > 0
        ? `復習候補は ${bankStats.total} 問です。ディクテーション ${bankStats.dictationTotal} 問 / 文法クイズ ${bankStats.grammarTotal} 問。最優先は ${bankStats.topLabel} です。`
        : "復習バンクは空です。新しく学習を始めると、必要な問題だけがここに残ります。";
    elements.quickReviewActions.innerHTML = renderQuickReviewActions(bankStats);
}

function getRecommendedCategories(historyItems) {
    const scores = new Map();

    historyItems.forEach((item) => {
        Object.entries(item.categoryStats || {}).forEach(([category, stats]) => {
            const score = (stats.reviewCount || 0) * 2 + (stats.mistakes || 0);
            if (score <= 0) {
                return;
            }
            scores.set(category, (scores.get(category) || 0) + score);
        });
    });

    return [...scores.entries()]
        .sort((left, right) => right[1] - left[1])
        .slice(0, 3)
        .map(([category, score]) => ({ category, score }));
}

function getRecommendedCategoriesFromBank() {
    const scores = new Map();

    mistakeBank.filter(isDictationBankEntry).forEach((entry) => {
        scores.set(entry.category, (scores.get(entry.category) || 0) + Number(entry.score || 0));
    });

    return [...scores.entries()]
        .sort((left, right) => right[1] - left[1])
        .slice(0, 3)
        .map(([category, score]) => ({ category, score }));
}

function getRecommendedPatterns(historyItems) {
    const scores = new Map();

    historyItems.forEach((item) => {
        Object.entries(item.patternStats || {}).forEach(([pattern, count]) => {
            if (pattern === "smooth") {
                return;
            }
            scores.set(pattern, (scores.get(pattern) || 0) + Number(count || 0));
        });
    });

    return [...scores.entries()]
        .sort((left, right) => right[1] - left[1])
        .slice(0, 2)
        .map(([pattern, score]) => ({ pattern, score }));
}

function getMistakeBankStats() {
    const dictationEntries = mistakeBank.filter(isDictationBankEntry);
    const grammarEntries = mistakeBank.filter(isGrammarQuizEntry);
    const total = dictationEntries.length + grammarEntries.length;
    const counts = {
        today3: Math.min(3, dictationEntries.length),
        all: dictationEntries.length,
        grammar: grammarEntries.length,
        listening: dictationEntries.filter((item) => !isShadowingEntry(item) && ["empty", "incomplete", "missing"].includes(item.primaryError)).length,
        order: dictationEntries.filter((item) => !isShadowingEntry(item) && item.primaryError === "word-order").length,
        form: dictationEntries.filter((item) => !isShadowingEntry(item) && item.primaryError === "word-form").length,
        hint: dictationEntries.filter((item) => !isShadowingEntry(item) && ["hint-dependent", "reference"].includes(item.primaryError)).length,
        shadowing: dictationEntries.filter((item) => isShadowingEntry(item)).length
    };

    const topEntry = getSortedMistakeBankEntries()[0] || null;

    return {
        total,
        dictationTotal: dictationEntries.length,
        grammarTotal: grammarEntries.length,
        counts,
        topLabel: topEntry ? getMistakeBankTopLabel(topEntry) : "なし"
    };
}

function renderQuickReviewActions(bankStats) {
    const actions = [
        {
            action: "today-3",
            title: bankStats.counts.today3 ? `今日の${bankStats.counts.today3}問` : "今日の復習",
            subtitle: bankStats.counts.today3 > 0 ? `${bankStats.counts.today3}問だけ集中復習` : "復習候補がありません",
            count: bankStats.counts.today3
        },
        {
            action: "all",
            title: "復習バンク全体",
            subtitle: bankStats.counts.all > 0 ? `ディクテーション ${bankStats.counts.all}問` : "未解決問題はありません",
            count: bankStats.counts.all
        },
        {
            action: "grammar-quiz",
            title: "文法クイズ復習",
            subtitle: bankStats.counts.grammar > 0 ? `誤答した文法問題 ${bankStats.counts.grammar}問` : "文法クイズの誤答はありません",
            count: bankStats.counts.grammar
        },
        {
            action: "listening-focus",
            title: "未入力・語の不足",
            subtitle: bankStats.counts.listening > 0 ? `未入力・語の不足 ${bankStats.counts.listening}問` : "候補なし",
            count: bankStats.counts.listening
        },
        {
            action: "order-focus",
            title: "語順復習",
            subtitle: bankStats.counts.order > 0 ? `語順系 ${bankStats.counts.order}問` : "候補なし",
            count: bankStats.counts.order
        },
        {
            action: "form-focus",
            title: "語形復習",
            subtitle: bankStats.counts.form > 0 ? `語形系 ${bankStats.counts.form}問` : "候補なし",
            count: bankStats.counts.form
        },
        {
            action: "hint-focus",
            title: "ヒント・解答参照",
            subtitle: bankStats.counts.hint > 0 ? `復習候補 ${bankStats.counts.hint}問` : "候補なし",
            count: bankStats.counts.hint
        },
        {
            action: "shadowing-focus",
            title: "シャドーイング復習",
            subtitle: bankStats.counts.shadowing > 0 ? `要再音読 ${bankStats.counts.shadowing}問` : "候補なし",
            count: bankStats.counts.shadowing
        }
    ];

    return actions
        .map((item) => `
            <button
                type="button"
                class="quick-action-btn"
                data-review-action="${item.action}"
                aria-haspopup="${item.action === "grammar-quiz" ? "false" : "dialog"}"
                ${item.count === 0 ? "disabled" : ""}
            >
                <strong>${escapeHtml(item.title)}</strong>
                <span>${escapeHtml(item.subtitle)}</span>
            </button>
        `)
        .join("");
}

function startQuickReviewSession(action) {
    if (action === "grammar-quiz") {
        window.location.href = "grammar-quiz.html?review=missed";
        return;
    }

    const entries = getQuickReviewEntries(action).map(entry => ({
        ...entry, question: questionLookup.get(entry.questionId)
    })).filter(entry => entry.question);
    offerReview(entries, readSettings());
}

const reviewDialog = document.getElementById("review-dialog");
const reviewStart = document.getElementById("review-start");
const reviewFull = document.getElementById("review-full");
const reviewSpoken = document.getElementById("review-spoken");

function offerReview(entries, defaults) {
    if (!entries.length) return;
    const writing = entries.filter(entry => !isShadowingEntry(entry));
    const spoken = entries.filter(isShadowingEntry);
    const counts = new Map();
    let hasPartial = false;
    const legacy = entries.some(entry => !validFormat(entry));
    for (const entry of entries) {
        const { type, speed } = reviewFormat(entry);
        const label = isShadowingEntry(entry) ? "シャドーイング" : formatNames[type];
        const key = `${label}（${speed}倍速）`;
        counts.set(key, (counts.get(key) || 0) + 1);
        if (type !== "sentence") hasPartial = true;
    }
    document.getElementById("review-title").textContent = `復習する問題（${entries.length}問）`;
    document.getElementById("review-options").textContent = [...counts]
        .map(([label, count]) => `${label}　${count}問`).join("\n");
    document.getElementById("legacy-note").hidden = !legacy;
    reviewDialog.setAttribute("aria-describedby", legacy ? "review-options legacy-note review-note" : "review-options review-note");
    reviewStart.hidden = !writing.length;
    reviewStart.textContent = legacy ? "表示した形式で復習" : "同じ形式で復習";
    reviewFull.hidden = !hasPartial;
    reviewFull.textContent = writing.length && spoken.length ? `全文に挑戦（${writing.length}問）` : "全文に挑戦";
    reviewSpoken.hidden = !spoken.length;
    reviewSpoken.className = writing.length ? "secondary-btn" : "primary-btn";
    reviewSpoken.textContent = `シャドーイングを復習（${spoken.length}問）`;
    if (writing.length && spoken.length) {
        reviewStart.textContent = `書き取りを復習（${writing.length}問）`;
    }
    reviewStart.onclick = () => beginReview(writing, defaults);
    reviewFull.onclick = () => beginReview(writing, defaults, true);
    reviewSpoken.onclick = () => beginReview(spoken, defaults);
    reviewDialog.showModal();
}

document.getElementById("review-cancel").addEventListener("click", () => reviewDialog.close());

function reviewFormat(entry) {
    // Older review records had neither format nor speed.
    const fallback = !isShadowingEntry(entry) && entry.question.canUseBlank ? "blank" : "sentence";
    return validFormat(entry) ? { type: entry.type, speed: entry.speed } : { type: fallback, speed: 0.75 };
}

function beginReview(entries, defaults, full = false) {
    reviewDialog.close();
    if (!entries.length) return;
    const review = {};
    for (const entry of entries) {
        const format = reviewFormat(entry);
        if (full) format.type = "sentence";
        review[entry.question.id] = format;
    }
    const mode = isShadowingEntry(entries[0]) ? "shadowing"
        : entries.every(entry => entry.mode === "test") ? "test" : "practice";
    const first = review[entries[0].question.id];
    const mixed = Object.values(review).some(f => f.type !== first.type || f.speed !== first.speed);
    settings = {
        ...defaults, ...first, count: entries.length, mode,
        review: mixed ? review : undefined
    };
    startSession(entries.map(entry => entry.question));
}

function getQuickReviewEntries(action) {
    const sorted = getSortedMistakeBankEntries().filter(isDictationBankEntry);

    switch (action) {
        case "today-3":
            return sorted.slice(0, 3);
        case "all":
            return sorted;
        case "listening-focus":
            return sorted.filter((item) => ["empty", "incomplete", "missing"].includes(item.primaryError));
        case "order-focus":
            return sorted.filter((item) => item.primaryError === "word-order");
        case "form-focus":
            return sorted.filter((item) => item.primaryError === "word-form");
        case "hint-focus":
            return sorted.filter((item) => ["hint-dependent", "reference"].includes(item.primaryError));
        case "shadowing-focus":
            return sorted.filter((item) => isShadowingEntry(item));
        default:
            return [];
    }
}

function getSortedMistakeBankEntries() {
    return [...mistakeBank].sort((left, right) => {
        if (right.score !== left.score) {
            return right.score - left.score;
        }
        return Number(left.lastSeenAt || 0) - Number(right.lastSeenAt || 0);
    });
}

function comparableSession(item, latest) {
    return Boolean(item.outcomes && latest.outcomes && !item.mixed && !latest.mixed && item.sessionMode === latest.sessionMode &&
        ["type", "translation", "difficulty", "speed", "category", "guidance"].every(
            (key) => item.settings[key] === latest.settings[key]
        ));
}

function buildDashboardSummary(latest, recentCount, averageAccuracy, patterns) {
    if (!latest.outcomes) return "前回は旧方式の記録です。新しい正答率は次の学習から表示します。";
    if (latest.sessionMode === "shadowing") {
        return `前回の自己評価　「音読できた」${latest.totalReady} / ${latest.total}問`;
    }
    const recent = !latest.mixed && recentCount > 1 ? ` 同じ設定でのヒントなし正答率は直近${recentCount}回の平均で${averageAccuracy}%です。` : "";
    const notice = patterns.length ? ` 復習項目　${patterns.map((item) => getPatternLabel(item.pattern)).join("、")}` : "";
    const final = latest.finalAccuracy == null ? "" : `最終正答率 ${latest.finalAccuracy}%　`;
    return `前回　${final}ヒントなし正答率 ${latest.accuracy}%（${latest.correct} / ${latest.total}問）。${recent}${notice}`;
}

function isShadowingEntry(entry) {
    return entry && entry.mode === "shadowing";
}

function isGrammarQuizEntry(entry) {
    return Boolean(entry && (entry.source === GRAMMAR_QUIZ_SOURCE || entry.mode === GRAMMAR_QUIZ_SOURCE));
}

function isDictationBankEntry(entry) {
    return Boolean(entry && !isGrammarQuizEntry(entry) && questionLookup.has(entry.questionId));
}

function getMistakeBankTopLabel(entry) {
    if (isGrammarQuizEntry(entry)) {
        return `文法クイズ / ${entry.category}`;
    }

    return `${entry.category} / ${getPatternLabel(entry.primaryError)}`;
}

function isShadowingResult(result) {
    return result && result.mode === "shadowing";
}

function getFilteredQuestionPool(customSettings) {
    return allQuestions.filter((question) => {
        const categoryMatch = customSettings.category === "all" || question.category === customSettings.category;
        const difficultyMatch = customSettings.difficulty === "all" || question.difficulty === customSettings.difficulty;
        const blankMatch = customSettings.type !== "blank" || question.canUseBlank;
        return categoryMatch && difficultyMatch && blankMatch;
    });
}

function startSession(queue, saved = null) {
    if (!saved && !linkedWordUrl && !lessonProgress.allowNew()) return;
    stopModelAudio();
    stopShadowingPlayback();
    stopShadowingRecording({ discard: true });
    releaseSessionRecordings(results);
    playQueue = queue;
    currentIndex = saved?.index ?? 0;
    results = saved ? saved.answers.map((answer, index) =>
        makeResult(queue[index], answer, answer.status, answer.userAnswer, answer.elapsedMs)) : [];
    currentQuestionState = null;
    document.body.classList.toggle("hide-guidance", settings.guidance === "hide");
    showScreen("play");
    loadQuestion(saved?.answers[currentIndex] ?? saved?.draft);
}

function loadQuestion(saved = null) {
    stopModelAudio();
    const question = playQueue[currentIndex];
    const isShadowing = settings.mode === "shadowing";
    const blank = !isShadowing && formatFor(question).type === "blank";
    const metaHidden = settings.mode === "test";
    const shadowingChunks = buildShadowingChunks(question);
    const item = focusItem(question);
    const type = formatFor(question).type;
    reviewSpeed.value = String(formatFor(question).speed);
    setRepeat(false);
    document.getElementById("playback-note").textContent = "";

    currentQuestionState = {
        question,
        audioPlays: 0,
        chunkPlays: 0,
        hintsUsed: 0,
        finalized: false,
        startedAt: Date.now(),
        scriptReveals: 0,
        transcriptVisible: false,
        activeChunkIndex: null,
        shadowingChunks,
        chunkPlayCounts: shadowingChunks.map(() => 0),
        isRecording: false
    };
    if (saved) {
        const state = currentQuestionState;
        state.startedAt -= saved.elapsedMs;
        for (const key of ["audioPlays", "chunkPlays", "hintsUsed", "scriptReveals", "transcriptVisible", "activeChunkIndex", "chunkPlayCounts"]) {
            state[key] = saved[key];
        }
        state.chunkPlayCounts = shadowingChunks.map((_, i) => saved.chunkPlayCounts[i] || 0);
        state.finalized = results.length > currentIndex;
        if (state.finalized) state.resultIndex = currentIndex;
    }

    document.getElementById("listening-tip").open = !window.matchMedia("(max-width: 37.5em)").matches;
    elements.progressText.textContent = `問題 ${currentIndex + 1} / ${playQueue.length}`;
    const progress = document.getElementById("progress");
    progress.max = playQueue.length;
    progress.value = currentIndex + 1;
    elements.categoryBadge.textContent = item ? formatNames[type] : metaHidden ? "カテゴリは回答後に表示" : question.category;
    elements.difficultyBadge.textContent = item ? "入門" : metaHidden ? "集中モード" : difficultyLabel(question.difficulty);
    elements.focusSummary.textContent = LISTENING_CUES[question.category] || "";
    elements.focusSummary.parentElement.classList.toggle("hidden", Boolean(item) || metaHidden || !elements.focusSummary.textContent);
    elements.jaText.textContent = item ? item.meaning : question.ja;
    elements.enDisplay.lang = blank ? "en" : "ja";
    elements.jaText.classList.toggle("hidden", settings.translation === "hide" || isShadowing);
    elements.enDisplay.textContent = item ? "聞こえた" + countWords(item.text) + "語を入力してください。" : isShadowing
        ? "音声を聞いて、声に出してみてください。"
        : blank
            ? maskBlankWord(question)
            : metaHidden ? "聞こえた英文を入力してください。" : `${question.wordCount}語の英文を入力してください。`;
    elements.enHint.textContent = "";
    elements.liveFeedback.textContent = "";
    elements.shadowingSummary.textContent = isShadowing
        ? "英文を表示すると、元の音声をフレーズごとに再生できます。" : "";

    elements.typeInput.value = saved?.userAnswer ?? "";
    elements.typeInput.rows = blank || item ? 1 : 2;
    document.getElementById("input-label").textContent = item ? formatNames[type] + "を入力（一致すると自動採点）" : blank
        ? "空欄の1語を入力（一致すると自動採点）" : "全文を入力（一致すると自動採点）";
    elements.typeInput.disabled = false;
    elements.inputArea.classList.toggle("hidden", isShadowing);
    elements.rulesBox.classList.toggle("hidden", isShadowing);
    elements.hintBtn.setAttribute("aria-describedby", isShadowing ? "shadowing-summary" : "hint-note");
    elements.submitBtn.classList.toggle("hidden", isShadowing);
    elements.submitBtn.disabled = !normalizeForProgress(elements.typeInput.value);
    elements.audioBtn.disabled = false;
    elements.hintBtn.disabled = false;
    elements.answerBtn.disabled = false;
    elements.audioBtn.textContent = isShadowing || linkedWordUrl || (saved && !saved.audioPlays) ? "音声を聞く" : "もう一度聞く";
    elements.hintBtn.textContent = isShadowing ? "キーフレーズ" : "ヒントを表示";
    elements.answerBtn.textContent = isShadowing ? "スクリプト表示" : "正解を見る";
    elements.answerBtn.setAttribute("aria-haspopup", isShadowing ? "false" : "dialog");
    elements.shadowingPanel.classList.toggle("hidden", !isShadowing);
    elements.shadowingChunkPractice.classList.add("hidden");
    elements.shadowingChunkButtons.innerHTML = "";
    elements.shadowingChunkSummary.textContent = "";
    elements.feedbackChunkPractice.classList.add("hidden");
    elements.feedbackChunkButtons.innerHTML = "";
    elements.feedbackChunkSummary.textContent = "";
    elements.shadowingRecordingPanel.classList.toggle("hidden", !isShadowing);
    elements.shadowingRecordingSummary.textContent = getShadowingRecordingUnavailableMessage();
    elements.shadowingRecordBtn.textContent = "音読を録音";
    elements.shadowingPlaybackBtn.disabled = true;
    elements.shadowingFinishBtn.disabled = false;
    elements.answerReplayPanel.classList.add("hidden");
    elements.answerReplayText.textContent = "";
    elements.questionFeedback.classList.add("hidden");
    document.getElementById("response").hidden = false;
    document.getElementById("practice-details").open = false;
    document.getElementById("self-evaluation").open = isShadowing;
    document.getElementById("evaluation-label").textContent = isShadowing ? "音読の自己評価（必須）" : "音読の自己評価（任意）";
    elements.feedbackChunkPractice.open = false;
    elements.shadowingRecordingPanel.open = false;
    setShadowingButtonState(null);

    updateQuestionStats();
    if (currentQuestionState.finalized) {
        presentAnswer(results[currentIndex]);
        return;
    }
    if (saved?.scriptReveals) displayTranscript();
    if (saved?.hintsUsed) {
        if (saved.hintVisible) displayHint(saved.hintsUsed, isShadowing);
        else elements.hintBtn.disabled = isShadowing && saved.hintsUsed >= shadowingChunks.length;
    }
    if (saved && !elements.liveFeedback.textContent) elements.liveFeedback.textContent = "再開しました。音声は再生ボタンで聞けます。";
    saveLesson();
    if (!saved && !linkedWordUrl) playAudio();
    fitAnswer();
    window.scrollTo(0, 0);
    if (isShadowing || window.matchMedia("(pointer: coarse)").matches) elements.progressText.focus({ preventScroll: true });
    else elements.typeInput.focus();
}

async function playAudio(options = {}) {
    const state = currentQuestionState;
    const review = state.finalized;
    const chunk = state.shadowingChunks[options.chunkIndex];
    const segment = chunk || options.item || (!review && focusItem(state.question));
    const note = review ? document.getElementById("playback-note") : elements.liveFeedback;
    const speed = review ? Number(reviewSpeed.value) : formatFor(state.question).speed;
    try {
        const played = await playModel(state.question, segment, speed, review && repeating);
        if (!played || state !== currentQuestionState || review !== state.finalized) return;
    } catch {
        note.textContent = "音声を再生できませんでした。通信を確認し、もう一度お試しください。";
        if (!review) elements.audioBtn.textContent = "音声を聞く";
        return;
    }
    if (!options.item) {
        trackAudioPlay(options);
        saveLesson();
    }
    if (!review) elements.audioBtn.textContent = "もう一度聞く";
    note.textContent = chunk ? "フレーズ " + (options.chunkIndex + 1) + "　" + chunk.text
        : options.item ? "表現　" + options.item.text : "";
}

function trackAudioPlay(options) {
    if (currentQuestionState) {
        if (options.kind === "chunk") {
            currentQuestionState.chunkPlays += 1;
            currentQuestionState.activeChunkIndex = options.chunkIndex ?? null;
            if (Number.isInteger(options.chunkIndex) && currentQuestionState.chunkPlayCounts[options.chunkIndex] != null) {
                currentQuestionState.chunkPlayCounts[options.chunkIndex] += 1;
            }
        } else {
            currentQuestionState.audioPlays += 1;
        }
        if (currentQuestionState.finalized && currentQuestionState.resultIndex != null) {
            const result = results[currentQuestionState.resultIndex];
            if (options.kind === "chunk") {
                result.chunkPlays = currentQuestionState.chunkPlays;
                result.activeChunkIndex = currentQuestionState.activeChunkIndex;
                result.chunkPlayCounts = [...currentQuestionState.chunkPlayCounts];
                if (!isShadowingResult(result)) renderFeedbackChunkPractice(result);
            }
            if (isShadowingResult(result)) {
                result.audioPlays = currentQuestionState.audioPlays;
                result.analysis = analyzeResult(result);
                result.reviewPriority = result.analysis.reviewPriority;
                result.needsReview = shouldResultNeedReview(result);
                showQuestionFeedback(result);
            }
        }
        updateQuestionStats();
        if (settings.mode === "shadowing" && currentQuestionState.transcriptVisible) {
            renderShadowingChunkPractice(currentQuestionState);
        }
    }
}

function updateQuestionStats() {
    if (!currentQuestionState) {
        return;
    }

    const review = currentQuestionState.finalized && settings.mode !== "shadowing";
    const count = review ? results[currentQuestionState.resultIndex].audioPlays : currentQuestionState.audioPlays;
    elements.audioCount.textContent = `${review ? "解答前の再生" : "再生"}: ${count}回`;
    if (settings.mode === "shadowing") {
        elements.hintCount.textContent = `キーフレーズ: ${currentQuestionState.hintsUsed}回`;
        elements.mistakeCount.textContent = `スクリプト: ${currentQuestionState.scriptReveals}回`;
    } else {
        elements.hintCount.textContent = `ヒント: ${currentQuestionState.hintsUsed}回`;
        elements.mistakeCount.textContent = currentQuestionState.finalized ? "採点済み"
            : currentQuestionState.hintsUsed >= 3 ? "解答参照" : "解答中";
    }
}

function getTargetText(question) {
    if (focusItem(question)) return focusItem(question).text;
    return formatFor(question).type === "blank" ? question.blankWord : question.en;
}

function revealShadowingScript() {
    const state = currentQuestionState;
    if (!state || state.finalized) return;
    state.transcriptVisible = !state.transcriptVisible;
    if (state.transcriptVisible) state.scriptReveals += 1;
    displayTranscript();
    saveLesson();
}

function displayTranscript() {
    const state = currentQuestionState;
    state.hintVisible = false;
    elements.enDisplay.lang = state.transcriptVisible ? "en" : "ja";
    elements.enDisplay.textContent = state.transcriptVisible ? state.question.en : "音声のみ";
    elements.jaText.classList.toggle("hidden", !state.transcriptVisible || settings.translation === "hide");
    elements.answerBtn.textContent = state.transcriptVisible ? "スクリプトを隠す" : "スクリプト表示";
    elements.enHint.textContent = "";
    elements.liveFeedback.textContent = "";
    if (state.transcriptVisible) renderShadowingChunkPractice(state);
    else elements.shadowingChunkPractice.classList.add("hidden");
    updateQuestionStats();
}

function playShadowingChunk(chunkIndex) {
    if (!currentQuestionState?.shadowingChunks[chunkIndex]) return;
    playAudio({ kind: "chunk", chunkIndex });
}

function canUseShadowingRecording() {
    return Boolean(
        window.MediaRecorder &&
        navigator.mediaDevices &&
        typeof navigator.mediaDevices.getUserMedia === "function"
    );
}

function getShadowingRecordingUnavailableMessage() {
    return canUseShadowingRecording()
        ? "お手本のあとに自分の音読を録り、聞き返してズレを確認できます。"
        : "この環境では録音できません。録音を省いて音読の自己評価に進めます。";
}

async function toggleShadowingRecording() {
    if (!currentQuestionState || currentQuestionState.resultIndex == null) {
        return;
    }

    if (!canUseShadowingRecording()) {
        elements.shadowingRecordingSummary.textContent = getShadowingRecordingUnavailableMessage();
        return;
    }

    if (shadowingRecorder && shadowingRecorder.state === "recording") {
        stopShadowingRecording();
        return;
    }

    const result = results[currentQuestionState.resultIndex];
    if (!result || !isShadowingResult(result)) {
        return;
    }

    const state = currentQuestionState;
    elements.shadowingRecordBtn.disabled = true;
    try {
        if (!shadowingRecorderStream) {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (document.hidden || state !== currentQuestionState || results[state.resultIndex] !== result || !elements.shadowingRecordingPanel.open) {
                stream.getTracks().forEach((track) => track.stop());
                if (state === currentQuestionState) updateShadowingRecordingPanel(result);
                return;
            }
            shadowingRecorderStream = stream;
        }

        stopModelAudio();
        stopShadowingPlayback();
        shadowingRecordChunks = [];
        shadowingRecorder = new MediaRecorder(shadowingRecorderStream);
        shadowingRecorderDiscardOnStop = false;
        currentQuestionState.isRecording = true;
        result.recordingStatus = "recording";
        result.recordingStartedAt = Date.now();
        syncShadowingResultState(result);

        shadowingRecorder.addEventListener("dataavailable", (event) => {
            if (event.data && event.data.size > 0) {
                shadowingRecordChunks.push(event.data);
            }
        });

        shadowingRecorder.addEventListener("stop", () => {
            const shouldDiscard = shadowingRecorderDiscardOnStop;
            shadowingRecorderDiscardOnStop = false;
            shadowingRecorder = null;
            if (shouldDiscard || state !== currentQuestionState) {
                shadowingRecordChunks = [];
                releaseShadowingRecorderStream();
                return;
            }
            finalizeShadowingRecording(result);
        }, { once: true });

        shadowingRecorder.start();
        updateShadowingRecordingPanel(result);
        shadowingRecordTimerId = window.setInterval(() => {
            updateShadowingRecordingPanel(result);
        }, 400);
    } catch (error) {
        console.warn("Recording could not start.", error);
        if (state !== currentQuestionState) return;
        releaseShadowingRecorderStream();
        currentQuestionState.isRecording = false;
        result.recordingStatus = "blocked";
        syncShadowingResultState(result);
    }
}

function stopShadowingRecording(options = {}) {
    if (shadowingRecordTimerId) {
        window.clearInterval(shadowingRecordTimerId);
        shadowingRecordTimerId = null;
    }

    if (!shadowingRecorder || shadowingRecorder.state !== "recording") {
        if (options.discard) {
            shadowingRecordChunks = [];
        }
        return;
    }

    if (currentQuestionState) {
        currentQuestionState.isRecording = false;
    }

    const result = currentQuestionState && currentQuestionState.resultIndex != null
        ? results[currentQuestionState.resultIndex]
        : null;

    if (result) {
        result.recordingStatus = options.discard ? "idle" : "processing";
        updateShadowingRecordingPanel(result);
    }

    shadowingRecorderDiscardOnStop = Boolean(options.discard);
    shadowingRecorder.stop();

    if (options.discard) {
        shadowingRecordChunks = [];
    }
}

function finalizeShadowingRecording(result) {
    if (!result) {
        shadowingRecordChunks = [];
        return;
    }

    if (result.recordingUrl) {
        URL.revokeObjectURL(result.recordingUrl);
    }

    const elapsedMs = Math.max(0, Date.now() - Number(result.recordingStartedAt || Date.now()));
    const hasAudio = shadowingRecordChunks.length > 0;
    const audioBlob = hasAudio ? new Blob(shadowingRecordChunks, { type: shadowingRecordChunks[0].type || "audio/webm" }) : null;

    result.recordingUrl = hasAudio ? URL.createObjectURL(audioBlob) : "";
    result.recordingTakes = Number(result.recordingTakes || 0) + (hasAudio ? 1 : 0);
    result.recordingDurationSec = Math.max(1, Math.round(elapsedMs / 1000));
    result.recordingStatus = hasAudio ? "ready" : "idle";
    result.recordingStartedAt = null;
    shadowingRecordChunks = [];
    releaseShadowingRecorderStream();

    if (currentQuestionState) {
        currentQuestionState.isRecording = false;
    }

    syncShadowingResultState(result);
}

function playShadowingRecording() {
    if (!currentQuestionState || currentQuestionState.resultIndex == null) {
        return;
    }

    const result = results[currentQuestionState.resultIndex];
    if (!result || !result.recordingUrl) {
        return;
    }

    stopShadowingPlayback();
    shadowingPlaybackAudio = new Audio(result.recordingUrl);
    shadowingPlaybackAudio.addEventListener("ended", () => {
        shadowingPlaybackAudio = null;
        updateShadowingRecordingPanel(result);
    }, { once: true });
    shadowingPlaybackAudio.play().catch((error) => {
        console.warn("Playback failed.", error);
        shadowingPlaybackAudio = null;
        updateShadowingRecordingPanel(result);
    });

    result.selfPlaybackCount = Number(result.selfPlaybackCount || 0) + 1;
    syncShadowingResultState(result);
}

function stopShadowingPlayback() {
    if (!shadowingPlaybackAudio) {
        return;
    }

    shadowingPlaybackAudio.pause();
    shadowingPlaybackAudio.currentTime = 0;
    shadowingPlaybackAudio = null;
}

function releaseShadowingRecorderStream() {
    if (!shadowingRecorderStream) {
        return;
    }

    shadowingRecorderStream.getTracks().forEach((track) => track.stop());
    shadowingRecorderStream = null;
}

function releaseSessionRecordings(sessionResults) {
    sessionResults.forEach((result) => {
        if (result.recordingUrl) {
            URL.revokeObjectURL(result.recordingUrl);
            result.recordingUrl = "";
        }
    });
}

function updateShadowingRecordingPanel(result) {
    if (!isShadowingResult(result)) {
        elements.shadowingRecordingPanel.classList.add("hidden");
        return;
    }

    elements.shadowingRecordingPanel.classList.remove("hidden");
    elements.shadowingRecordingSummary.textContent = getShadowingRecordingSummary(result);
    elements.shadowingRecordBtn.disabled = !canUseShadowingRecording() || result.recordingStatus === "processing";
    elements.shadowingRecordBtn.textContent = result.recordingStatus === "recording" ? "録音を止める" : "音読を録音";
    elements.shadowingPlaybackBtn.disabled = !result.recordingUrl || result.recordingStatus === "recording";
}

function getShadowingRecordingSummary(result) {
    if (!canUseShadowingRecording()) {
        return getShadowingRecordingUnavailableMessage();
    }

    if (result.recordingStatus === "recording") {
        const seconds = Math.max(1, Math.floor((Date.now() - Number(result.recordingStartedAt || Date.now())) / 1000));
        return `録音中　${seconds}秒`;
    }

    if (result.recordingStatus === "processing") {
        return "録音を処理しています。数秒待ってから聞き返せます。";
    }

    if (result.recordingStatus === "blocked") {
        return "マイク権限を使えませんでした。ブラウザの権限設定を確認してください。";
    }

    if (result.recordingUrl) {
        return `録音 ${result.recordingTakes || 0}回 / 聞き返し ${result.selfPlaybackCount || 0}回です。お手本と比べて、語尾や間の取り方を確認しましょう。`;
    }

    return "録音はこの問題で聞き返せます。中断すると音声は消えます。";
}

function syncShadowingResultState(result) {
    if (!result) {
        return;
    }

    result.analysis = analyzeResult(result);
    result.reviewPriority = result.analysis.reviewPriority;
    result.needsReview = shouldResultNeedReview(result);
    showQuestionFeedback(result);
    saveLesson();
}

function renderShadowingChunkPractice(questionState) {
    if (!questionState || !questionState.shadowingChunks || questionState.shadowingChunks.length === 0) {
        elements.shadowingChunkPractice.classList.add("hidden");
        return;
    }

    elements.shadowingChunkPractice.classList.remove("hidden");
    elements.shadowingChunkSummary.textContent = questionState.chunkPlays > 0
        ? `フレーズ再生　計 ${questionState.chunkPlays} 回`
        : "聞きたい部分を選んでください。";
    renderShadowingChunkButtons(elements.shadowingChunkButtons,
        questionState.shadowingChunks,
        questionState.chunkPlayCounts,
        questionState.activeChunkIndex
    );
}

function renderFeedbackChunkPractice(result) {
    if (!result.shadowingChunks || result.shadowingChunks.length === 0) {
        elements.feedbackChunkPractice.classList.add("hidden");
        elements.feedbackChunkButtons.innerHTML = "";
        elements.feedbackChunkSummary.textContent = "";
        return;
    }

    elements.feedbackChunkPractice.classList.remove("hidden");
    elements.feedbackChunkSummary.textContent = result.chunkPlays > 0
        ? `フレーズ反復は ${result.chunkPlays} 回です。`
        : "気になる部分を選んで再生できます。";
    renderShadowingChunkButtons(elements.feedbackChunkButtons,
        result.shadowingChunks,
        result.chunkPlayCounts || [],
        result.activeChunkIndex
    );
}

function renderShadowingChunkButtons(container, chunks, counts, activeChunkIndex) {
    const focused = document.activeElement;
    const focusIndex = focused?.parentElement === container ? focused.dataset.chunkIndex : null;
    container.innerHTML = chunks
        .map((chunk, index) => {
            const playCount = Number(counts[index] || 0);
            return `
                <button
                    type="button"
                    class="chunk-btn ${activeChunkIndex === index ? "is-active" : ""}"
                    data-chunk-index="${index}"
                >
                    <strong>フレーズ ${index + 1}${playCount > 0 ? ` / ${playCount}回` : ""}</strong>
                    <span lang="en">${escapeHtml(chunk.text)}</span>
                </button>
            `;
        })
        .join("");
    if (focusIndex != null) container.children[focusIndex]?.focus({ preventScroll: true });
}

function answersMatch(input, target) {
    return normalizeForProgress(input) === normalizeForProgress(target);
}

function classifyAttempt(state, status, input, target) {
    if (status === "revealed" || state.hintsUsed >= 3) return "reference";
    if (!answersMatch(input, target)) return "incorrect";
    if (state.audioPlays === 0) return "unplayed";
    if (state.hintsUsed > 0) return "hint";
    return state.audioPlays === 1 ? "first" : "replay";
}

function finalizeQuestion(status) {
    if (!currentQuestionState || currentQuestionState.finalized) {
        return;
    }

    currentQuestionState.finalized = true;

    const state = currentQuestionState;
    const answer = settings.mode === "shadowing" ? "" : elements.typeInput.value.trim();
    const result = makeResult(state.question, state, status, answer, Date.now() - state.startedAt);
    if (result.question.rootWord) {
        rememberRootResult(result);
    } else if (!isShadowingResult(result) && (result.audioPlays >= 2 || result.needsReview)) {
        const question = result.question;
        const target = " " + normalizeForProgress(result.targetText) + " ";
        const answer = " " + normalizeForProgress(result.userAnswer) + " ";
        const relevant = question.learning.find(item => {
            const text = " " + normalizeForProgress(item.text) + " ";
            return result.type === "sentence" ? !answer.includes(text) : text.includes(target);
        }) || question.learning[0];
        changeWord(relevant.term, "suggest", question.id);
    }
    results.push(result);
    currentQuestionState.resultIndex = results.length - 1;

    presentAnswer(result);
    saveLesson();
}

function makeResult(question, state, status, userAnswer, elapsedMs) {
    const shadowingMode = settings.mode === "shadowing";
    const targetText = shadowingMode ? question.en : getTargetText(question);
    const outcome = shadowingMode ? null : classifyAttempt(state, status, userAnswer, targetText);
    const isCorrect = outcome === "first" || outcome === "replay";

    const result = {
        question,
        mode: settings.mode,
        type: formatFor(question).type,
        speed: formatFor(question).speed,
        status,
        outcome,
        isCorrect,
        targetText,
        userAnswer,
        audioPlays: state.audioPlays,
        chunkPlays: state.chunkPlays,
        hintsUsed: state.hintsUsed,
        mistakes: Number(outcome === "incorrect"),
        scriptReveals: state.scriptReveals,
        transcriptVisible: state.transcriptVisible,
        shadowingChunks: buildShadowingChunks(question),
        chunkPlayCounts: [...state.chunkPlayCounts],
        activeChunkIndex: state.activeChunkIndex,
        recordingUrl: "",
        recordingTakes: state.recordingTakes || 0,
        selfPlaybackCount: state.selfPlaybackCount || 0,
        recordingDurationSec: 0,
        recordingStatus: "idle",
        recordingStartedAt: null,
        elapsedMs,
        spokenConfidence: state.spokenConfidence ?? null,
        needsReview: false
    };

    result.analysis = analyzeResult(result);
    result.reviewPriority = result.analysis.reviewPriority;
    result.needsReview = shouldResultNeedReview(result);

    return result;
}

function presentAnswer(result) {
    stopModelAudio();
    elements.jaText.textContent = result.question.ja;
    renderFeedbackWords(result.question);
    document.getElementById("response").hidden = true;
    elements.submitBtn.disabled = true;
    elements.typeInput.disabled = true;
    updateQuestionStats();
    elements.audioBtn.disabled = true;
    elements.hintBtn.disabled = true;
    elements.answerBtn.disabled = true;
    elements.shadowingFinishBtn.disabled = true;
    elements.shadowingPanel.classList.add("hidden");

    showQuestionFeedback(result);
    elements.questionFeedbackTitle.focus({ preventScroll: true });
    elements.questionFeedback.scrollIntoView({ block: "start" });
}

function analyzeResult(result) {
    if (isShadowingResult(result)) {
        const again = result.spokenConfidence === "again";
        return {
            primaryError: again ? "shadowing-again" : "smooth",
            reviewPriority: again ? 6 : 0,
            priorityLabel: again ? "もう一度練習" : "",
            tags: [],
            nextStep: ""
        };
    }

    const targetTokens = tokenizeForDiff(result.targetText);
    const userTokens = tokenizeForDiff(result.userAnswer);
    const operations = diffTokens(targetTokens, userTokens);
    const missingTokens = operations.filter((item) => item.type === "missing").map((item) => item.value);
    const extraTokens = operations.filter((item) => item.type === "extra").map((item) => item.value);
    const sameInventory = hasSameTokenInventory(targetTokens, userTokens);
    const looksIncomplete = userTokens.length > 0 && isTokenPrefix(userTokens, targetTokens);
    const looksSpellingIssue = !sameInventory &&
        missingTokens.length === extraTokens.length &&
        missingTokens.length > 0 &&
        missingTokens.every((token, index) => areTokensSimilar(token, extraTokens[index]));

    let primaryError = "smooth";
    if (result.outcome === "reference") primaryError = "reference";
    else if (result.outcome === "hint") primaryError = "hint-dependent";
    else if (result.outcome === "unplayed") primaryError = "unplayed";
    else if (!result.userAnswer) primaryError = "empty";
    else if (!result.isCorrect && looksIncomplete) primaryError = "incomplete";
    else if (!result.isCorrect && sameInventory) primaryError = "word-order";
    else if (!result.isCorrect && looksSpellingIssue) primaryError = "word-form";
    else if (!result.isCorrect && missingTokens.length > extraTokens.length) primaryError = "missing";
    else if (!result.isCorrect && extraTokens.length > missingTokens.length) primaryError = "extra";
    else if (!result.isCorrect) primaryError = "mixed";
    else if (result.spokenConfidence === "again") primaryError = "shadowing-again";

    const tags = result.outcome === "incorrect"
        ? [{ label: getPatternLabel(primaryError), tone: "warning" }] : [];
    const nextStep = {
        reference: "練習例　解答を隠して、同じ文をもう一度聞く。",
        "hint-dependent": "練習例　ヒントに出た部分を音声だけで確認する。",
        "word-order": "練習例　下の語の並びを見比べてから、文を通して聞く。",
        "word-form": "練習例　違いのある語のつづりや語尾を確認する。",
        incomplete: "練習例　入力の続きにあたる部分を聞き直す。"
    }[primaryError] || "";
    return {
        primaryError, tags, nextStep,
        reviewPriority: result.mistakes * 6 + result.hintsUsed + missingTokens.length + extraTokens.length
            + (result.spokenConfidence === "again" ? 3 : 0),
        priorityLabel: getPatternLabel(primaryError)
    };
}

function shouldResultNeedReview(result) {
    return result.spokenConfidence === "again" || (!isShadowingResult(result) && !result.isCorrect);
}

function showQuestionFeedback(result) {
    const shadowingMode = isShadowingResult(result);
    const diffVisual = shadowingMode
        ? { hasTokens: false, correctHtml: "", userHtml: "" }
        : buildTokenDiffData(result.targetText, result.userAnswer);
    const analysis = result.analysis || analyzeResult(result);

    elements.categoryBadge.textContent = result.question.category;
    elements.difficultyBadge.textContent = difficultyLabel(result.question.difficulty);
    elements.questionFeedbackTitle.textContent = shadowingMode
        ? "音読の記録" : OUTCOME_LABELS[result.outcome];
    elements.jaText.classList.toggle("hidden", settings.translation === "hide");
    elements.questionFeedbackSummary.textContent = shadowingMode
        ? [
            `${result.question.category} / ${difficultyLabel(result.question.difficulty)}`,
            getShadowingPracticeLog(result),
            formatElapsed(result.elapsedMs)
        ].join(" / ")
        : [
            `${result.question.category} / ${difficultyLabel(result.question.difficulty)}`,
            `解答前の再生 ${result.audioPlays}回`,
            `ヒント ${result.hintsUsed}回`,
            formatElapsed(result.elapsedMs)
        ].join(" / ");
    elements.answerReplayLabel.textContent = focusItem(result.question) ? "例文（全文）" : "全文";
    elements.answerReplayText.textContent = result.question.en;
    elements.feedbackAudioBtn.textContent = "全文を聞く";
    elements.answerReplayPanel.classList.remove("hidden");
    elements.feedbackCorrectLabel.textContent = shadowingMode ? "お手本スクリプト" : "正解";
    elements.feedbackUserLabel.textContent = shadowingMode ? "練習ログ" : "あなたの入力";
    elements.feedbackCorrectText.textContent = result.targetText;
    elements.feedbackCorrectText.parentElement.classList.toggle("hidden", result.type === "sentence");
    elements.feedbackColumns.hidden = shadowingMode;
    elements.feedbackColumns.classList.toggle("single-column", result.type === "sentence");
    elements.feedbackUserText.textContent = result.userAnswer || "未入力";
    elements.feedbackDiffText.textContent = getReviewSummary(result);
    elements.feedbackTags.innerHTML = renderInsightTags(analysis.tags);
    elements.feedbackCorrectDiff.innerHTML = diffVisual.correctHtml;
    elements.feedbackUserDiff.innerHTML = diffVisual.userHtml;
    elements.feedbackDiffVisual.classList.toggle("hidden", shadowingMode || !diffVisual.hasTokens || answersMatch(result.userAnswer, result.targetText));
    elements.feedbackTipText.textContent = focusItem(result.question)
        ? "「聞く」で答えの部分だけを、「全文を聞く」で例文全体を聞けます。"
        : result.question.explanation || "";
    elements.feedbackNextStep.textContent = analysis.nextStep;
    elements.afterListeningSummary.textContent = getAfterListeningSummary(result);
    renderFeedbackChunkPractice(result);
    updateShadowingRecordingPanel(result);
    setShadowingButtonState(result.spokenConfidence);
    elements.nextBtn.textContent = currentIndex === playQueue.length - 1 ? "結果を見る" : "次の問題へ";
    elements.questionFeedback.classList.remove("hidden");
    elements.rulesBox.classList.add("hidden");
    elements.inputArea.classList.add("hidden");
    elements.focusSummary.parentElement.classList.add("hidden");
    elements.enDisplay.textContent = "";
    elements.enHint.textContent = "";
    elements.liveFeedback.textContent = "";
}

function updateShadowingConfidence(confidence) {
    if (!currentQuestionState || !currentQuestionState.finalized || currentQuestionState.resultIndex == null) {
        return;
    }

    const result = results[currentQuestionState.resultIndex];
    if (!result) {
        return;
    }

    result.spokenConfidence = confidence;
    result.analysis = analyzeResult(result);
    result.reviewPriority = result.analysis.reviewPriority;
    result.needsReview = shouldResultNeedReview(result);
    showQuestionFeedback(result);
    saveLesson();
}

function setShadowingButtonState(confidence) {
    elements.shadowingGoodBtn.setAttribute("aria-pressed", String(confidence === "ready"));
    elements.shadowingAgainBtn.setAttribute("aria-pressed", String(confidence === "again"));
    elements.shadowingGoodBtn.classList.toggle("is-active", confidence === "ready");
    elements.shadowingAgainBtn.classList.toggle("is-active", confidence === "again");
    elements.shadowingAgainBtn.classList.toggle("is-warning", confidence === "again");
    const result = currentQuestionState && currentQuestionState.resultIndex != null
        ? results[currentQuestionState.resultIndex]
        : null;
    const recording = result && ["recording", "processing"].includes(result.recordingStatus);
    elements.nextBtn.disabled = Boolean(isShadowingResult(result) && (!confidence || recording));
    const requirement = document.getElementById("next-requirement");
    requirement.hidden = !elements.nextBtn.disabled;
    requirement.textContent = !elements.nextBtn.disabled ? "" : recording ? "録音が終わると進めます。" : "音読の自己評価を選んでください。";
}

function showResult() {
    stopModelAudio();

    const sessionSummary = buildSessionSummary();
    const shadowingMode = settings.mode === "shadowing";
    const { total, correct, totalReady, totalHints, totalMistakes, totalAudio, totalChunkPlays, accuracy, outcomes } = sessionSummary;
    elements.resTotalLabel.textContent = "問題数";
    elements.resCorrectLabel.textContent = shadowingMode ? "音読できた" : "ヒントなし正答";
    elements.resMissLabel.textContent = shadowingMode ? "キーフレーズ" : "不一致";
    elements.resAudioLabel.textContent = shadowingMode ? "全文再生" : "解答前の再生";
    elements.resAccuracyLabel.textContent = shadowingMode ? "フレーズ再生" : "ヒントなし正答率";
    elements.resShadowingLabel.textContent = "再音読を選択";
    document.getElementById("accuracy-pair").hidden = shadowingMode;
    document.getElementById("activity-stats").classList.toggle("spoken", shadowingMode);
    document.getElementById("res-final-accuracy").textContent = `${sessionSummary.finalAccuracy}%`;
    document.getElementById("res-independent-accuracy").textContent = `${accuracy}%`;
    document.getElementById("final-count").textContent = `${sessionSummary.finalCorrect} / ${total}問（ヒント含む）`;
    document.getElementById("independent-count").textContent = `${correct} / ${total}問`;
    elements.resTotal.textContent = String(total);
    elements.resCorrect.textContent = String(shadowingMode ? totalReady : correct);
    elements.resMiss.textContent = String(shadowingMode ? totalHints : totalMistakes);
    elements.resAudio.textContent = String(totalAudio);
    elements.resAccuracy.textContent = shadowingMode ? String(totalChunkPlays) : `${accuracy}%`;
    elements.resShadowing.textContent = String(sessionSummary.totalShadowingAgain);
    elements.scoreBreakdown.classList.toggle("hidden", shadowingMode);
    elements.scoreBreakdown.innerHTML = shadowingMode ? "" : Object.entries(OUTCOME_LABELS)
        .filter(([key]) => key !== "unplayed" || outcomes[key])
        .map(([key, label]) => `<span>${label} <strong>${outcomes[key]}問</strong></span>`).join("");
    elements.progressNote.textContent = shadowingMode
        ? `自己評価の記録です。英文の表示 ${sessionSummary.totalScripts}回、録音 ${sessionSummary.totalRecordings}回。`
        : `最終正答にはヒントを使った正答${outcomes.hint}問も含みます。解答の参照・音声再生前の一致は両方の正答数から除きます。日本語訳は${settings.translation === "show" ? "表示" : "非表示"}。`;

    renderWeaknessList();
    renderPatternList();
    renderReviewList();

    const reviewCount = results.filter(result => result.needsReview).length;
    elements.retryMissedBtn.classList.toggle("hidden", !reviewCount);
    elements.retryMissedBtn.textContent = `復習する（${reviewCount}問）`;
    elements.retryBtn.className = reviewCount ? "secondary-btn" : "primary-btn";
    document.getElementById("review-memo").hidden = !reviewCount;
    screens.result.querySelectorAll("details").forEach(panel => panel.open = false);

    if (!results[0].question.rootWord) updateMistakeBankFromResults(results);
    studyHistory = [sessionSummary, ...studyHistory].slice(0, MAX_HISTORY_ITEMS);
    persistMistakeBank();
    persistStudyHistory();
    renderStudyDashboard();

    if (!linkedWordUrl) lessonProgress.clear();
    showScreen("result");
}

function renderWeaknessList() {
    const categoryStats = calculateCategoryStats(results);
    const shadowingMode = settings.mode === "shadowing";

    const weaknessEntries = Object.entries(categoryStats)
        .sort(([, left], [, right]) => {
            if (right.reviewCount !== left.reviewCount) {
                return right.reviewCount - left.reviewCount;
            }
            return right.mistakes - left.mistakes;
        });

    if (weaknessEntries.length === 0) {
        elements.weaknessList.innerHTML = "<li>今回のセッションにはまだ記録がありません。</li>";
        return;
    }

    elements.weaknessList.innerHTML = weaknessEntries
        .map(([category, stats]) => (
            shadowingMode
                ? `<li><strong>${escapeHtml(category)}</strong>は ${stats.attempts} 問中 ${stats.reviewCount} 問が復習候補です。フレーズ反復 ${stats.chunkPlays} 回 / キーフレーズ ${stats.hintsUsed} 回 / スクリプト ${stats.scriptReveals} 回でした。</li>`
                : `<li><strong>${escapeHtml(category)}</strong>は ${stats.attempts} 問中 ${stats.reviewCount} 問が復習候補です。入力の不一致は ${stats.mistakes} 問でした。</li>`
        ))
        .join("");
}

function renderReviewList() {
    const reviewItems = results
        .filter((result) => result.needsReview)
        .sort((left, right) => right.reviewPriority - left.reviewPriority);

    if (reviewItems.length === 0) {
        elements.reviewList.innerHTML = `
            <div class="review-card is-clean">
                <h3>復習候補はありません</h3>
            </div>
        `;
        return;
    }

    elements.reviewList.innerHTML = reviewItems
        .map((result) => {
            const advice = result.question.explanation || "";
            const shadowingMode = isShadowingResult(result);
            const diffVisual = shadowingMode
                ? { hasTokens: false, correctHtml: "", userHtml: "" }
                : buildTokenDiffData(result.targetText, result.userAnswer);
            const analysis = result.analysis || analyzeResult(result);
            return `
                <div class="review-card">
                    <div class="review-header">
                        <h3>${escapeHtml(result.question.category)} / ${escapeHtml(difficultyLabel(result.question.difficulty))}</h3>
                        <span class="review-priority">${escapeHtml(analysis.priorityLabel)}</span>
                    </div>
                    <p><strong>全文</strong>　<span lang="en">${escapeHtml(result.question.en)}</span></p>
                    ${result.type !== "sentence" ? `<p><strong>正解</strong>　${escapeHtml(result.targetText)}</p>` : ""}
                    <p><strong>${shadowingMode ? "練習ログ" : "あなたの入力"}:</strong> ${escapeHtml(shadowingMode ? getShadowingPracticeLog(result) : result.userAnswer || "未入力")}</p>
                    ${answersMatch(result.targetText, result.userAnswer) ? "" : renderDiffVisualMarkup(diffVisual)}
                    <p>${escapeHtml(getReviewSummary(result))}</p>
                    <p class="guidance">${escapeHtml(advice)}</p>
                    <p class="guidance">${escapeHtml(analysis.nextStep)}</p>
                    <div class="word-actions">${result.question.learning.map(item =>
                        '<a class="resource-link secondary-btn" href="' + escapeHtml(wordLink(result.question, item))
                        + '"><span lang="en">' + escapeHtml(item.term) + '</span> を練習</a>').join("")}</div>
                    <p class="review-meta">${escapeHtml(getReviewMetaText(result))}</p>
                </div>
            `;
        })
        .join("");
}

function renderPatternList() {
    const patternStats = calculatePatternStats(results);

    const items = Object.entries(patternStats)
        .filter(([key]) => key !== "smooth")
        .sort((left, right) => right[1] - left[1]);

    if (items.length === 0) {
        elements.patternList.innerHTML = "<li>復習項目はありません。</li>";
        return;
    }

    elements.patternList.innerHTML = items
        .map(([pattern, count]) => (
            `<li><strong>${escapeHtml(getPatternLabel(pattern))}</strong>　${count}問</li>`
        ))
        .join("");
}

function buildSessionSummary() {
    const total = results.length;
    const correct = results.filter((result) => result.isCorrect).length;
    const totalReady = results.filter((result) => result.spokenConfidence === "ready").length;
    const outcomes = Object.fromEntries(Object.keys(OUTCOME_LABELS).map((key) => [key, 0]));
    for (const result of results) {
        if (result.outcome) outcomes[result.outcome]++;
    }

    const finalCorrect = correct + outcomes.hint;
    return {
        outcomes,
        finalCorrect,
        finalAccuracy: total ? Math.round(100 * finalCorrect / total) : 0,
        timestamp: new Date().toISOString(),
        sessionMode: settings.mode,
        total,
        correct,
        totalReady,
        accuracy: settings.mode === "shadowing"
            ? total === 0 ? 0 : Math.round((totalReady / total) * 100)
            : total === 0 ? 0 : Math.round((correct / total) * 100),
        totalMistakes: results.reduce((sum, result) => sum + result.mistakes, 0),
        totalAudio: results.reduce((sum, result) => sum + result.audioPlays, 0),
        totalChunkPlays: results.reduce((sum, result) => sum + Number(result.chunkPlays || 0), 0),
        totalHints: results.reduce((sum, result) => sum + result.hintsUsed, 0),
        totalScripts: results.reduce((sum, result) => sum + Number(result.scriptReveals || 0), 0),
        totalRecordings: results.reduce((sum, result) => sum + Number(result.recordingTakes || 0), 0),
        totalSelfPlaybacks: results.reduce((sum, result) => sum + Number(result.selfPlaybackCount || 0), 0),
        totalShadowingAgain: results.filter((result) => result.spokenConfidence === "again").length,
        mixed: Boolean(settings.review),
        settings: { ...settings, review: undefined },
        categoryStats: calculateCategoryStats(results),
        patternStats: calculatePatternStats(results)
    };
}

function updateMistakeBankFromResults(sessionResults) {
    const bankMap = new Map(mistakeBank.map((entry) => [entry.questionId, entry]));

    sessionResults.forEach((result) => {
        const existing = bankMap.get(result.question.id);

        if (!shouldResultNeedReview(result)) {
            bankMap.delete(result.question.id);
            return;
        }

        const previousScore = existing ? Number(existing.score || 0) : 0;
        const carriedScore = existing ? Math.ceil(previousScore * 0.45) : 0;
        const nextScore = Math.min(carriedScore + result.reviewPriority, 40);

        bankMap.set(result.question.id, {
            questionId: result.question.id,
            mode: result.mode,
            type: result.type,
            speed: result.speed,
            category: result.question.category,
            difficulty: result.question.difficulty,
            primaryError: result.analysis.primaryError,
            score: nextScore,
            reviewPriority: result.reviewPriority,
            lastSeenAt: Date.now(),
            lastStatus: result.status,
            mistakes: result.mistakes,
            hintsUsed: result.hintsUsed,
            audioPlays: result.audioPlays,
            chunkPlays: result.chunkPlays,
            scriptReveals: result.scriptReveals,
            spokenConfidence: result.spokenConfidence
        });
    });

    mistakeBank = [...bankMap.values()];
}

function calculateCategoryStats(items) {
    return items.reduce((accumulator, result) => {
        const key = result.question.category;
        if (!accumulator[key]) {
            accumulator[key] = {
                attempts: 0,
                mistakes: 0,
                chunkPlays: 0,
                hintsUsed: 0,
                scriptReveals: 0,
                reviewCount: 0
            };
        }

        accumulator[key].attempts += 1;
        accumulator[key].mistakes += result.mistakes;
        accumulator[key].chunkPlays += Number(result.chunkPlays || 0);
        accumulator[key].hintsUsed += result.hintsUsed;
        accumulator[key].scriptReveals += Number(result.scriptReveals || 0);
        if (result.needsReview) {
            accumulator[key].reviewCount += 1;
        }

        return accumulator;
    }, {});
}

function calculatePatternStats(items) {
    return items.reduce((accumulator, result) => {
        const analysis = result.analysis || analyzeResult(result);
        const key = analysis.primaryError;
        accumulator[key] = (accumulator[key] || 0) + 1;
        return accumulator;
    }, {});
}

function buildTokenDiffData(correctText, userText) {
    const correctTokens = tokenizeForDiff(correctText);
    const userTokens = tokenizeForDiff(userText);
    const operations = diffTokens(correctTokens, userTokens);

    return {
        hasTokens: operations.length > 0,
        correctHtml: renderDiffLine(operations, "correct"),
        userHtml: renderDiffLine(operations, "user")
    };
}

function tokenizeForDiff(text) {
    const normalized = normalizeForProgress(text);
    return normalized ? normalized.split(/\s+/).filter(Boolean) : [];
}

function hasSameTokenInventory(leftTokens, rightTokens) {
    if (leftTokens.length !== rightTokens.length) {
        return false;
    }

    const counts = new Map();
    leftTokens.forEach((token) => counts.set(token, (counts.get(token) || 0) + 1));
    rightTokens.forEach((token) => counts.set(token, (counts.get(token) || 0) - 1));

    return [...counts.values()].every((value) => value === 0);
}

function isTokenPrefix(prefixTokens, fullTokens) {
    if (prefixTokens.length >= fullTokens.length) {
        return false;
    }

    return prefixTokens.every((token, index) => token === fullTokens[index]);
}

function areTokensSimilar(leftToken, rightToken) {
    if (!leftToken || !rightToken) {
        return false;
    }

    if (leftToken === rightToken) {
        return true;
    }

    const distance = getEditDistance(leftToken, rightToken);
    return distance <= 2 || leftToken.startsWith(rightToken) || rightToken.startsWith(leftToken);
}

function getEditDistance(left, right) {
    const rows = left.length + 1;
    const cols = right.length + 1;
    const dp = Array.from({ length: rows }, (_, rowIndex) =>
        Array.from({ length: cols }, (_, colIndex) => (rowIndex === 0 ? colIndex : colIndex === 0 ? rowIndex : 0))
    );

    for (let row = 1; row < rows; row += 1) {
        for (let col = 1; col < cols; col += 1) {
            if (left[row - 1] === right[col - 1]) {
                dp[row][col] = dp[row - 1][col - 1];
            } else {
                dp[row][col] = Math.min(
                    dp[row - 1][col] + 1,
                    dp[row][col - 1] + 1,
                    dp[row - 1][col - 1] + 1
                );
            }
        }
    }

    return dp[rows - 1][cols - 1];
}

function diffTokens(correctTokens, userTokens) {
    const rows = correctTokens.length;
    const cols = userTokens.length;
    const dp = Array.from({ length: rows + 1 }, () => Array(cols + 1).fill(0));

    for (let i = 1; i <= rows; i += 1) {
        for (let j = 1; j <= cols; j += 1) {
            if (correctTokens[i - 1] === userTokens[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1] + 1;
            } else {
                dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
            }
        }
    }

    const operations = [];
    let i = rows;
    let j = cols;

    while (i > 0 || j > 0) {
        if (i > 0 && j > 0 && correctTokens[i - 1] === userTokens[j - 1]) {
            operations.unshift({ type: "match", value: correctTokens[i - 1] });
            i -= 1;
            j -= 1;
        } else if (i > 0 && (j === 0 || dp[i - 1][j] >= dp[i][j - 1])) {
            operations.unshift({ type: "missing", value: correctTokens[i - 1] });
            i -= 1;
        } else {
            operations.unshift({ type: "extra", value: userTokens[j - 1] });
            j -= 1;
        }
    }

    return operations;
}

function renderDiffLine(operations, role) {
    return operations
        .map((operation) => renderDiffToken(operation, role))
        .join("");
}

function renderDiffToken(operation, role) {
    if (operation.type === "match") {
        return `<span class="token-chip token-match">${escapeHtml(operation.value)}</span>`;
    }

    if (operation.type === "missing") {
        if (role === "correct") {
            return `<span class="token-chip token-missing">${escapeHtml(operation.value)}</span>`;
        }
        return '<span class="token-chip token-placeholder">...</span>';
    }

    if (role === "user") {
        return `<span class="token-chip token-extra">${escapeHtml(operation.value)}</span>`;
    }

    return '<span class="token-chip token-placeholder">...</span>';
}

function renderDiffVisualMarkup(diffVisual) {
    if (!diffVisual.hasTokens) {
        return "";
    }

    return `
        <div class="diff-visual review-diff">
            <div class="diff-row">
                <span class="diff-row-label">正解の並び</span>
                <div class="diff-tokens">${diffVisual.correctHtml}</div>
            </div>
            <div class="diff-row">
                <span class="diff-row-label">あなたの並び</span>
                <div class="diff-tokens">${diffVisual.userHtml}</div>
            </div>
        </div>
    `;
}

function renderInsightTags(tags) {
    if (!tags || tags.length === 0) {
        return "";
    }

    return tags
        .map((tag) => `<span class="insight-tag ${getInsightToneClass(tag.tone)}">${escapeHtml(tag.label)}</span>`)
        .join("");
}

function getInsightToneClass(tone) {
    const map = {
        critical: "is-critical",
        warning: "is-warning",
        positive: "is-positive"
    };
    return map[tone] || "";
}

function getShadowingPracticeLog(result) {
    const confidenceLabel = result.spokenConfidence === "ready"
        ? "音読できた"
        : result.spokenConfidence === "again"
            ? "もう一度練習"
            : "未選択";

    return `再生 ${result.audioPlays}回 / フレーズ反復 ${result.chunkPlays || 0}回 / キーフレーズ ${result.hintsUsed}回 / スクリプト ${result.scriptReveals || 0}回 / 録音 ${result.recordingTakes || 0}回 / 聞き返し ${result.selfPlaybackCount || 0}回 / 自己評価: ${confidenceLabel}`;
}

function getReviewMetaText(result) {
    if (isShadowingResult(result)) return formatElapsed(result.elapsedMs);
    return `${OUTCOME_LABELS[result.outcome]} / 解答前の再生 ${result.audioPlays}回 / ヒント ${result.hintsUsed}回 / ${formatElapsed(result.elapsedMs)}`;
}

function getPatternLabel(pattern) {
    const labels = {
        empty: "未入力", incomplete: "途中まで入力", "word-order": "語順の違い",
        "word-form": "語形・つづりの違い", missing: "不足した語", extra: "追加した語",
        mixed: "語の違い", "hint-dependent": "ヒント使用", reference: "解答参照",
        unplayed: "再生前に解答", "shadowing-again": "もう一度練習",
        "shadowing-keyphrase": "キーフレーズ表示", "shadowing-script": "英文表示",
        "shadowing-repeat": "繰り返し再生", "grammar-quiz": "文法クイズ誤答",
        recovered: "途中修正", smooth: "一致"
    };
    return labels[pattern] || "復習";
}

function getAfterListeningSummary(result) {
    if (result.spokenConfidence === "ready") return "自己評価　音読できた";
    if (result.spokenConfidence === "again") return "復習する問題に追加しました。";
    return isShadowingResult(result) ? "お手本に続けて、文を最後まで言えましたか。" : "音読した場合は、ここで記録できます。";
}

function getReviewSummary(result) {
    if (isShadowingResult(result)) return "";
    if (result.outcome === "reference") {
        return result.status === "revealed" ? "解答を表示しました。正答数には含めません。"
            : answersMatch(result.userAnswer, result.targetText) ? "解答を見た後の入力が一致しました。正答数には含めません。"
            : "解答を見た後の練習です。正答数には含めません。";
    }
    if (result.outcome === "hint") return "最終正答率に含まれます。次はヒントなしで挑戦できます。";
    if (result.outcome === "unplayed") return "音声の再生を確認できなかったため、正答数には含めません。";
    return "";
}

function getHintText(question, level) {
    if (settings.mode === "shadowing") {
        return currentQuestionState.shadowingChunks[level - 1]?.text || "";
    }
    if (level >= 3) return `解答　${getTargetText(question)}`;
    if (formatFor(question).type === "phrase") {
        const words = getTargetText(question).split(" ");
        return level === 1 ? "最初の文字は " + words[0][0] + " です。"
            : words.map(word => word[0] + "_".repeat(word.length - 1)).join(" ");
    }
    if (formatFor(question).type !== "sentence") {
        const word = getTargetText(question);
        const n = Math.min(word.length - 1, 3);
        return level === 1 ? `最初の文字は ${word[0]} です。`
            : word.length <= 2 ? "2文字の語です。" : word.slice(0, n) + "_".repeat(word.length - n);
    }
    return `書き出し　${question.en.split(/\s+/).slice(0, level === 1 ? 1 : 3).join(" ")} …`;
}

function buildShadowingChunks(question) {
    if (question.rootWord) return [];
    const words = question.en.split(/\s+/);
    const breaks = [{ after: 0, time: 0 }, ...(question.phraseBreaks || [])];
    return breaks.map((point, index) => ({
        text: words.slice(point.after, breaks[index + 1]?.after).join(" "),
        start: point.time,
        end: breaks[index + 1]?.time
    }));
}

function maskBlankWord(question) {
    const replacement = `[ ${"_".repeat(question.blankWord.length)} ]`;
    return replaceWholeWordOccurrence(question.en, question.blankWord, question.blankOccurrence, replacement);
}

function replaceWholeWordOccurrence(text, word, occurrence, replacement) {
    let currentMatch = 0;
    return text.replace(createWholeWordRegex(word), (match) => {
        currentMatch += 1;
        return currentMatch === occurrence ? replacement : match;
    });
}

function countWholeWordMatches(text, word) {
    if (!text || !word) {
        return 0;
    }
    const matches = text.match(createWholeWordRegex(word));
    return matches ? matches.length : 0;
}

function createWholeWordRegex(word) {
    return new RegExp(`\\b${escapeRegExp(word)}\\b`, "g");
}

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatElapsed(milliseconds) {
    return `${Math.max(1, Math.round(milliseconds / 1000))}秒`;
}

function showScreen(screenName) {
    Object.values(screens).forEach((screen) => screen.classList.remove("active"));
    screens[screenName].classList.add("active");
    window.scrollTo(0, 0);
    if (screenName !== "play") document.getElementById(`${screenName}-heading`).focus({ preventScroll: true });
}

function shuffleArray(items) {
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

const feedbackWords = document.getElementById("feedback-words");
function renderFeedbackWords(question) {
    if (question.rootWord) {
        const item = question.learning[0];
        feedbackWords.innerHTML = '<h3>注目語</h3><p><strong lang="en">' + escapeHtml(item.term)
            + '</strong>　' + escapeHtml(item.meaning) + '</p><div class="word-actions">'
            + '<button type="button" class="secondary-btn" data-listen="0">単語を聞く</button>'
            + '<a class="resource-link ghost-btn" href="' + wordLink(question) + '">語源を復習する</a></div>';
        return;
    }
    feedbackWords.innerHTML = "<h3>この例文の単語・フレーズ</h3>" + question.learning.map((item, index) => {
        const term = escapeHtml(item.term);
        const record = wordRecord(item.term);
        const params = new URLSearchParams(linkedWordUrl.split("?")[1]);
        if (!linkedWordUrl) params.set("resume", question.id);
        if (params.get("term") !== item.term) {
            for (const key of ["search", "filter", "kind", "category", "level"]) params.delete(key);
        }
        params.set("term", item.term);
        params.set("q", question.id);
        const url = escapeHtml("words.html?" + params);
        return '<div class="feedback-word"><p><strong lang="en">' + term + '</strong>　'
            + escapeHtml(item.meaning)
            + (record.suggested ? ' <span class="help">（今日の復習）</span>' : '')
            + '</p><div class="word-actions">'
            + '<button type="button" class="secondary-btn" data-listen="' + index + '" aria-label="聞く　'
            + escapeHtml(item.text) + '">聞く</button>'
            + '<button type="button" class="ghost-btn" data-save="' + index + '" aria-pressed="' + Boolean(record.saved)
            + '" aria-label="' + saveLabel(item.term) + '　' + term + '">' + saveLabel(item.term) + '</button>'
            + '<a class="resource-link ghost-btn" href="' + url + '" aria-label="練習　' + term + '">練習</a></div></div>';
    }).join("") + rootLinks(question);
}
feedbackWords.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const q = currentQuestionState.question;
    if (button.dataset.listen != null) {
        playAudio({ item: q.learning[button.dataset.listen] });
    } else {
        const { term } = q.learning[button.dataset.save];
        changeWord(term, "save", q.id);
        button.setAttribute("aria-pressed", String(Boolean(wordRecord(term).saved)));
        button.textContent = saveLabel(term);
        button.setAttribute("aria-label", saveLabel(term) + "　" + term);
    }
});
