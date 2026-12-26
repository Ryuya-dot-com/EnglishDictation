const quizScreens = {
    setup: document.getElementById("quiz-setup-screen"),
    play: document.getElementById("quiz-play-screen"),
    result: document.getElementById("quiz-result-screen")
};

const MISTAKE_BANK_KEY = "english-dictation-mistake-bank-v1";
const GRAMMAR_QUIZ_SOURCE = "grammar-quiz";

const quizElements = {
    sectionSelect: document.getElementById("quiz-section"),
    categorySelect: document.getElementById("quiz-category"),
    countSelect: document.getElementById("quiz-count"),
    customCountInput: document.getElementById("quiz-custom-count"),
    orderSelect: document.getElementById("quiz-order"),
    setupStatus: document.getElementById("quiz-setup-status"),
    startBtn: document.getElementById("quiz-start-btn"),
    backToSetupBtn: document.getElementById("quiz-back-to-setup-btn"),
    progressText: document.getElementById("quiz-progress-text"),
    sectionBadge: document.getElementById("quiz-section-badge"),
    categoryBadge: document.getElementById("quiz-category-badge"),
    scoreText: document.getElementById("quiz-score-text"),
    remainingText: document.getElementById("quiz-remaining-text"),
    instruction: document.getElementById("quiz-instruction"),
    questionText: document.getElementById("quiz-question-text"),
    options: document.getElementById("quiz-options"),
    liveFeedback: document.getElementById("quiz-live-feedback"),
    feedbackPanel: document.getElementById("quiz-feedback-panel"),
    feedbackTitle: document.getElementById("quiz-feedback-title"),
    correctText: document.getElementById("quiz-correct-text"),
    userText: document.getElementById("quiz-user-text"),
    pointText: document.getElementById("quiz-point-text"),
    nextBtn: document.getElementById("quiz-next-btn"),
    resultTotal: document.getElementById("quiz-result-total"),
    resultCorrect: document.getElementById("quiz-result-correct"),
    resultIncorrect: document.getElementById("quiz-result-incorrect"),
    resultAccuracy: document.getElementById("quiz-result-accuracy"),
    resultNote: document.getElementById("quiz-result-note"),
    reviewList: document.getElementById("quiz-review-list"),
    reviewBtn: document.getElementById("quiz-review-btn"),
    retryBtn: document.getElementById("quiz-retry-btn"),
    topBtn: document.getElementById("quiz-top-btn")
};

let allQuizItems = [];
let quizItemLookup = new Map();
let quizQueue = [];
let quizResults = [];
let currentQuizIndex = 0;
let currentAnsweredIndex = null;
let lastQuizSettings = null;

const quizProgress = createProgress("grammar", data => {
    return data.settings && Array.isArray(data.ids) && data.ids.every(id => quizItemLookup.has(id))
        && Number.isInteger(data.index) && data.index >= 0 && data.index < data.ids.length
        && Array.isArray(data.selected) && [data.index, data.index + 1].includes(data.selected.length)
        && data.selected.every(index => Number.isInteger(index) && index >= 0 && index < 4);
}, data => {
    const stage = data.selected.length > data.index ? "振り返り" : "解答中";
    return `文法チェック　${data.index + 1} / ${data.ids.length}問目（${stage}）`;
}, data => startQuizQueue(data.ids.map(id => quizItemLookup.get(id)), data.settings, data));

function saveQuiz() {
    quizProgress.save({
        settings: lastQuizSettings, ids: quizQueue.map(item => item.id),
        index: currentQuizIndex, selected: quizResults.map(result => result.selectedIndex)
    });
}

window.addEventListener("DOMContentLoaded", initGrammarQuiz);

