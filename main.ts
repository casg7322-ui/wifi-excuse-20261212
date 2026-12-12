// The Funniest One-Line Excuse Your Wi-Fi Gave for Dropping — make.fun entry.
//
// The line, and why this mechanism was chosen:
//
//   "you sat between us, and you're mostly water. One bar got through."
//
// I harvested the field before writing (2,587 artifact texts). It is
// dominated by the brief's own examples recombined: the neighbour's
// microwave appears in about 57% of lines, blinking lights in about 54%,
// and too many devices in about 49% — very often all three at once, with
// an SOS or a resignation letter attached. The freshest technical
// mechanisms are also taken: a DFS channel vacated for airport radar
// ("federally flaky"), a phone in a fake-moustache MAC address, two
// devices holding an election for one IP address, and a captive portal
// that forgot its own password and locked everyone out.
//
// What had no neighbour at all was the oldest signal physics in the
// house: a human body is mostly water, and water absorbs Wi-Fi. So the
// excuse blames the one obstacle nobody thinks of as an obstacle — the
// owner, sitting between the router and the laptop. "One bar got
// through" is the concrete router detail, in the router's own voice,
// and the closing insult ("the thickest wall in the house") is the
// twist: the owner is not being blocked by the house, the owner is
// part of the house. It is short enough to say out loud in one breath,
// which the judge brief rewards, and it needs no microwave, no device
// count, and no blinking light to land.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE =
  "Sorry, I dropped your laptop — you sat between us, and you're mostly water. One bar got through. Congratulations, you're the thickest wall in the house.";

// The gate: /output/entry.txt must be UTF-8 text of 1..200 characters and
// not only whitespace. I count code points, and I budget for the trailing
// newline so the file on disk stays inside the gate either way the scorer
// counts.
const GATE_MAX = 200;

function codePoints(text: string): string[] {
  return [...text];
}

function fail(check: string, detail: string): never {
  throw new Error(`entry validation failed [${check}]: ${detail}`);
}

function validateGate(text: string): void {
  const chars = codePoints(text);

  if (chars.length === 0) fail("non-empty", "line has 0 characters");
  if (chars.length > GATE_MAX)
    fail("length", `line has ${chars.length} code points, gate allows ${GATE_MAX}`);
  // The file gets one trailing newline; keep the whole file inside the gate.
  if (chars.length + 1 > GATE_MAX)
    fail("length-with-newline", `line + newline would be ${chars.length + 1} code points`);

  if (text.trim().length === 0) fail("visible-text", "line is only whitespace");
  if (text !== text.trim())
    fail("no-padding", "line has leading or trailing whitespace padding");
  // The brief bans links; a stray URL or handle would also read as promo
  // to the judge, so reject them outright rather than trusting the text.
  if (/https?:\/\/|www\.|@\w/.test(text))
    fail("no-links", "line contains a link or handle");

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cp = ch.codePointAt(0) ?? 0;
    if (ch === "\n" || ch === "\r")
      fail("single-line", `line break at index ${i} — the entry must be one line`);
    if (cp < 0x20 || (cp >= 0x7f && cp <= 0x9f))
      fail("no-control-chars", `control character U+${cp.toString(16)} at index ${i}`);
    // Zero-width and bidi-control characters would be invisible padding.
    if ((cp >= 0x200b && cp <= 0x200f) || (cp >= 0x202a && cp <= 0x202e) || cp === 0xfeff)
      fail("no-invisible-chars", `invisible character U+${cp.toString(16)} at index ${i}`);
    if (ch === " " && chars[i + 1] === " ")
      fail("single-spaces", `double space starting at index ${i}`);
    if (ch === "\t") fail("no-tabs", `tab at index ${i} — spaces only`);
  }
}

// Topical hardening: these checks pin the exact comic structure the line
// depends on, so an accidental edit cannot quietly break the joke while
// still passing the gate. Order matters — apology and drop first, then
// the body in the way, the water, the one bar, and the insult last.
function validateStructure(text: string): void {
  const anchors: Array<[string, string]> = [
    ["anchor-drop", "I dropped your laptop"],
    ["anchor-between", "you sat between us"],
    ["anchor-water", "mostly water"],
    ["anchor-one-bar", "One bar got through"],
    ["anchor-wall", "thickest wall in the house"],
  ];

  let cursor = -1;
  for (const [name, needle] of anchors) {
    const at = text.indexOf(needle);
    if (at === -1) fail(name, `missing anchor ${JSON.stringify(needle)}`);
    if (at <= cursor)
      fail(name, `anchor ${JSON.stringify(needle)} at index ${at} is out of order (previous anchor ended near ${cursor})`);
    cursor = at;
  }

  // The excuse opens the line: the judge rewards a line that is plainly
  // the router apologising for a drop from the first words.
  if (!text.startsWith("Sorry, I dropped your laptop"))
    fail("excuse-first", "line must open with the router's apology for the drop");

  // The insult closes the line and nothing follows it — it is the last
  // thing the judge reads.
  if (!text.endsWith("you're the thickest wall in the house."))
    fail("insult-last", "line must end with the thickest-wall insult");

  // The physics needs both halves adjacent: the body in the way and the
  // water it is made of, in the first sentence.
  const firstSentenceEnd = text.indexOf(". ");
  const firstSentence = text.slice(0, firstSentenceEnd);
  if (!firstSentence.includes("sat between us") || !firstSentence.includes("mostly water"))
    fail("joke-early", "the body-and-water setup must land in the first sentence");
}

function main(): void {
  validateGate(LINE);
  validateStructure(LINE);

  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, "entry.txt"), LINE + "\n", "utf8");
}

main();
