// Give the media element only the selected samples. Timer-based pause can play
// the next consonant, and AudioBufferSourceNode changes pitch at slower speeds.
function phraseWav(buffer, chunk) {
    const rate = buffer.sampleRate;
    const samples = buffer.getChannelData(0).subarray(
        Math.round(chunk.start * rate),
        chunk.end == null ? buffer.length : Math.round(chunk.end * rate)
    );
    if (!samples.length) throw new Error("Empty audio segment");
    const bytes = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(bytes);
    const tag = (offset, value) => new Uint8Array(bytes, offset, 4).set(new TextEncoder().encode(value));
    tag(0, "RIFF");
    view.setUint32(4, bytes.byteLength - 8, true);
    tag(8, "WAVE");
    tag(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    tag(36, "data");
    view.setUint32(40, samples.length * 2, true);
    const fade = Math.max(1, Math.round(rate * 0.004));
    for (let i = 0; i < samples.length; i++) {
        const gain = Math.min(1, i / fade, (samples.length - i - 1) / fade);
        const sample = Math.min(1, Math.max(-1, samples[i])) * gain;
        view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
    }
    return new Blob([bytes], { type: "audio/wav" });
}

async function decodeModelAudio(src) {
    const response = await fetch(src);
    if (!response.ok) throw new Error("Audio unavailable");
    const decoder = new OfflineAudioContext(1, 1, 24000);
    return decoder.decodeAudioData(await response.arrayBuffer());
}

function normalizeForProgress(text) {
    return text.normalize("NFKC")
        .toLowerCase()
        .replace(/[.,!?;:"'’‘“”、。「」『』【】()\[\]…]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

function deriveDifficulty(text) {
    const wordCount = countWords(text);
    if (wordCount <= 7) {
        return "easy";
    }
    if (wordCount <= 10) {
        return "medium";
    }
    return "hard";
}

function countWords(text) {
    return String(text || "").trim().split(/\s+/).filter(Boolean).length;
}

function difficultyLabel(level) {
    const labels = {
        easy: "やさしめ",
        medium: "標準",
        hard: "チャレンジ"
    };
    return labels[level] || "標準";
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

const wordStorageKey = "english-dictation-words-v1";
let wordRecords = {};
let localOnly = false;

function wordStorageError() {
    localOnly = true;
    const notice = document.getElementById("word-notice") || document.getElementById("save-notice");
    notice.hidden = false;
    notice.textContent = "単語・フレーズの記録を保存できません。このページを離れると変更が消えます。";
}

function loadWords() {
    if (localOnly) return;
    try {
        const data = JSON.parse(window.localStorage.getItem(wordStorageKey) || "{}");
        if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid word records");
        wordRecords = data;
    } catch {
        wordStorageError();
    }
}
loadWords();

function wordRecord(term) {
    return Object.hasOwn(wordRecords, term) ? wordRecords[term] || {} : {};
}

function wordDue(term) {
    const entry = wordRecord(term);
    if (entry.status === "known") return entry.due <= Date.now();
    return Boolean(entry.saved || entry.status === "hard" || entry.suggested);
}

function changeWord(term, action, id) {
    loadWords();
    const record = { ...wordRecord(term) };
    if (action === "save") record.saved = !record.saved;
    if (action === "suggest") {
        if (record.status || record.suggested) return;
        record.suggested = true;
    }
    if (action === "known" || action === "hard") {
        record.status = action;
        record.suggested = false;
        record.due = action === "known" ? Date.now() + 7 * 86400000 : 0;
    }
    record.id = id;
    wordRecords[term] = record;
    if (localOnly) return;
    try {
        window.localStorage.setItem(wordStorageKey, JSON.stringify(wordRecords));
    } catch {
        wordStorageError();
    }
}

function saveLabel(term) {
    return wordRecord(term).saved ? "保存済み" : "保存";
}

// Exact tokens shared with the original listening collection.
const rootTerms = new Set("achievement affordable appointment beautiful bicycle careful carefully careless doctor express fluently important impossible impressive interview lecture mistake native paragraph player presentation project pronunciation quickly quietly relationship report review rewrite runner science scientist softly speaker submit succeed support teacher unexpected uniform unsure useful vital".split(" "));

function rootLinks(question) {
    const tokens = new Set(question.en.toLowerCase().match(/[a-z]+/g));
    return [...tokens].filter(word => rootTerms.has(word)).map(word =>
        '<a class="secondary-btn resource-link" href="../EnglishWordRoots/#word/' + word + '"><span lang="en">'
        + word + '</span> の語源を見る</a>').join("");
}

function wordLink(question, item) {
    if (question.rootWord) return "../EnglishWordRoots/#word/" + question.rootWord;
    return "words.html?term=" + encodeURIComponent(item.term) + "&q=" + encodeURIComponent(question.id);
}

// One player and one decoded model per page. Ignore late loads after switching questions.
let currentAudioElement = null;
let decodedModel = null;
function stopModelAudio() {
    if (!currentAudioElement) return;
    const audio = currentAudioElement;
    currentAudioElement = null;
    audio.pause();
    const src = audio.src;
    if (!src) return;
    // Cancel WebKit's pending media reads before releasing the clip.
    audio.removeAttribute("src");
    audio.load();
    if (src.startsWith("blob:")) URL.revokeObjectURL(src);
}

async function playModel(question, segment, speed, loop = false) {
    stopModelAudio();
    const src = question.rootWord
        ? "../EnglishWordRoots/audio/" + question.rootWord + (segment ? "" : "-ex") + ".mp3"
        : "audio/" + question.id + ".mp3";
    const audio = new Audio();
    currentAudioElement = audio;
    try {
        if (segment && !question.rootWord) {
            if (decodedModel?.src !== src) decodedModel = { src, buffer: decodeModelAudio(src) };
            const buffer = await decodedModel.buffer;
            if (audio !== currentAudioElement) return false;
            audio.src = URL.createObjectURL(phraseWav(buffer, segment));
        } else {
            audio.src = src;
        }
        audio.loop = loop;
        audio.playbackRate = speed;
        await audio.play();
        return audio === currentAudioElement;
    } catch (error) {
        if (audio !== currentAudioElement) return false;
        if (segment) decodedModel = null;
        stopModelAudio();
        throw error;
    }
}

const reviewSpeed = document.getElementById("playback-speed");
const repeatButton = document.getElementById("repeat-btn");
let repeating = false;
function setRepeat(value) {
    repeating = value;
    repeatButton.setAttribute("aria-pressed", String(value));
    repeatButton.textContent = value ? "反復オン" : "反復オフ";
    if (currentAudioElement) currentAudioElement.loop = value;
}
repeatButton.addEventListener("click", () => setRepeat(!repeating));
reviewSpeed.addEventListener("change", () => {
    if (currentAudioElement) currentAudioElement.playbackRate = Number(reviewSpeed.value);
});
document.getElementById("stop-btn").addEventListener("click", stopModelAudio);
window.addEventListener("pagehide", stopModelAudio);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopModelAudio();
});