async function initGrammarQuiz() {
    bindQuizEvents();

    try {
        const response = await fetch("docs/grammar-review-quiz.md?v=3");
        if (!response.ok) {
            throw new Error("quiz markdown not loaded");
        }

        const markdown = await response.text();
        allQuizItems = parseQuizMarkdown(markdown);
        document.getElementById("quiz-collection-count").textContent = `全${allQuizItems.length}問`;
        document.getElementById("quiz-collection-category").textContent = "4択問題";
        quizItemLookup = new Map(allQuizItems.map((item) => [item.id, item]));
        populateSectionOptions();
        populateCategoryOptions();
        updateQuizSetupStatus();
        quizElements.startBtn.disabled = allQuizItems.length === 0;
        if (!quizProgress.offer()) maybeStartStoredQuizReview();
    } catch (error) {
        console.error(error);
        document.getElementById("quiz-collection-count").textContent = "読み込みエラー";
        quizElements.startBtn.disabled = true;
        quizElements.setupStatus.textContent = "問題を読み込めませんでした。通信を確認し、ページを再読み込みしてください。";
    }
}

function bindQuizEvents() {
    quizElements.sectionSelect.addEventListener("change", () => {
        populateCategoryOptions();
        updateQuizSetupStatus();
    });
    quizElements.categorySelect.addEventListener("change", updateQuizSetupStatus);
    quizElements.countSelect.addEventListener("change", updateQuizSetupStatus);
    quizElements.customCountInput.addEventListener("input", updateQuizSetupStatus);
    quizElements.orderSelect.addEventListener("change", updateQuizSetupStatus);
    quizElements.startBtn.addEventListener("click", () => startQuizSession());
    quizElements.backToSetupBtn.addEventListener("click", () => {
        quizProgress.offer();
        showQuizScreen("setup");
    });
    quizElements.nextBtn.addEventListener("click", goToNextQuizQuestion);
    quizElements.reviewBtn.addEventListener("click", () => {
        startQuizReviewSession(quizResults.filter(item => !item.isCorrect).map(item => item.id));
    });
    quizElements.retryBtn.addEventListener("click", () => {
        if (!lastQuizSettings) {
            showQuizScreen("setup");
            return;
        }
        startQuizSession(lastQuizSettings);
    });
    quizElements.topBtn.addEventListener("click", () => showQuizScreen("setup"));
}

