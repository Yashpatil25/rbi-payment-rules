// The testable parts of RBI's Payment Systems (Miscellaneous) Directions, 2026 (RBI/DPSS/2026-27/485, 24 December 2026).
// Read from https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13808 on 30 December 2026. Not legal advice.
// Amounts are in rupees. Dates are Indian calendar dates, written YYYY-MM-DD.

export const LIMITS = { offline: { each: 500, total: 2000 }, "upi-lite": { each: 1000, total: 5000 } };
const FRAUD_DAYS = 7, DEVICE_DAYS = 7, IDLE_MONTHS = 3, QR_BAN = "2020-10-22";

const DAY = 864e5, day = (d) => Date.parse(d) / DAY;
const isDate = (d) => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const addMonths = (d, n) => { // 30 November plus three months is the last day of February
  const [y, m, date] = d.split("-").map(Number), last = new Date(Date.UTC(y, m + n, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(date, last))).toISOString().slice(0, 10);
};
// What each fact must look like. "date or none" means the event may not have happened, given as null.
const KINDS = {
  "rupees": (v) => Number.isFinite(v) && v >= 0,
  "number": Number.isFinite,
  "yes or no": (v) => typeof v === "boolean",
  "text": (v) => typeof v === "string" && v.trim() !== "",
  "date": isDate,
  "date or none": (v) => v === null || isDate(v),
  "offline or upi-lite": (v) => Object.hasOwn(LIMITS, v),
};
// On time if done within n days of the start. The start day itself is day zero. Not done yet is fine until the days run out.
const within = (start, done, today, n) => day(done ?? today) - day(start) <= n;

const lite = { instrument: "upi-lite" }, card = { instrument: "offline" };
const fraud = { customerReported: "2027-01-01", detected: "2027-01-03", sentToRbi: null, today: "2027-01-08" };
const device = { today: "2027-01-31" };
const line = { lender: "scheduled commercial bank", borrowerIsIndividual: true, consent: true };

