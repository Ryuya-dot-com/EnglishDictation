// One unfinished session per activity, separate from completed history and the review bank.
function createProgress(activity, validate, describe, resume) {
    const key = "english-dictation-progress-" + activity + "-v1";
    const panel = document.getElementById("resume-panel");
    const note = document.getElementById("save-notice");
    const trial = document.getElementById("trial-panel");
    let pending = null;
    let memory = null;
    let unavailable = false;

    function warn(message) {
        note.textContent = message;
        note.hidden = false;
    }

    function storageError() {
        unavailable = true;
        warn("このブラウザでは進み具合を保存できません。ページを閉じたり再読み込みしたりすると、途中の記録が消えます。");
    }

    function read() {
        try {
            return window.localStorage.getItem(key);
        } catch {
            storageError();
            return memory;
        }
    }

    function save(data) {
        if (!unavailable) note.hidden = true;
        memory = JSON.stringify(data);
        try {
            window.localStorage.setItem(key, memory);
        } catch {
            storageError();
        }
    }

    function clear() {
        pending = null;
        memory = null;
        panel.hidden = true;
        if (trial) trial.hidden = false;
        try {
            window.localStorage.removeItem(key);
        } catch {
            storageError();
        }
    }

    function offer() {
        pending = null;
        const raw = unavailable && memory ? memory : read();
        if (raw) {
            try {
                const data = JSON.parse(raw);
                if (!validate(data)) throw new Error("Invalid progress");
                document.getElementById("resume-info").textContent = describe(data);
                pending = data;
            } catch {
                warn("途中の記録が現在の問題と一致しません。新しく学習を始めてください。");
            }
        }
        if (pending && panel.hidden) window.scrollTo(0, 0);
        panel.hidden = !pending;
        if (trial) trial.hidden = Boolean(pending);
        return Boolean(pending);
    }

    function allowNew() {
        if (!pending) return true;
        if (!window.confirm("途中の記録を消して新しく始めますか？ 完了した学習履歴は残ります。")) return false;
        clear();
        return true;
    }

    document.getElementById("restart-btn").addEventListener("click", () => {
        if (allowNew()) {
            window.scrollTo(0, 0);
            document.getElementById(trial ? "trial-btn" : "quiz-section").focus({ preventScroll: true });
        }
    });
    document.getElementById("resume-btn").addEventListener("click", () => {
        if (!offer()) return;
        const data = pending;
        pending = null;
        resume(data);
    });
    function resumeQuestion(id) {
        if (pending && pending.ids[pending.index] === id) document.getElementById("resume-btn").click();
    }
    return { save, clear, offer, allowNew, resumeQuestion };
}