function parseQuizMarkdown(markdown) {
    const lines = markdown.split(/\r?\n/);
    const items = [];
    let currentSection = "";
    let currentItem = null;

    for (const rawLine of lines) {
        const line = rawLine.trim();

        if (line.startsWith("## ")) {
            const title = line.replace(/^##\s+/, "").trim();
            if (/^\d+\.\s+/.test(title)) {
                currentSection = title;
            }
            continue;
        }

        if (line.startsWith("### ")) {
            if (isCompleteQuizItem(currentItem)) {
                items.push(currentItem);
            }
            currentItem = {
                section: currentSection || "未分類",
                category: line.replace(/^###\s+/, "").trim(),
                question: "",
                options: [],
                correctIndex: -1,
                explanation: ""
            };
            continue;
        }

        if (!currentItem) {
            continue;
        }

        const questionMatch = line.match(/^\*\*Q\.\*\*\s*(.+)$/);
        if (questionMatch) {
            currentItem.question = stripInlineMarkdown(questionMatch[1]);
            continue;
        }

        const optionMatch = line.match(/^(\d+)\.\s+(.+)$/);
        if (optionMatch) {
            currentItem.options.push(stripInlineMarkdown(optionMatch[2]));
            continue;
        }

        const correctMatch = line.match(/^\*\*正解\*\*:\s*`?(\d+)`?/);
        if (correctMatch) {
            currentItem.correctIndex = Number(correctMatch[1]) - 1;
            continue;
        }

        const pointMatch = line.match(/^\*\*ポイント\*\*:\s*(.+)$/);
        if (pointMatch) {
            currentItem.explanation = stripInlineMarkdown(pointMatch[1]);
        }
    }

    if (isCompleteQuizItem(currentItem)) {
        items.push(currentItem);
    }

    return items.map((item, index) => ({
        ...item,
        id: makeQuizItemId(item, index)
    }));
}

function isCompleteQuizItem(item) {
    return Boolean(
        item &&
        item.category &&
        item.question &&
        item.options.length === 4 &&
        item.correctIndex >= 0 &&
        item.explanation
    );
}

function stripInlineMarkdown(text) {
    return String(text)
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .trim();
}

function makeQuizItemId(item) {
    const sourceText = [item.section, item.category, item.question].join("|");
    let hash = 0;
    for (let i = 0; i < sourceText.length; i += 1) {
        hash = ((hash << 5) - hash + sourceText.charCodeAt(i)) | 0;
    }
    return `${GRAMMAR_QUIZ_SOURCE}:${Math.abs(hash).toString(36)}`;
}

function populateSectionOptions() {
    const sections = [...new Set(allQuizItems.map((item) => item.section))];
    quizElements.sectionSelect.innerHTML = '<option value="all">すべて</option>';
    sections.forEach((section) => {
        const option = document.createElement("option");
        option.value = section;
        option.textContent = section;
        quizElements.sectionSelect.appendChild(option);
    });
}

function populateCategoryOptions() {
    const items = getFilteredQuizItems({
        section: quizElements.sectionSelect.value,
        category: "all"
    });
    const categories = [...new Set(items.map((item) => item.category))];
    const previous = quizElements.categorySelect.value;

    quizElements.categorySelect.innerHTML = '<option value="all">すべて</option>';
    categories.forEach((category) => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        quizElements.categorySelect.appendChild(option);
    });

    if (categories.includes(previous)) {
        quizElements.categorySelect.value = previous;
    }
}

function readQuizSettings() {
    return {
        section: quizElements.sectionSelect.value,
        category: quizElements.categorySelect.value,
        count: quizElements.countSelect.value,
        customCount: quizElements.customCountInput.value,
        order: quizElements.orderSelect.value
    };
}

function getFilteredQuizItems(filters) {
    return allQuizItems.filter((item) => {
        const sectionMatch = !filters.section || filters.section === "all" || item.section === filters.section;
        const categoryMatch = !filters.category || filters.category === "all" || item.category === filters.category;
        return sectionMatch && categoryMatch;
    });
}

function syncQuizCustomCountControl() {
    const isCustom = quizElements.countSelect.value === "custom";
    quizElements.customCountInput.classList.toggle("hidden", !isCustom);
    quizElements.customCountInput.disabled = !isCustom;

    if (!isCustom && Number.isFinite(Number(quizElements.countSelect.value))) {
        quizElements.customCountInput.value = quizElements.countSelect.value;
    }
}

function readQuizQuestionCount(settings) {
    if (settings.count === "all") {
        return "all";
    }

    if (settings.count === "custom") {
        const parsed = Number(settings.customCount);
        return Number.isInteger(parsed) && parsed >= 1 ? parsed : null;
    }

    const parsed = Number(settings.count);
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : null;
}

function getQuizEffectiveQuestionCount(settings, poolLength) {
    const requestedCount = readQuizQuestionCount(settings);
    if (requestedCount === "all") {
        return poolLength;
    }

    if (!Number.isInteger(requestedCount) || requestedCount < 1 || poolLength < 1) {
        return 0;
    }

    return Math.min(requestedCount, poolLength);
}

function updateQuizSetupStatus() {
    syncQuizCustomCountControl();

    const settings = readQuizSettings();
    document.getElementById("quiz-section-value").textContent = settings.section === "all" ? "" : settings.section;
    document.getElementById("quiz-category-value").textContent = settings.category === "all" ? "" : settings.category;
    const pool = getFilteredQuizItems(settings);
    const requestedCount = readQuizQuestionCount(settings);
    const count = getQuizEffectiveQuestionCount(settings, pool.length);

    quizElements.customCountInput.max = String(Math.max(pool.length, 1));

    if (requestedCount === null) {
        quizElements.setupStatus.textContent = "問題数は1問以上の整数で入力してください。";
        quizElements.startBtn.disabled = true;
        return;
    }

    if (pool.length === 0) {
        quizElements.setupStatus.textContent = "条件に合う問題がありません。セクションやカテゴリを見直してください。";
        quizElements.startBtn.disabled = true;
        return;
    }

    quizElements.startBtn.disabled = false;
    const countNotice = requestedCount === "all"
        ? `${pool.length}問すべて`
        : requestedCount > pool.length
            ? `選んだ ${requestedCount}問は上限を超えるため、${count}問`
            : `${count}問`;
    quizElements.setupStatus.textContent = `${pool.length}問から${countNotice}を出題します。`;
}

function startQuizSession(forcedSettings) {
    if (forcedSettings && Array.isArray(forcedSettings.reviewIds)) {
        startQuizReviewSession(forcedSettings.reviewIds);
        return;
    }

    const settings = forcedSettings || readQuizSettings();
    const pool = getFilteredQuizItems(settings);

    if (pool.length === 0) {
        updateQuizSetupStatus();
        return;
    }

    const orderedPool = settings.order === "random" ? shuffleArray(pool) : [...pool];
    const count = getQuizEffectiveQuestionCount(settings, orderedPool.length);

    if (count === 0) {
        updateQuizSetupStatus();
        return;
    }

    startQuizQueue(orderedPool.slice(0, count), { ...settings });
}

function startQuizReviewSession(reviewIds) {
    const queue = reviewIds
        .map((id) => quizItemLookup.get(id))
        .filter(Boolean);

    if (queue.length === 0) {
        quizElements.setupStatus.textContent = "復習バンクに残っている文法クイズの問題が見つかりません。";
        showQuizScreen("setup");
        return;
    }

    startQuizQueue(queue, { reviewIds: queue.map((item) => item.id) });
}

function startQuizQueue(queue, sessionSettings, saved = null) {
    if (!saved && !quizProgress.allowNew()) return;
    lastQuizSettings = { ...sessionSettings };
    quizQueue = queue;
    currentQuizIndex = saved?.index ?? 0;
    quizResults = saved ? saved.selected.slice(0, currentQuizIndex).map((selectedIndex, i) => ({
        ...queue[i], selectedIndex, isCorrect: selectedIndex === queue[i].correctIndex
    })) : [];
    currentAnsweredIndex = null;

    renderQuizQuestion();
    showQuizScreen("play");
    if (saved && saved.selected.length > currentQuizIndex) submitQuizAnswer(saved.selected[currentQuizIndex]);
    else saveQuiz();
}

function renderQuizQuestion() {
    const item = quizQueue[currentQuizIndex];
    if (!item) {
        renderQuizResults();
        return;
    }

    currentAnsweredIndex = null;
    quizElements.progressText.textContent = `問題 ${currentQuizIndex + 1} / ${quizQueue.length}`;
    const progress = document.getElementById("quiz-progress");
    progress.max = quizQueue.length;
    progress.value = currentQuizIndex + 1;
    quizElements.sectionBadge.textContent = item.section;
    quizElements.categoryBadge.textContent = item.category;
    quizElements.scoreText.textContent = `正解: ${quizResults.filter((result) => result.isCorrect).length}問`;
    quizElements.remainingText.textContent = `残り: ${quizQueue.length - currentQuizIndex}問`;
    quizElements.instruction.textContent = item.question.includes("入らない") ? "入らないものを一つ選んでください。" : "最も適切なものを一つ選んでください。";
    quizElements.questionText.textContent = item.question;
    quizElements.questionText.lang = /[ぁ-んァ-ヶ一-龯]/.test(item.question) ? "ja" : "en";
    quizElements.liveFeedback.textContent = "";
    quizElements.feedbackPanel.classList.add("hidden");
    quizElements.options.innerHTML = "";

    item.options.forEach((option, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "secondary-btn quiz-option-btn";
        button.lang = /[ぁ-んァ-ヶ一-龯]/.test(option) ? "ja" : "en";
        button.innerHTML = `<strong>${index + 1}</strong><span>${escapeHtml(option)}</span>`;
        button.addEventListener("click", () => submitQuizAnswer(index));
        quizElements.options.appendChild(button);
    });
    if (currentQuizIndex > 0) {
        window.scrollTo(0, 0);
        quizElements.questionText.focus();
    }
}

function submitQuizAnswer(selectedIndex) {
    if (currentAnsweredIndex !== null) {
        return;
    }

    const item = quizQueue[currentQuizIndex];
    const optionButtons = [...quizElements.options.querySelectorAll(".quiz-option-btn")];
    const isCorrect = selectedIndex === item.correctIndex;
    currentAnsweredIndex = selectedIndex;

    optionButtons.forEach((button, index) => {
        button.disabled = true;
        if (index === item.correctIndex) {
            button.classList.add("is-correct");
        }
        if (index === selectedIndex && !isCorrect) {
            button.classList.add("is-wrong");
        }
    });

    quizResults.push({
        ...item,
        selectedIndex,
        isCorrect
    });

    quizElements.liveFeedback.textContent = isCorrect ? "正解です。" : "不正解です。ポイントを確認してください。";
    quizElements.feedbackTitle.textContent = isCorrect ? "正解です" : "ここを確認";
    quizElements.correctText.textContent = `${item.correctIndex + 1}. ${item.options[item.correctIndex]}`;
    quizElements.userText.textContent = `${selectedIndex + 1}. ${item.options[selectedIndex]}`;
    quizElements.pointText.textContent = item.explanation;
    quizElements.nextBtn.textContent = currentQuizIndex === quizQueue.length - 1 ? "結果を見る" : "次の問題へ";
    quizElements.feedbackPanel.classList.remove("hidden");
    quizElements.feedbackTitle.focus({ preventScroll: true });
    quizElements.feedbackPanel.scrollIntoView({ block: "nearest" });
    saveQuiz();
}

function goToNextQuizQuestion() {
    if (currentAnsweredIndex === null) {
        return;
    }

    currentQuizIndex += 1;
    if (currentQuizIndex >= quizQueue.length) {
        renderQuizResults();
        return;
    }

    renderQuizQuestion();
    saveQuiz();
}

function renderQuizResults() {
    quizProgress.clear();
    const correctCount = quizResults.filter((result) => result.isCorrect).length;
    const incorrectCount = quizResults.length - correctCount;
    const accuracy = quizResults.length === 0 ? 0 : Math.round((correctCount / quizResults.length) * 100);
    const missedItems = quizResults.filter((result) => !result.isCorrect);

    updateQuizMistakeBankFromResults(quizResults);

    quizElements.resultTotal.textContent = String(quizResults.length);
    quizElements.resultCorrect.textContent = String(correctCount);
    quizElements.resultIncorrect.textContent = String(incorrectCount);
    quizElements.resultAccuracy.textContent = `${accuracy}%`;
    quizElements.resultNote.textContent = missedItems.length === 0
        ? "全問正解です。次は別カテゴリや全範囲で確認してください。"
        : `間違えた ${missedItems.length} 問を見直して、カテゴリの見分け方を固めましょう。`;

    quizElements.reviewList.innerHTML = "";
    quizElements.reviewBtn.hidden = !incorrectCount;
    quizElements.reviewBtn.textContent = `復習する（${incorrectCount}問）`;
    quizElements.topBtn.className = incorrectCount ? "secondary-btn" : "primary-btn";
    const memo = document.getElementById("quiz-memo");
    memo.open = false;
    memo.hidden = !incorrectCount;
    missedItems.forEach((item) => {
        const card = document.createElement("div");
        card.className = "review-card";
        card.innerHTML = `
            <div class="review-header">
                <h3>${escapeHtml(item.category)}</h3>
                <span class="review-priority">${escapeHtml(item.section)}</span>
            </div>
            <p class="review-diff">${escapeHtml(item.question)}</p>
            <p><strong>正解:</strong> ${escapeHtml(`${item.correctIndex + 1}. ${item.options[item.correctIndex]}`)}</p>
            <p><strong>あなたの選択:</strong> ${escapeHtml(`${item.selectedIndex + 1}. ${item.options[item.selectedIndex]}`)}</p>
            <p>${escapeHtml(item.explanation)}</p>
        `;
        quizElements.reviewList.appendChild(card);
    });

    showQuizScreen("result");
}

function maybeStartStoredQuizReview() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("review") !== "missed") {
        return;
    }

    const reviewIds = getStoredGrammarQuizMistakes()
        .sort((left, right) => {
            if (Number(right.score || 0) !== Number(left.score || 0)) {
                return Number(right.score || 0) - Number(left.score || 0);
            }
            return Number(right.lastSeenAt || 0) - Number(left.lastSeenAt || 0);
        })
        .map((entry) => entry.questionId);

    if (reviewIds.length === 0) {
        quizElements.setupStatus.textContent = "復習バンクに文法クイズの誤答はありません。新しいチェックから始められます。";
        return;
    }

    startQuizReviewSession(reviewIds);
}