export const RULES = [
  // Can stop a payment before it goes through
  { id: "face-to-face", para: "6.1(b)", when: "before", rule: "Offline payments are made face to face only.",
    needs: { instrument: "offline or upi-lite", faceToFace: "yes or no" },
    applies: (f) => f.instrument !== "upi-lite", // footnote 1 limits how far UPI Lite counts as offline: my reading, explained on the page
    check: (f) => f.faceToFace, pass: [{ ...card, faceToFace: true }], fail: [{ ...card, faceToFace: false }] },
  { id: "consent", para: "6.1(d)", when: "before", rule: "The customer has clearly agreed to turn on offline payments.",
    needs: { consent: "yes or no" }, check: (f) => f.consent, pass: [{ consent: true }], fail: [{ consent: false }] },
  { id: "each-payment", para: "6.1(e)", when: "before", rule: "An offline payment is ₹500 at most, or ₹1,000 on UPI Lite.",
    needs: { instrument: "offline or upi-lite", amount: "rupees" }, check: (f) => f.amount <= LIMITS[f.instrument].each,
    pass: [{ ...card, amount: 500 }, { ...lite, amount: 1000 }], fail: [{ ...card, amount: 500.01 }, { ...lite, amount: 1001 }] },
  { id: "total", para: "6.1(e)", when: "before", rule: "Offline payments since the last top-up total ₹2,000 at most, or ₹5,000 on UPI Lite.",
    needs: { instrument: "offline or upi-lite", amount: "rupees", used: "rupees" }, check: (f) => f.used + f.amount <= LIMITS[f.instrument].total,
    pass: [{ ...card, used: 1600, amount: 400 }, { ...lite, used: 4000, amount: 1000 }], fail: [{ ...card, used: 1600, amount: 401 }, { ...lite, used: 4500, amount: 501 }] },
  { id: "top-up", para: "6.1(e)", when: "before", rule: "The used limit is topped up only online, with an extra security check.",
    needs: { online: "yes or no", extraCheck: "yes or no" }, check: (f) => f.online && f.extraCheck,
    pass: [{ online: true, extraCheck: true }], fail: [{ online: true, extraCheck: false }, { online: false, extraCheck: true }] },
  { id: "idle-operator", para: "9.2", when: "before", rule: "An Aadhaar payment operator idle for three months is verified again before the next transaction.",
    needs: { lastTransaction: "date", lastVerified: "date", today: "date" },
    check: (f) => { const idle = addMonths(f.lastTransaction, IDLE_MONTHS); return day(f.today) < day(idle) || day(f.lastVerified) >= day(idle); },
    pass: [{ lastTransaction: "2026-11-30", lastVerified: "2025-01-01", today: "2027-02-27" }, { lastTransaction: "2026-06-01", lastVerified: "2026-12-20", today: "2026-12-24" }],
    fail: [{ lastTransaction: "2026-11-30", lastVerified: "2025-01-01", today: "2027-02-28" }, { lastTransaction: "2026-06-01", lastVerified: "2026-07-01", today: "2026-12-24" }] },
  { id: "credit-line", para: "11.1", when: "before", rule: "A credit line used on UPI comes from a scheduled commercial bank (not a payments bank or regional rural bank), goes to an individual, and has their consent.",
    needs: { lender: "text", borrowerIsIndividual: "yes or no", consent: "yes or no" },
    check: (f) => f.lender === "scheduled commercial bank" && f.borrowerIsIndividual && f.consent,
    pass: [line], fail: [{ ...line, lender: "payments bank" }, { ...line, borrowerIsIndividual: false }, { ...line, consent: false }] },

  // Can be checked from records
  { id: "new-qr", para: "4.1(b)", when: "records", rule: "No payment operator launches a new QR code of its own. UPI QR and Bharat QR are the shared ones.",
    needs: { qrType: "text", launched: "date" }, check: (f) => ["UPI QR", "Bharat QR"].includes(f.qrType) || day(f.launched) < day(QR_BAN),
    pass: [{ qrType: "UPI QR", launched: "2027-01-01" }, { qrType: "own", launched: "2020-10-21" }], fail: [{ qrType: "own", launched: "2020-10-22" }] },
  { id: "location", para: "5.2", when: "records", rule: "Every payment device and QR code has its map location on file.",
    needs: { latitude: "number", longitude: "number" }, check: (f) => f.latitude >= 6 && f.latitude <= 38 && f.longitude >= 68 && f.longitude <= 98,
    pass: [{ latitude: 26.84, longitude: 75.56 }], fail: [{ latitude: 0, longitude: 0 }, { latitude: 75.56, longitude: 26.84 }] },
  { id: "new-device", para: "5.5(a)(ii)", when: "records", rule: "A new payment device or QR code is reported to RBI within seven days of going live.",
    needs: { wentLive: "date", sentToRbi: "date or none", today: "date" }, check: (f) => within(f.wentLive, f.sentToRbi, f.today, DEVICE_DAYS),
    pass: [{ ...device, wentLive: "2027-01-10", sentToRbi: "2027-01-17" }], fail: [{ ...device, wentLive: "2027-01-10", sentToRbi: "2027-01-18" }, { ...device, wentLive: "2027-01-10", sentToRbi: null }] },
  { id: "changed-device", para: "5.5(a)(iii)", when: "records", rule: "A change to one is reported within seven days.",
    needs: { changed: "date", sentToRbi: "date or none", today: "date" }, check: (f) => within(f.changed, f.sentToRbi, f.today, DEVICE_DAYS),
    pass: [{ ...device, changed: "2027-01-24", sentToRbi: null }], fail: [{ ...device, changed: "2027-01-23", sentToRbi: null }] },
  { id: "fraud-reporter", para: "8.2(b)", when: "records", rule: "A fraud is reported by whoever issued the card, wallet or account used in it.",
    needs: { issuer: "text", reportedBy: "text" }, check: (f) => f.issuer === f.reportedBy,
    pass: [{ issuer: "Bank A", reportedBy: "Bank A" }], fail: [{ issuer: "Bank A", reportedBy: "Bank B" }] },
  { id: "fraud-validated", para: "8.2(c)", when: "records", rule: "The issuer checks the customer's report against its own systems before sending it to RBI.",
    needs: { validated: "date or none", sentToRbi: "date" }, check: (f) => f.validated !== null && day(f.validated) <= day(f.sentToRbi),
    pass: [{ validated: "2027-01-04", sentToRbi: "2027-01-05" }], fail: [{ validated: null, sentToRbi: "2027-01-05" }, { validated: "2027-01-06", sentToRbi: "2027-01-05" }] },
  { id: "fraud-clock", para: "8.2(d)", when: "records", rule: "A fraud reaches RBI's fraud registry within seven days of the customer reporting it or the firm spotting it.",
    needs: { customerReported: "date or none", detected: "date or none", sentToRbi: "date or none", today: "date" },
    // with both dates, the earlier one starts the clock: my reading, explained on the page
    check: (f) => { const start = [f.customerReported, f.detected].filter(Boolean).sort()[0]; return start === undefined ? null : within(start, f.sentToRbi, f.today, FRAUD_DAYS); },
    pass: [fraud, { ...fraud, sentToRbi: "2027-01-08", today: "2027-03-01" }], fail: [{ ...fraud, today: "2027-01-09" }, { ...fraud, customerReported: null, sentToRbi: "2027-01-11", today: "2027-03-01" }] },
  { id: "new-operator", para: "9.1", when: "records", rule: "An Aadhaar payment operator is verified before being signed up.",
    needs: { verified: "date or none", signedUp: "date" }, check: (f) => f.verified !== null && day(f.verified) <= day(f.signedUp),
    pass: [{ verified: "2027-01-02", signedUp: "2027-01-05" }], fail: [{ verified: null, signedUp: "2027-01-05" }, { verified: "2027-01-06", signedUp: "2027-01-05" }] },
];

