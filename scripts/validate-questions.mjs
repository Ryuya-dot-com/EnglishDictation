#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const questionsPath = path.join(rootDir, "questions.json");

const questions = JSON.parse(fs.readFileSync(questionsPath, "utf8"));
const issues = [];
const meanings = new Map();
const ids = new Set();

questions.forEach((question, index) => {
    const label = `Question ${index + 1}`;

    if (!question.en || !question.ja || !question.blankWord || !question.category) {
        issues.push(`${label}: required fields are missing.`);
        return;
    }

    const words = question.en.split(/\s+/);
    if (!question.explanation?.trim()) issues.push(`${label}: missing explanation.`);
    if (!Array.isArray(question.phraseBreaks) || !question.phraseBreaks.length) {
        issues.push(`${label}: missing phrase boundaries.`);
    } else {
        let previousWord = 0;
        let previousTime = 0;
        for (const { after, time } of question.phraseBreaks) {
            if (!Number.isInteger(after) || after <= previousWord || after >= words.length ||
                /^(a|an|the)$/i.test(words[after - 1]) || !Number.isFinite(time) || time <= previousTime) {
                issues.push(`${label}: invalid phrase boundary after ${after} at ${time}s.`);
            }
            previousWord = after;
            previousTime = time;
        }
    }
    const id = question.id || `q-${index + 1}`;
    if (!fs.existsSync(path.join(rootDir, "audio", `${id}.mp3`))) issues.push(`${label}: missing audio.`);

    if (ids.has(id)) issues.push(label + ": duplicate question ID.");
    ids.add(id);
    if (!Array.isArray(question.learning) || !question.learning.length) {
        issues.push(label + ": missing vocabulary.");
        return;
    }
    const terms = new Set();
    for (const { term, meaning, text, start, end } of question.learning) {
        if (![term, meaning, text].every(s => typeof s === "string" && s.trim() && s.trim() === s)
            || terms.has(term) || (meanings.has(term) && meanings.get(term) !== meaning)) {
            issues.push(label + ": ambiguous or missing vocabulary entry " + term);
            continue;
        }
        terms.add(term);
        meanings.set(term, meaning);
        const position = question.en.indexOf(text);
        if (position < 0 || countWholeWordMatches(question.en, text) !== 1 ||
            !Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) {
            issues.push(label + ": invalid text or audio segment for " + term);
            continue;
        }
        const before = question.en.slice(0, position).split(" ").length - 1;
        const after = before + text.split(" ").length;
        for (const point of question.phraseBreaks || []) {
            if (point.after <= before ? point.time > start : point.after < after || point.time < end) {
                issues.push(label + ": practice boundary cuts through " + text);
            }
        }
    }

    const matchCount = countWholeWordMatches(question.en, question.blankWord);
    const blankOccurrence = Number.isInteger(question.blankOccurrence) ? question.blankOccurrence : 1;

    if (matchCount === 0) {
        issues.push(`${label}: blankWord "${question.blankWord}" does not match the sentence.`);
    }

    if (matchCount > 1 && !Number.isInteger(question.blankOccurrence)) {
        issues.push(`${label}: blankWord "${question.blankWord}" appears ${matchCount} times. Add blankOccurrence.`);
    }

    if (Number.isInteger(question.blankOccurrence) && blankOccurrence > matchCount) {
        issues.push(`${label}: blankOccurrence ${blankOccurrence} is larger than the number of matches (${matchCount}).`);
    }
});

if (issues.length > 0) {
    console.error(`Found ${issues.length} issue(s) in questions.json`);
    issues.forEach((issue) => {
        console.error(`- ${issue}`);
    });
    process.exitCode = 1;
} else {
    console.log(`Validated ${questions.length} questions and ${meanings.size} vocabulary entries. No issues found.`);
}

function countWholeWordMatches(text, word) {
    const matches = text.match(createWholeWordRegex(word));
    return matches ? matches.length : 0;
}

function createWholeWordRegex(word) {
    return new RegExp(`\\b${escapeRegExp(word)}\\b`, "g");
}

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
