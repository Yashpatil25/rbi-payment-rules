# rbi-payment-rules

The testable parts of RBI's Payment Systems (Miscellaneous) Directions, 2026 (RBI/DPSS/2026-27/485), as code. See it here: https://yashpatil25.github.io/rbi-payment-rules/

- `docs/rules.mjs`: 15 checks, each with its paragraph number, the facts it needs, and passing and failing cases. It also lists the duties that can't be checked, and why.
- `docs/index.html`: the page. It runs the same file.
- `test.mjs`: runs every case, checks that a missing fact never passes, and checks that every provision in paragraphs 4 to 13 has been sorted. Run `node test.mjs`.

Source: [RBI's own text](https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13808), read on 30 December 2026. The two appendices are not covered. Not legal advice.