// "pass", "fail", "skip" when the rule doesn't cover this case, or "unknown" when a fact is missing or malformed. Never a silent pass.
export function test(rule, facts) {
  const missing = Object.keys(rule.needs).filter((k) => !KINDS[rule.needs[k]](facts[k]));
  if (rule.applies && facts.instrument && !rule.applies(facts)) return { result: "skip", missing: [] };
  if (missing.length) return { result: "unknown", missing };
  const ok = rule.check(facts);
  return { result: ok === null ? "unknown" : ok ? "pass" : "fail", missing: [] };
}

// Same three answers as Vanguard's risk engine: block on any broken rule, hold for review if a fact is missing.
export function decide(facts, ids) {
  const results = ids.map((id) => ({ rule: RULES.find((r) => r.id === id), ...test(RULES.find((r) => r.id === id), facts) }));
  const has = (x) => results.some((r) => r.result === x);
  return { decision: has("fail") ? "BLOCK" : has("unknown") ? "REVIEW" : "ALLOW", results };
}

// Duties the text leaves too open for a pass or fail
export const VAGUE = [
  ["5.4(a)", "Keep a register of merchants and payment devices", "The list of details ends in \"etc.\""],
  ["5.5(a)(i)", "Report all existing payment devices", "RBI hasn't announced the date yet"],
  ["5.5(b)", "Send the reports as two files", "Needs the template in Appendix 1, which I haven't read"],
  ["6.1(f)", "Tell customers about offline payments", "\"As soon as\" details arrive, with no time limit"],
  ["9.1", "Keep Aadhaar operators' verification up to date", "No interval given here"],
  ["9.4", "Review the operating limits set for operators", "\"Periodic\", with no interval"],
  ["12.1", "Tell customers about money arriving from abroad", "\"Immediately\", with no time limit"],
  ["12.2", "Match incoming foreign payments to the bank's account", "One hour, but only \"normally\""],
  ["12.3", "Credit money from abroad the same business day", "Banks need only \"endeavour\" to do it"],
];
// Duties that need a person, a contract or another rulebook
export const JUDGEMENT = [
  ["5.6(a)", "Keep device and merchant data accurate", "Someone has to compare it with the real shop"],
  ["5.6(b)", "Have measures in place to report on time", "Judging a process"],
  ["6.1(g)", "The shop's bank carries losses from security faults at the shop", "Someone has to decide what caused the loss"],
  ["6.1(h)", "Follow RBI's rules on customer liability", "Set out in other directions"],
  ["6.1(i)", "Let customers go to the RBI Ombudsman", "A right, not an event"],
  ["7.1", "Review devices for people with disabilities", "Needs testing with people"],
  ["7.2", "Follow the 2025 Supreme Court judgment on access", "Legal judgement"],
  ["8.1", "Report fraud through RBI's DAKSH system", "Needs confirmation from DAKSH"],
  ["8.2(a)", "Report every fraud, including failed attempts", "Software can't list the frauds nobody noticed"],
  ["9.3", "Monitor Aadhaar operators by risk", "Each bank sets its own limits"],
  ["9.5", "Use system connections only for Aadhaar payments", "Needs a technical audit"],
  ["10.1", "Let wallets, cards and UPI link to FASTag", "A feature to offer, not a payment to check"],
  ["10.2", "Resolve failed toll payments on time", "The times are in other directions"],
  ["10.4", "NPCI helps banks that ask to link", "Applies to NPCI's conduct"],
  ["13.1", "No exclusive deals with money transfer agents", "Someone has to read the contract"],
  ["13.2", "No exclusive deals with their sub-agents", "Someone has to read the contract"],
  ["13.4", "No exclusivity clause in old or new agreements", "Someone has to read the contract"],
];
// Permissions, background, and RBI's own jobs: nothing for a firm to break
export const NO_DUTY = ["4.1(a)", "4.1(c)", "4.1(d)", "5.1", "5.3", "5.5(c)", "5.6(c)", "6.1(a)", "6.1(c)", "6.1(j)", "8.2(e)", "10.3", "11.2", "12.4", "12.5", "13.3"];
