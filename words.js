const byId = id => document.getElementById(id);
const filters = ["search", "kind", "filter", "level", "category"];
const batch = 12;
let limit = batch;
let catalog = [];
let matches = [];
let selected;
let example;
let hideMeaning = false;

function buildCatalog(questions) {
    const terms = new Map();
    const categories = new Set();
    questions.forEach((q, index) => {
        q.id ||= "q-" + (index + 1);
        q.difficulty ||= deriveDifficulty(q.en);
        categories.add(q.category);
        for (const item of q.learning) {
            if (!terms.has(item.term)) {
                terms.set(item.term, { term: item.term, meaning: item.meaning,
                    kind: item.term.includes(" ") ? "phrase" : "word", examples: [] });
            }
            terms.get(item.term).examples.push({ q, item, search: normalizeForProgress(
                [item.term, item.meaning, item.text, q.en, q.ja].join(" ")) });
        }
    });
    for (const name of categories) byId("category").add(new Option(name, name));
    const first = ["soccer", "after school", "look forward to", "be good at", "be used to doing"];
    const order = term => first.includes(term) ? first.indexOf(term) : first.length;
    return [...terms.values()].sort((a, b) => order(a.term) - order(b.term) || a.term.localeCompare(b.term, "en"));
}

function filterCatalog() {
    const [search, kind, filter, level, category] = filters.map(id => byId(id).value);
    const query = normalizeForProgress(search);
    const found = [];
    for (const entry of catalog) {
        if (kind && kind !== entry.kind) continue;
        const record = wordRecord(entry.term);
        if (filter === "due" && !wordDue(entry.term)) continue;
        if (filter === "saved" && !record.saved) continue;
        if (["hard", "known"].includes(filter) && record.status !== filter) continue;
        const examples = entry.examples.filter(({ q, search }) =>
            (!level || level === q.difficulty) && (!category || category === q.category) && search.includes(query));
        if (examples.length) found.push({ ...entry, examples });
    }
    // Prefer a matching headword to an incidental occurrence in a sentence.
    if (query) {
        const rank = e => normalizeForProgress(e.term + " " + e.meaning).includes(query) ? 0 : 1;
        found.sort((a, b) => rank(a) - rank(b));
    }
    return found;
}

function preferred(entry, id = wordRecord(entry.term).id) {
    return entry.examples.find(e => e.q.id === id) || entry.examples[0];
}

function listUrl() {
    const params = new URLSearchParams();
    for (const key of filters) if (byId(key).value) params.set(key, byId(key).value);
    if (hideMeaning) params.set("hide", "1");
    return "words.html" + (params.size ? "?" + params : "");
}

function setSaveButton(button, term) {
    button.textContent = saveLabel(term);
    button.setAttribute("aria-label", saveLabel(term) + "　" + term);
    button.setAttribute("aria-pressed", String(Boolean(wordRecord(term).saved)));
}

function addCards(start) {
    const list = byId("word-list");
    for (let i = start; i < Math.min(limit, matches.length); i++) {
        const entry = matches[i];
        const { item } = preferred(entry);
        const term = escapeHtml(entry.term);
        const form = item.text.toLowerCase() === entry.term.toLowerCase() ? ""
            : '<p class="help">音声での形　<span lang="en">' + escapeHtml(item.text) + '</span></p>';
        const record = wordRecord(entry.term);
        const state = record.status === "hard" ? "まだ難しい" : record.status === "known" ? (wordDue(entry.term) ? "復習日" : "覚えた")
            : record.suggested ? "聞き直し候補" : "";
        const card = document.createElement("article");
        card.className = "panel word-card";
        card.dataset.index = i;
        card.innerHTML = '<div class="word-bar"><span class="help">' + (entry.kind === "phrase" ? "フレーズ" : "単語")
            + (state ? " · " + state : "") + '</span><button class="ghost-btn" data-save type="button"></button></div>'
            + '<div><h3 lang="en">' + term + '</h3>' + form + '</div>'
            + (hideMeaning ? "" : '<p>' + escapeHtml(entry.meaning) + '</p>')
            + '<div class="word-actions"><button class="secondary-btn" type="button" data-play aria-label="聞く　'
            + escapeHtml(item.text) + '"><svg class="icon" aria-hidden="true"><use href="icons.svg#play"/></svg>聞く</button>'
            + '<button class="ghost-btn" data-open type="button" aria-label="練習　' + term + '">練習</button></div>'
            + '<p class="help" role="status"></p>';
        setSaveButton(card.querySelector("[data-save]"), entry.term);
        list.append(card);
    }
    byId("more-words").hidden = limit >= matches.length;
}

