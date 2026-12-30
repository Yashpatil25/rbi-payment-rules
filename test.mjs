// Run: node test.mjs. Every rule must pass its passing cases, fail its failing ones, and never pass when a fact is missing.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JUDGEMENT, NO_DUTY, RULES, VAGUE, decide, test } from "./docs/rules.mjs";

let cases = 0;
for (const r of RULES) {
  assert(r.pass.length && r.fail.length, r.id);
  for (const want of ["pass", "fail"]) for (const f of r[want]) { assert.equal(test(r, f).result, want, `${r.id} ${JSON.stringify(f)}`); cases++; }
  for (const key of Object.keys(r.needs)) for (const bad of [undefined, NaN, "", "2027-02-30"]) {
    if (r.needs[key] === "text" && bad === "2027-02-30") continue;
    assert.equal(test(r, { ...r.pass[0], [key]: bad }).result, "unknown", `${r.id} ${key} ${bad}`); cases++;
  }
}
const pay = ["face-to-face", "consent", "each-payment", "total"], good = { instrument: "offline", amount: 400, used: 1000, consent: true, faceToFace: true };
assert.equal(decide(good, pay).decision, "ALLOW");
assert.equal(decide({ ...good, amount: 600 }, pay).decision, "BLOCK");
assert.equal(decide({ ...good, consent: undefined }, pay).decision, "REVIEW");
assert.equal(decide({ ...good, amount: -5 }, pay).decision, "REVIEW");
assert.equal(decide({ ...good, instrument: "upi-lite", amount: 900, faceToFace: false }, pay).decision, "ALLOW");
assert.equal(test(RULES.find((r) => r.id === "fraud-clock"), { customerReported: null, detected: null, sentToRbi: null, today: "2027-01-01" }).result, "unknown");

// Every numbered provision in paragraphs 4 to 13 is sorted into a list. 9.1 has two duties, one checkable and one not.
const all = ["4.1(a)","4.1(b)","4.1(c)","4.1(d)","5.1","5.2","5.3","5.4(a)","5.5(a)(i)","5.5(a)(ii)","5.5(a)(iii)","5.5(b)","5.5(c)","5.6(a)","5.6(b)","5.6(c)",
  ..."abcdefghij".split("").map((x) => `6.1(${x})`), "7.1","7.2","8.1", ..."abcde".split("").map((x) => `8.2(${x})`), "9.1","9.2","9.3","9.4","9.5","10.1","10.2","10.3","10.4","11.1","11.2","12.1","12.2","12.3","12.4","12.5","13.1","13.2","13.3","13.4"];
const sorted = [...RULES.map((r) => r.para), ...[...VAGUE, ...JUDGEMENT].map((x) => x[0]), ...NO_DUTY];
assert.deepEqual([...new Set(sorted)].sort(), [...all].sort());
assert.equal(sorted.length, all.length + 3); // 6.1(e) holds three checks, 9.1 sits in two lists

const page = readFileSync(new URL("./docs/index.html", import.meta.url), "utf8"), said = (k) => Number(page.match(new RegExp(`data-n="${k}">(\\d+)`))[1]);
const before = RULES.filter((r) => r.when === "before").length;
assert.deepEqual(["all", "before", "records", "open"].map(said), [RULES.length, before, RULES.length - before, VAGUE.length + JUDGEMENT.length]);
console.log(`all ${cases} cases pass; ${RULES.length} checks, ${before} before payment, ${VAGUE.length}+${JUDGEMENT.length} not checkable, ${NO_DUTY.length} no duty`);
