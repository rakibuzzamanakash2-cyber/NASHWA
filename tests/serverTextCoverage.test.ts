import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { serverText } from "../src/i18n/server-text";

// Every message the server can send to the screen (API errors and success
// messages, server action results, notification titles and texts) must have
// a Bangla line in src/i18n/server-text.ts. This test reads the server code and
// fails, naming the file and the text, when one is missing.

const SRC = path.join(process.cwd(), "src");

// Texts that look like messages but never reach the screen as one
const NOT_MESSAGES = new Set([
  "${title} - Nashwa", // the browser tab title built in shareMeta, translated by the page
]);

function serverFiles(): string[] {
  return (fs.readdirSync(SRC, { recursive: true }) as string[])
    .map((file) => path.join(SRC, file))
    .filter((file) => /\.(ts|tsx)$/.test(file))
    .filter((file) => {
      const rel = path.relative(SRC, file).split(path.sep).join("/");
      if (rel.startsWith("i18n/")) return false;
      if (rel.includes("/api/") && rel.endsWith(".ts")) return true; // API routes
      if (rel.startsWith("lib/")) return true; // helpers they use
      return fs.readFileSync(file, "utf8").startsWith('"use server"'); // server actions
    });
}

const LITERAL = String.raw`("(?:[^"\\\n]|\\.)*"|\x60[^\x60]*\x60)`;
// error: "...", message: `...`, title: cond ? "A" : "B", and so on
const FIELD = new RegExp(
  String.raw`\b(error|message|reply|title|body)\s*:\s*((?:[^,{}\n]*?\?\s*)?${LITERAL}(?:\s*:\s*${LITERAL})?)`,
  "g",
);

function messagesIn(source: string): string[] {
  const found: string[] = [];
  for (const match of source.matchAll(FIELD)) {
    let value = match[2];
    // In "cond ? A : B" only A and B are messages, not what the condition compares
    // (a message that starts with its text may have a "?" inside it; leave that alone)
    const question = /^["\x60]/.test(value) ? -1 : value.search(/\?\s*["\x60]/);
    if (question >= 0) value = value.slice(question + 1);
    for (const literal of value.matchAll(new RegExp(LITERAL, "g"))) {
      const text = literal[1].slice(1, -1);
      if (/[A-Za-z]{2,}/.test(text) && !NOT_MESSAGES.has(text)) found.push(text);
    }
  }
  return found;
}

test("every server message has a Bangla translation", () => {
  const missing: string[] = [];
  let checked = 0;
  for (const file of serverFiles()) {
    for (const text of messagesIn(fs.readFileSync(file, "utf8"))) {
      checked++;
      // A ${...} part stands for a name or number; try it with a sample one
      const sample = text.replace(/\$\{[^}]*\}/g, "Sample").replace(/\\"/g, '"').replace(/\\n/g, "\n");
      if (serverText("bn", sample) === sample) {
        missing.push(`${path.relative(process.cwd(), file)}: ${text}`);
      }
    }
  }
  assert.ok(checked > 150, `only ${checked} messages found; the scan may be broken`);
  assert.deepEqual(missing, [], `Add these to src/i18n/server-text.ts:\n${missing.join("\n")}`);
});

test("the check notices a message without Bangla", () => {
  assert.deepEqual(messagesIn('return NextResponse.json({ error: "A brand new problem" });'), ["A brand new problem"]);
  assert.equal(serverText("bn", "A brand new problem"), "A brand new problem");
  assert.deepEqual(messagesIn('title: action === "approve" ? "Added to the event" : "Not added"'), ["Added to the event", "Not added"]);
  assert.deepEqual(messagesIn('title: `New message from ${shop ? "Shop" : name}`'), ['New message from ${shop ? "Shop" : name}']);
});
