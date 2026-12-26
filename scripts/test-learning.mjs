import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const read = name => fs.readFileSync(new URL("../" + name, import.meta.url), "utf8");
const data = JSON.parse(read("questions.json"));

// Run the same event handlers as the page, including the click event argument.
function page(html, script, storage = new Map()) {
    const element = () => ({
        classList: { add() {}, remove() {}, toggle() {} },
        addEventListener(type, fn) { this[type] = fn; },
        showModal() { this.open = true; }, close() { this.open = false; },
        appendChild() {}, focus() { this.focused = true; }, scrollIntoView() {}, querySelectorAll() { return []; },
        setAttribute(key, value) { this[key] = value; }
    });
    const nodes = Object.fromEntries([...read(html).matchAll(/ id="([^"]+)"/g)]
        .map(([, id]) => [id, { ...element(), parentElement: element() }]));
    const app = vm.createContext({
        setTimeout, clearTimeout,
        HTMLSelectElement: class {},
        document: { ...element(), getElementById: id => nodes[id], createElement: element, body: element() },
        window: { ...element(), scrollTo() {}, matchMedia: () => ({ matches: false }),
            localStorage: {
                setItem: (key, value) => storage.set(key, value),
                getItem: key => storage.get(key),
                removeItem: key => storage.delete(key)
            } },
        Audio: class { play() { return Promise.resolve(); } pause() {} addEventListener() {} },
        Blob, TextEncoder, URLSearchParams, data
    });
    vm.runInContext(read("progress.js"), app);
    vm.runInContext(read(script), app);
    return { run: code => vm.runInContext(code, app), nodes };
}

function listening(storage) {
    const app = page("index.html", "script.js", storage);
    app.run("allQuestions = prepareQuestions(data).questions; questionLookup = new Map(allQuestions.map(q => [q.id, q]))");
    return app;
}
const { run, nodes } = listening();
nodes["setting-mode"].elements = { mode: { value: "shadowing" } };
nodes["setting-count"].value = "10";
nodes["setting-mode"].change();
assert.equal(nodes["setting-type"].disabled, true);
nodes["setting-mode"].elements.mode.value = "practice";
nodes["setting-mode"].change();
assert.equal(nodes["setting-type"].disabled, false);
for (const [i, q] of data.entries()) {
    const fullWidth = q.en.replace(/[a-z0-9]/gi, c => String.fromCharCode(c.charCodeAt(0) + 0xfee0));
    assert.ok(run(`answersMatch(${JSON.stringify(fullWidth + "。")}, data[${i}].en)`));
    const parts = run(`buildShadowingChunks(data[${i}])`);
    assert.equal(parts.map(x => x.text).join(" "), q.en);
    assert.ok(run(`LISTENING_CUES[data[${i}].category]`));
    assert.ok(run(`maskBlankWord(allQuestions[${i}])`).includes("[ "));
    if (q.category === "It that構文") assert.match(q.explanation, /形式主語/);
    if (q.category === "強調構文") assert.match(q.explanation, /強調/);
}
// A 100 ms middle clip of a 24 kHz mono recording contains exactly 2,400 samples.
const clip = run(`phraseWav({
    sampleRate: 24000, length: 7200,
    getChannelData: () => Float32Array.from({length: 7200}, (_, i) => i >= 2400 && i < 4800 ? 0.5 : -1)
}, { start: 0.1, end: 0.2 })`);
const pcm = new DataView(await clip.arrayBuffer());
assert.equal(pcm.getUint32(40, true), 4800);
assert.equal(pcm.getUint32(24, true), 24000);
assert.equal(pcm.byteLength, 4844);
for (let i = 44; i < pcm.byteLength; i += 2) assert.ok(pcm.getInt16(i, true) >= 0);
assert.equal(pcm.getInt16(2044, true), 16384);