function showList(focusTerm) {
    stopModelAudio();
    setRepeat(false);
    selected = null;
    byId("word-detail").hidden = true;
    byId("catalog").hidden = false;
    byId("category-value").textContent = byId("category").value;
    matches = filterCatalog();
    const index = matches.findIndex(e => e.term === focusTerm);
    if (index >= limit) limit = Math.ceil((index + 1) / batch) * batch;
    byId("match-count").textContent = (matches.length === catalog.length ? "" : matches.length + "件 / ") + "全" + catalog.length + "件";
    const due = byId("filter").value === "due";
    byId("list-note").textContent = matches.length ? (due ? "保存した表現、聞き直し候補、復習時期を迎えた表現です。" : "")
        : due ? "この条件で今日復習する表現はありません。" : "条件に合う表現がありません。検索や絞り込みを変更してください。";
    byId("hide-meaning").textContent = hideMeaning ? "訳を表示" : "訳を隠す";
    byId("hide-meaning").setAttribute("aria-pressed", String(hideMeaning));
    byId("clear-filters").hidden = !filters.some(id => byId(id).value);
    byId("word-list").replaceChildren();
    addCards(0);
    if (focusTerm) (byId("word-list").children[index]?.querySelector("[data-open]") || byId("word-heading")).focus();
}

async function listen({ q, item }, note, full = false) {
    note.textContent = "";
    try {
        await playModel(q, full ? null : item, Number(reviewSpeed.value), repeating);
    } catch {
        note.textContent = "音声を再生できませんでした。通信を確認し、もう一度お試しください。";
    }
}

function renderRating() {
    const { status, suggested, due, saved } = wordRecord(selected.term);
    for (const key of ["hard", "known"]) byId(key).setAttribute("aria-pressed", String(status === key));
    byId("rating-note").textContent = status === "known" && due > Date.now()
        ? "次の復習は" + new Date(due).toLocaleDateString("ja-JP") + "です。"
        : status || suggested || saved ? "ホームの「今日の復習」に入っています。"
        : "「まだ難しい」は今日、「覚えた」は7日後に復習します。";
    setSaveButton(byId("word-save"), selected.term);
}

function setTest(active) {
    byId("word-test").hidden = !active;
    for (const id of ["test-word", "example-panel", "word-rating", "spoken-form", "word-save"]) byId(id).hidden = active;
    byId("term").textContent = active ? "聞き取り練習" : selected.term;
    byId("term").lang = active ? "ja" : "en";
    byId("test-result").textContent = "";
    byId("word-input").value = "";
    byId("check-word").disabled = true;
}

function showDetail(entry, id, from, update = true) {
    stopModelAudio();
    setRepeat(false);
    selected = entry;
    example = preferred(entry, id);
    const { q, item } = example;
    byId("catalog").hidden = true;
    byId("word-detail").hidden = false;
    byId("list-back").href = listUrl();
    byId("resume-lesson").hidden = !from;
    byId("resume-lesson").href = "index.html?resume=" + encodeURIComponent(from || "");
    const index = matches.findIndex(e => e.term === entry.term);
    byId("position").textContent = index < 0 ? "" : (index + 1) + " / " + matches.length;
    byId("next-word").hidden = index < 0 || index + 1 === matches.length;
    byId("detail-note").textContent = "";
    byId("meaning").textContent = entry.meaning;
    byId("spoken-form").textContent = item.text.toLowerCase() === entry.term.toLowerCase() ? "" : "音声での形　" + item.text;
    const choice = byId("example-choice");
    choice.replaceChildren(...entry.examples.map(({ q }, i) => new Option("例文 " + (i + 1), q.id)));
    choice.value = q.id;
    choice.hidden = entry.examples.length < 2;
    const start = q.en.indexOf(item.text);
    const mark = document.createElement("mark");
    mark.textContent = item.text;
    byId("example-text").replaceChildren(q.en.slice(0, start), mark, q.en.slice(start + item.text.length));
    byId("example-ja").textContent = q.ja;
    byId("example-info").textContent = difficultyLabel(q.difficulty) + " · " + q.category;
    const params = new URLSearchParams(listUrl().split("?")[1]);
    if (from) params.set("resume", from);
    params.set("term", entry.term);
    params.set("q", q.id);
    if (update) history.replaceState(history.state, "", "words.html?" + params);
    params.delete("q");
    params.set("example", q.id);
    byId("root-links").innerHTML = rootLinks(q);
    byId("root-links").hidden = !byId("root-links").childElementCount;
    byId("dictate").href = "index.html?" + params;
    setTest(false);
    renderRating();
    window.scrollTo(0, 0);
    byId("term").focus({ preventScroll: true });
}

