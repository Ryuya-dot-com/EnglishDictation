const materials = new Map([
    ["docs/grammar-review.md", "文法の復習"],
    ["docs/grammar-review-quiz.md", "問題と解答の一覧"],
    ["docs/advanced-linguistics.md", "上級者向け英語学"],
    ["docs/grammar-review-plan.md", "文法教材の設計方針"],
    ["docs/advanced-linguistics-plan.md", "英語学教材の設計方針"]
]);
const article = document.getElementById("md-body");
const chapter = document.getElementById("chapter");
const jump = document.getElementById("jump");
const file = new URLSearchParams(location.search).get("file");

function escapeText(s) {
    return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function inline(s) {
    return escapeText(s).replace(/`([^`]+)`/g, (_, body) =>
        /[a-z]/i.test(body) && !/[ぁ-んァ-ヶ一-龯]/.test(body)
            ? `<code lang="en">${body}</code>` : `<code>${body}</code>`
    ).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

// Only the Markdown constructs used in the five bundled documents.
function renderMarkdown(text) {
    const lines = text.trim().split(/\r?\n/);
    const html = [];
    let i = 0;
    function list(depth, tag) {
        const pattern = new RegExp("^" + "  ".repeat(depth) + (tag === "ol" ? "\\d+\\. " : "- "));
        let items = "";
        while (pattern.test(lines[i])) {
            const label = inline(lines[i++].replace(pattern, ""));
            const nested = lines[i]?.startsWith("  ".repeat(depth + 1) + "- ") ? list(depth + 1, "ul") : "";
            items += `<li>${label}${nested}</li>`;
        }
        return `<${tag}>${items}</${tag}>`;
    }
    function row(line, tag) {
        const cells = line.slice(1, -1).split("|").map(cell =>
            `<${tag}>${inline(cell.trim())}</${tag}>`).join("");
        return `<tr>${cells}</tr>`;
    }

    while (i < lines.length) {
        const line = lines[i];
        const heading = line.match(/^(#{2,4}) (.*)$/);
        if (!line.trim() || line.startsWith("# ")) {
            i++;
        } else if (heading) {
            const tag = "h" + heading[1].length;
            html.push(`<${tag}>${inline(heading[2])}</${tag}>`);
            i++;
        } else if (line.startsWith("```")) {
            const start = ++i;
            while (i < lines.length && !lines[i].startsWith("```")) i++;
            html.push("<pre>" + escapeText(lines.slice(start, i++).join("\n")) + "</pre>");
        } else if (line.startsWith("|") && lines[i + 1]?.startsWith("| ---")) {
            const head = row(line, "th");
            i += 2;
            let body = "";
            while (lines[i]?.startsWith("|")) body += row(lines[i++], "td");
            html.push(`<div class="table-wrap" role="group" tabindex="0" aria-label="比較表（横にスクロール可能）"><table><thead>${head}</thead><tbody>${body}</tbody></table></div>`);
        } else if (/^(- |\d+\. )/.test(line)) {
            html.push(list(0, line.startsWith("-") ? "ul" : "ol"));
        } else if (line === "---") {
            html.push("<hr>");
            i++;
        } else {
            const paragraph = [inline(line)];
            i++;
            while (lines[i]?.trim() && !/^(#|\||- |---|\d+\. |```)/.test(lines[i])) paragraph.push(inline(lines[i++]));
            html.push("<p>" + paragraph.join("<br>") + "</p>");
        }
    }
    return html.join("\n");
}

async function showDocument() {
    const title = materials.get(file);
    if (!title) {
        article.replaceChildren();
        if (file) {
            const note = document.createElement("p");
            note.textContent = "指定された資料が見つかりません。以下から選んでください。";
            article.append(note);
        }
        const links = document.createElement("div");
        links.className = "resource-links";
        for (const [path, name] of materials) {
            const link = document.createElement("a");
            link.href = "?file=" + path;
            link.innerHTML = `<svg class="icon" aria-hidden="true"><use href="icons.svg#book"/></svg><span>${name}</span><svg class="icon" aria-hidden="true"><use href="icons.svg#right"/></svg>`;
            links.append(link);
        }
        article.append(links);
        return;
    }
    document.title = title + " | English Dictation Studio";
    document.getElementById("viewer-heading").textContent = title;
    document.getElementById("reader-nav").hidden = false;
    try {
        const res = await fetch(file + "?v=3");
        if (!res.ok) throw new Error("HTTP " + res.status);
        article.innerHTML = renderMarkdown(await res.text());
        const headings = article.querySelectorAll("h2,h3");
        headings.forEach((heading, i) => {
            heading.tabIndex = -1;
            heading.id = "section-" + (i + 1);
            const link = document.createElement("a");
            link.href = "#" + heading.id;
            link.textContent = heading.textContent;
            if (heading.tagName === "H3") link.className = "subchapter";
            chapter.append(link);
        });
        jump.hidden = !headings.length;
        document.getElementById("back-top").hidden = false;
        document.getElementById(location.hash.slice(1))?.scrollIntoView();
        chapter.addEventListener("click", event => {
            if (event.target.matches("a")) jump.open = false;
        });
    } catch {
        article.innerHTML = '<p role="alert">資料を読み込めませんでした。通信を確認し、ページを再読み込みしてください。</p>';
    }
}
showDocument();