assert.equal(run("answersMatch('Ｔｈｅｒｅ。', 'there')"), true);
assert.equal(run("answersMatch('Ｉｆ', 'if')"), true);
assert.equal(run("answersMatch('ｋｎｅｗ', 'knew')"), true);
assert.equal(run("answersMatch('　「ｙｅｔ？」　', 'yet.')"), true);
assert.equal(run("answersMatch('いｆ', 'if')"), false);
assert.equal(run("answersMatch('I don’t.', 'i dont')"), true);
assert.equal(run("classifyAttempt({audioPlays:0,hintsUsed:0}, 'correct', 'a', 'a')"), "unplayed");
assert.equal(run("classifyAttempt({audioPlays:1,hintsUsed:0}, 'revealed', '', 'a')"), "reference");
assert.equal(run("classifyAttempt({audioPlays:0,hintsUsed:1}, 'correct', 'a', 'a')"), "unplayed");
run("settings.mode = 'practice'; settings.type = 'sentence'; startSession(allQuestions.slice(0, 5))");
for (const [i, outcome] of ["first", "replay", "hint", "reference", "incorrect"].entries()) {
    await new Promise(resolve => setImmediate(resolve));
    if (i === 1) { await run("playAudio()"); await run("playAudio()"); }
    for (let h = 0; h < (i === 2 ? 1 : i === 3 ? 3 : 0); h++) nodes["hint-btn"].click();
    if (outcome === "reference") {
        assert.equal(nodes["reveal-dialog"].open, true);
        assert.equal(run("currentQuestionState.hintsUsed"), 2);
        nodes["reveal-confirm"].click();
    }
    const field = nodes["type-input"];
    field.value = "typo";
    field.input({ target: field });
    if (i === 4) nodes["submit-btn"].click();
    else {
        field.value = data[i].en;
        field.input({ target: field });
    }
    assert.equal(run("results.at(-1).outcome"), outcome);
    assert.equal(nodes.progress.value, i + 1);
    assert.equal(nodes["question-feedback-title"].focused, true);
    await run("playAudio()");
    assert.equal(run("results.at(-1).audioPlays"), i === 1 ? 3 : 1);
    nodes["next-btn"].click();
}
assert.equal(run("studyHistory[0].accuracy"), 40);
assert.equal(run("studyHistory[0].finalAccuracy"), 60);
assert.equal(nodes["res-final-accuracy"].textContent, "60%");
assert.equal(nodes["res-independent-accuracy"].textContent, "40%");
assert.equal(run("lessonProgress.offer()"), false);
assert.equal(run("studyHistory[0].totalMistakes"), 1);
assert.equal(run("mistakeBank.length"), 3);
assert.equal(run("comparableSession({sessionMode:'practice'}, studyHistory[0])"), false);
run("settings.mode = 'shadowing'; startSession(allQuestions.slice(0, 1))");
await run("playAudio()");
nodes["answer-btn"].click();
await run("playAudio()");
nodes["shadowing-finish-btn"].click();
assert.equal(run("results[0].needsReview"), false);
assert.equal(nodes["feedback-diff-text"].textContent, "");
assert.equal(nodes["next-btn"].disabled, true);
nodes["shadowing-again-btn"].click();
assert.equal(nodes["next-btn"].disabled, false);
assert.equal(nodes["shadowing-again-btn"]["aria-pressed"], "true");
assert.equal(run("results[0].needsReview"), true);

// Replay a checkpoint in a new document, including a partially typed answer and graded feedback.
const storage = new Map();
const trial = listening(storage);
trial.nodes["trial-btn"].click();
await new Promise(resolve => setImmediate(resolve));
assert.equal(trial.run("playQueue.length"), 3);
assert.equal(trial.run("settings.type"), "blank");
assert.equal(trial.run("settings.speed"), 0.75);
const queue = trial.run("playQueue.map(q => q.id).join()");
const field = trial.nodes["type-input"];
assert.equal(trial.nodes["submit-btn"].disabled, true);
field.value = "　。！？";
field.input({ target: field });
assert.equal(trial.nodes["submit-btn"].disabled, true);
field.keydown({ key: "Enter", preventDefault() {} });
trial.nodes["submit-btn"].click();
trial.nodes["answer-btn"].click();
assert.equal(trial.nodes["reveal-dialog"].open, true);
trial.nodes["reveal-cancel"].click();
assert.equal(trial.run("results.length"), 0);
trial.nodes["hint-btn"].click();
trial.nodes["type-input"].value = "draft";
trial.run("window.pagehide()");
const resume = () => {
    const app = listening(storage);
    assert.equal(app.run("lessonProgress.offer()"), true);
    app.nodes["resume-btn"].click();
    assert.equal(app.run("playQueue.map(q => q.id).join()"), queue);
    return app;
};
const draft = resume();
assert.equal(draft.nodes["type-input"].value, "draft");
assert.equal(draft.nodes["en-hint"].textContent, trial.nodes["en-hint"].textContent);
assert.equal(draft.run("currentQuestionState.audioPlays"), 1);
draft.nodes["type-input"].value = draft.run("playQueue[0].blankWord");
draft.nodes["type-input"].input({isComposing: true});
assert.equal(draft.run("results.length"), 0);
draft.nodes["type-input"].compositionend({});
const graded = resume();
assert.equal(graded.run("results[0].outcome"), "hint");
graded.nodes["next-btn"].click();
assert.equal(resume().run("currentIndex"), 1);
const invalid = listening(storage);
assert.equal(invalid.run("questionLookup.clear(); lessonProgress.offer()"), false);
assert.equal(invalid.nodes["save-notice"].hidden, false);
const denied = listening();
denied.run("window.localStorage = null");
assert.equal(denied.run("lessonProgress.offer()"), false);
assert.equal(denied.nodes["save-notice"].hidden, false);