function route() {
    const params = new URLSearchParams(location.search);
    for (const key of filters) {
        const control = byId(key);
        control.value = params.get(key) || "";
        if (control.selectedIndex === -1) control.selectedIndex = 0;
    }
    byId("more-filters").open = Boolean(byId("level").value || byId("category").value);
    hideMeaning = params.get("hide") === "1";
    matches = filterCatalog();
    const findTerm = e => e.term === params.get("term");
    const entry = matches.find(findTerm) || catalog.find(findTerm);
    if (entry) showDetail(entry, params.get("q"), params.get("resume"), false);
    else showList(selected?.term);
}

function refresh() {
    limit = batch;
    history.replaceState(null, "", listUrl());
    showList();
}
byId("filters").addEventListener("submit", event => event.preventDefault());
byId("filters").addEventListener("input", refresh);
byId("clear-filters").onclick = () => {
    byId("filters").reset();
    byId("more-filters").open = false;
    refresh();
    byId("word-heading").focus();
};
byId("hide-meaning").onclick = () => {
    hideMeaning = !hideMeaning;
    history.replaceState(null, "", listUrl());
    showList();
};
byId("more-words").onclick = () => {
    const start = limit;
    limit += batch;
    addCards(start);
    byId("word-list").children[start]?.querySelector("[data-save]").focus();
};
byId("word-list").onclick = event => {
    const card = event.target.closest("article");
    const button = event.target.closest("button");
    if (!button || !card) return;
    const index = Number(card.dataset.index);
    const entry = matches[index];
    const source = preferred(entry);
    if (button.hasAttribute("data-play")) listen(source, card.querySelector('[role="status"]'));
    if (button.hasAttribute("data-save")) {
        changeWord(entry.term, "save", source.q.id);
        if (["saved", "due"].includes(byId("filter").value)) {
            showList();
            (byId("word-list").children[index]?.querySelector("[data-save]") || byId("word-heading")).focus();
        } else setSaveButton(button, entry.term);
    }
    if (button.hasAttribute("data-open")) {
        history.pushState({ fromList: true }, "", listUrl());
        showDetail(entry, source.q.id);
    }
};
byId("list-back").onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (history.state?.fromList) {
        history.back();
        return;
    }
    history.replaceState(null, "", listUrl());
    showList(selected.term);
};
const originLesson = () => new URLSearchParams(location.search).get("resume");
byId("example-choice").onchange = event => showDetail(selected, event.target.value, originLesson());
byId("next-word").onclick = () => showDetail(matches[matches.indexOf(selected) + 1], null, originLesson());
byId("listen-word").onclick = () => listen(example, byId("detail-note"));
byId("listen-example").onclick = () => listen(example, byId("detail-note"), true);
for (const action of ["save", "known", "hard"]) {
    byId(action === "save" ? "word-save" : action).onclick = () => {
        changeWord(selected.term, action, example.q.id);
        renderRating();
    };
}
byId("test-word").onclick = () => {
    setTest(true);
    byId("term").focus();
    listen(example, byId("detail-note"));
};
for (const id of ["listen-word", "listen-example"]) {
    byId(id).addEventListener("pointerdown", event => {
        if (document.activeElement === byId("word-input")) event.preventDefault();
    });
}
byId("word-input").oninput = event => {
    byId("check-word").disabled = !normalizeForProgress(event.target.value);
};
function showAnswer(reveal) {
    const value = byId("word-input").value.trim();
    const answer = example.item.text;
    const correct = normalizeForProgress(value) === normalizeForProgress(answer);
    stopModelAudio();
    setTest(false);
    byId("test-result").textContent = reveal ? "正解は " + answer + " です。"
        : correct ? "正解です！　" + answer : "あなたの入力　" + value + "　／　正解　" + answer;
    byId("test-result").focus();
}
byId("word-test").onsubmit = event => {
    event.preventDefault();
    if (!byId("check-word").disabled) showAnswer(false);
};
byId("reveal-word").onclick = () => showAnswer(true);

async function init() {
    try {
        const response = await fetch("questions.json?v=8");
        if (!response.ok) throw new Error("Questions unavailable");
        catalog = buildCatalog(await response.json());
        route();
        byId("word-loading").hidden = true;
        window.addEventListener("popstate", route);
        window.addEventListener("pageshow", event => {
            if (!event.persisted) return;
            loadWords();
            if (selected) renderRating();
            else showList();
        });
    } catch {
        byId("word-loading").textContent = "一覧を読み込めませんでした。通信を確認して再読み込みしてください。";
    }
}
init();