function updateQuizMistakeBankFromResults(sessionResults) {
    const bankMap = new Map(loadMistakeBank().map((entry) => [entry.questionId, entry]));

    sessionResults.forEach((result) => {
        const questionId = result.id || makeQuizItemId(result, 0);

        if (result.isCorrect) {
            const existing = bankMap.get(questionId);
            if (isGrammarQuizBankEntry(existing)) {
                bankMap.delete(questionId);
            }
            return;
        }

        const existing = bankMap.get(questionId);
        const previousScore = existing ? Number(existing.score || 0) : 0;
        const nextScore = Math.min(Math.ceil(previousScore * 0.45) + 8, 40);

        bankMap.set(questionId, {
            source: GRAMMAR_QUIZ_SOURCE,
            questionId,
            mode: GRAMMAR_QUIZ_SOURCE,
            category: result.category,
            section: result.section,
            primaryError: "grammar-quiz",
            score: nextScore,
            reviewPriority: 8,
            lastSeenAt: Date.now(),
            lastStatus: "wrong",
            question: result.question,
            options: [...result.options],
            correctIndex: result.correctIndex,
            selectedIndex: result.selectedIndex,
            correctText: `${result.correctIndex + 1}. ${result.options[result.correctIndex]}`,
            selectedText: `${result.selectedIndex + 1}. ${result.options[result.selectedIndex]}`,
            explanation: result.explanation
        });
    });

    const nextBank = [...bankMap.values()]
        .sort((left, right) => Number(right.lastSeenAt || 0) - Number(left.lastSeenAt || 0))
        .slice(0, 100);
    persistMistakeBank(nextBank);
}

function getStoredGrammarQuizMistakes() {
    return loadMistakeBank().filter(isGrammarQuizBankEntry);
}

function isGrammarQuizBankEntry(entry) {
    return Boolean(entry && (entry.source === GRAMMAR_QUIZ_SOURCE || entry.mode === GRAMMAR_QUIZ_SOURCE));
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

function persistMistakeBank(nextBank) {
    try {
        window.localStorage.setItem(MISTAKE_BANK_KEY, JSON.stringify(nextBank));
    } catch (error) {
        console.warn("Failed to persist mistake bank.", error);
    }
}

function showQuizScreen(screenName) {
    Object.values(quizScreens).forEach((screen) => screen.classList.remove("active"));
    quizScreens[screenName].classList.add("active");
    window.scrollTo(0, 0);
    if (screenName === "play") quizElements.questionText.focus();
    else document.getElementById(`quiz-${screenName}-heading`).focus({ preventScroll: true });
}

function shuffleArray(items) {
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