const practice = listening();
practice.nodes["trial-btn"].click();
for (let i = 0; i < 3; i++) {
    await new Promise(resolve => setImmediate(resolve));
    practice.nodes["answer-btn"].click();
    practice.nodes["reveal-confirm"].click();
    practice.nodes["next-btn"].click();
}
assert.equal(practice.run("mistakeBank.every(e => e.type === 'blank' && e.speed === 0.75)"), true);
practice.nodes["retry-missed-btn"].click();
assert.equal(practice.nodes["review-dialog"].open, true);
assert.match(practice.nodes["review-options"].textContent, /穴埋め（0.75倍速）　3問/);
practice.nodes["review-full"].onclick();
assert.equal(practice.run("settings.type"), "sentence");
assert.equal(practice.run("settings.speed"), 0.75);
practice.run("offerReview(getQuickReviewEntries('today-3').map(e => ({ ...e, question: questionLookup.get(e.questionId) })), settings)");
practice.nodes["review-start"].onclick();
assert.equal(practice.run("settings.type"), "blank");
assert.equal(practice.run("settings.speed"), 0.75);
practice.run(`beginReview([
    { question: allQuestions[0], type: "sentence", speed: 1 },
    { question: allQuestions[1], type: "blank", speed: 0.75 }
], settings)`);
assert.equal(practice.run("getTargetText(playQueue[0])"), data[0].en);
assert.equal(practice.run("getTargetText(playQueue[1])"), data[1].blankWord);
assert.equal(practice.run("formatFor(playQueue[1]).speed"), 0.75);
assert.equal(practice.run("reviewFormat({question: allQuestions[0]}).type"), "blank");

const quiz = page("grammar-quiz.html", "grammar-quiz.js");
quiz.run(`allQuizItems = parseQuizMarkdown(${JSON.stringify(read("docs/grammar-review-quiz.md"))}); quizItemLookup = new Map(allQuizItems.map(q => [q.id, q])); bindQuizEvents()`);
const categories = [...new Set(data.map(q => q.category))];
assert.equal(quiz.run("allQuizItems.length"), categories.length);
const start = () => quiz.nodes["quiz-start-btn"].click({ type: "click" });
quiz.nodes["quiz-count"].value = "10";
quiz.nodes["quiz-order"].value = "random";
start();
assert.equal(quiz.run("quizQueue.length"), 10);
quiz.run("submitQuizAnswer(quizQueue[0].correctIndex); goToNextQuizQuestion(); submitQuizAnswer(quizQueue[1].correctIndex)");
quiz.nodes["quiz-back-to-setup-btn"].click();
quiz.nodes["resume-btn"].click();
assert.equal(quiz.run("currentQuizIndex"), 1);
assert.equal(quiz.run("quizResults.filter(item => item.isCorrect).length"), 2);
for (const category of categories) {
    quiz.nodes["quiz-category"].value = category;
    start();
    assert.equal(quiz.run("quizQueue.length"), 1, category);
    assert.ok(quiz.nodes["quiz-question-text"].textContent);
    assert.equal(quiz.run("quizQueue[0].options.length"), 4);
    quiz.run("submitQuizAnswer(quizQueue[0].correctIndex); goToNextQuizQuestion()");
    assert.equal(quiz.nodes["quiz-result-accuracy"].textContent, "100%");
    assert.equal(quiz.nodes["quiz-result-heading"].focused, true);
}
assert.equal(quiz.run("quizProgress.offer()"), false);
start();
quiz.run("submitQuizAnswer((quizQueue[0].correctIndex + 1) % 4); goToNextQuizQuestion()");
assert.equal(quiz.nodes["quiz-review-btn"].hidden, false);
const missed = quiz.run("quizQueue[0].id");
quiz.nodes["quiz-review-btn"].click();
assert.equal(quiz.run("quizQueue.length"), 1);
assert.equal(quiz.run("quizQueue[0].id"), missed);
quiz.run("submitQuizAnswer(quizQueue[0].correctIndex); goToNextQuizQuestion()");
assert.equal(quiz.nodes["quiz-review-btn"].hidden, true);
console.log(`Passed resume, scoring, learning flows and all ${categories.length} grammar categories.`);
