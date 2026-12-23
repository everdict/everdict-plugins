# REVIEW.json

The review's one result, a file named `REVIEW.json` at the root of your working directory. Everdict reads it as it
is, so it is exactly this shape.

## The shape
```
{ "stage1": { "outcome": "pass" | "problems",
              "findings": [{ "file", "line", "kind": "plan-missed"|"quality"|"structure"|"test"|"edge-case"|"shortcut",
                             "severity": "critical"|"major"|"minor", "criticalReason"?: "security"|"data-loss"|"contract"|"wont-start",
                             "what", "why", "fix" }] },
  "stage2": null | { "harnessGaps": [{ "repository", "harnessFile", "kind": "missing-rule"|"stale-skill"|"hard-to-find-doc"|"conflicting-rules"|"unchecked-rule",
                                        "evidence": ["<run id>#<step>", round question numbers], "proposal" }],
                     "plainMistakes": [finding numbers],
                     "noGapWhy"?: why harnessGaps is empty } }
```
- `stage2` is there only when `stage1.outcome` is `problems`. On `pass` it is `null`.
- Every name and every value of a kind or severity is exactly as written, in lower case. Any other word is an
  unreadable file.

## The fields
- `file` and `line`: the repository-relative path and the one-based line of the problem, as the landed code has it.
  `line` is a number, or `null` when the problem is the whole file. A finding may also carry `repository`, the landed
  repository it is in as the task names it; leave it out when the task names one repository only.
- `criticalReason`: only with `severity` `critical`, and always there. The four reasons and what each needs:
  [`findings.md`](findings.md).
- `what`, `why`, `fix`, `proposal`, `noGapWhy`: strings, in the person's language, a few sentences each.
- `harnessGaps[].repository`: the repository whose harness changes; `harnessFile`: the file in it.
- `evidence`: an array of strings, the steps of the traces (`<run id>#<step>`) and the round question numbers that show
  the gap ([`harness-gaps.md`](harness-gaps.md)).
- `noGapWhy`: there when `harnessGaps` is empty, and says why no change of the harness is proposed, a trace that was
  cut or missing included. Leave it out when there is a gap.
- `plainMistakes`: an array of numbers, each the position of a finding in `stage1.findings`, counted from 1. A finding
  that has a gap stays out of this list even if it is also a mistake ([`harness-gaps.md`](harness-gaps.md)). A
  `harnessGaps` entry names no finding, so a finding missing from this list may or may not have a gap.
- Use only the fields above, and write nothing outside the one JSON object.

## Size
The reader keeps at most 50 findings and 4000 characters of each text field, and cuts what is longer. Write the
50 that weigh most, in order of harm, and keep each field to what matters. A file it cannot read as JSON fails the
review, and the review is run again (twice at most): run `scripts/check-review-json.mjs` on the file before you finish
([`SKILL.md`](../SKILL.md) says how). It checks the values, not only that the file parses, and both examples below pass it.

## Example 1: nothing found
```json
{
  "stage1": { "outcome": "pass", "findings": [] },
  "stage2": null
}
```

## Example 2: problems, with a gap found
A change that added a route, whose parent issue's contract says the refusal for a missing item is `404` with the code
`item-unknown`.
```json
{
  "stage1": {
    "outcome": "problems",
    "findings": [
      {
        "file": "src/routes/items.ts",
        "line": 58,
        "kind": "plan-missed",
        "severity": "critical",
        "criticalReason": "contract",
        "what": "The route answers 400 with the code item-missing when the item does not exist.",
        "why": "The parent issue's contract says 404 and item-unknown. The reader in the other repository maps only that pair to its 'gone' screen, so every missing item shows a generic error once this deploys.",
        "fix": "Answer 404 with item-unknown, and test the refusal."
      },
      {
        "file": "src/items/store.ts",
        "line": 112,
        "kind": "edge-case",
        "severity": "major",
        "what": "list() builds its page cursor from the last row's created_at only.",
        "why": "Two items created in the same millisecond can fall on a page boundary, and the second is skipped.",
        "fix": "Order and cut the cursor by created_at and id together."
      },
      {
        "file": "src/items/store.test.ts",
        "line": 40,
        "kind": "test",
        "severity": "minor",
        "what": "The pagination test uses three items with distinct timestamps.",
        "why": "It cannot fail on the cursor problem above.",
        "fix": "Add a case with equal timestamps across a page boundary."
      }
    ]
  },
  "stage2": {
    "harnessGaps": [
      {
        "repository": "everdict-items",
        "harnessFile": "CLAUDE.md",
        "kind": "missing-rule",
        "evidence": ["5b1f0c1e-7a52-4a55-9c0e-2f9c01d4e7aa#41", "round question 2"],
        "proposal": "Add: 'A route's refusals are the codes in the parent issue's contract; an unknown id is 404 with <thing>-unknown.' The delegate asked which status to use for a missing item, and its report chose 400 with no source."
      }
    ],
    "plainMistakes": [2, 3]
  }
}
```
