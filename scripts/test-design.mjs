import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const read = path => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const css = read("style.css");
const tokens = new Map([...css.matchAll(/--(s\d+): (\d+)px;/g)].map(([, key, n]) => [key, Number(n)]));
assert.deepEqual([...tokens.values()], [4, 8, 12, 16, 20, 24, 32, 40]);
for (const [key, value] of tokens) assert.equal(value, 4 * Number(key.slice(1)));
for (const [, token] of css.matchAll(/var\(--([\w-]+)\)/g)) {
    assert.ok(css.includes("--" + token + ":"), "Missing token " + token);
}
const spacing = [...css.matchAll(/(?:^|[;{])\s*((?:scroll-)?(?:margin|padding)(?:-[\w-]+)?|(?:column-|row-)?gap):\s*([^;}]+)/gm)];
assert.ok(spacing.length > 0);
for (const [, prop, value] of spacing) {
    for (const unit of value.trim().split(/\s+/)) {
        assert.match(unit, /^(?:0|auto|var\(--(?:s\d+|edge|gutter|inset)\))$/, prop + ": " + value);
    }
}

const luminance = key => {
    let hex = css.match(new RegExp("--" + key + ": #([0-9a-f]+);"))[1];
    if (hex.length === 3) hex = [...hex].map(n => n+n).join("");
    return hex.match(/../g).reduce((sum, channel, index) => {
        const c = parseInt(channel, 16) / 255;
        return sum + [0.2126, 0.7152, 0.0722][index] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    }, .05);
};
for (const [foreground, background, min = 4.5] of [
    ["ink","paper"], ["muted","page"], ["muted","tint"], ["accent","tint"],
    ["blue","paper"], ["hover","paper"], ["negative","rose"], ["warm","amber"],
    ["positive","mint"], ["border","paper",3], ["focus","page",3]
]) {
    const ratio = luminance(background) / luminance(foreground);
    assert.ok(ratio >= min, foreground + " / " + background + " = " + ratio);
}

const pages = ["index.html", "words.html", "grammar-quiz.html", "markdown-viewer.html"].map(read);
const shared = html => html.match(/<header[\s\S]*?<\/header>/)[0].replace(' aria-current="page"', "");
for (const html of pages) {
    assert.equal(shared(html), shared(pages[0]));
    assert.equal(html.match(/aria-current="page"/g).length, 1);
    assert.ok(html.includes(pages[0].match(/<link rel="stylesheet"[^>]+>/)[0]));
    assert.doesNotMatch(html, /<style| style=/);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [, refs] of html.matchAll(/ (?:for|aria-labelledby|aria-describedby)="([^"]+)"/g)) {
        for (const id of refs.split(" ")) assert.ok(ids.includes(id), "Missing label/control " + id);
    }
    for (const [, icon] of html.matchAll(/icons\.svg#([\w-]+)/g)) assert.ok(read("icons.svg").includes('id="' + icon + '"'));
}

const viewer = vm.createContext({
    document: { getElementById() {} }, location: { search: "" }, URLSearchParams
});
vm.runInContext(read("reader.js").replace(/showDocument\(\);\s*$/, ""), viewer);
for (const path of vm.runInContext("[...materials.keys()]", viewer)) {
    const body = read(path);
    const rendered = viewer.renderMarkdown(body);
    assert.doesNotMatch(rendered, /<h1>|^#### /m);
    assert.equal(rendered.match(/<h2>/g)?.length, body.replace(/```[\s\S]*?```/g, "").match(/^## /gm)?.length);
    if (path.includes("quiz")) assert.equal(rendered.match(/<ol>/g).length, 39);
    if (body.includes("| ---")) assert.equal(rendered.match(/<table>/g).length, body.match(/^\| ---/gm).length);
}
console.log(`Checked ${spacing.length} spacing declarations, palette contrast, page structure and document rendering.`);
