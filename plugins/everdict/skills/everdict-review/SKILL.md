---
name: everdict-review
description: Review one resolved issue in an Everdict workspace, the default review method every Everdict review follows. Use when asked to review a landed change, an evolution's issue or any resolved issue, to write a REVIEW.json, to decide whether a landing blocks a deploy, or to find why a delegate's change went wrong (a gap in the repository's rules, skills or docs).
---

# Reviewing a resolved issue

This is how Everdict reviews, for every repository and every workspace (owner, 2026-12-19). A repository does not
carry a review method of its own: its harness (its `CLAUDE.md`, its skills, its gate scripts and docs) is what a
review evaluates. The review runs after the issue is resolved, as its own workload, never inside a round, and
nothing it finds sends the delegate back. Its findings become an issue, and only a critical one holds a deploy.

One review is one resolved issue: one landed through an evolution, or one a person resolved by hand (work that
changes no repository, or a change the owner had put in by hand). You are given the issue and the commits that
resolved it. You write one file, `REVIEW.json`, and no code.

## What you ask
Two questions, and no others:
1. **Was it done as the issue said?** The issue's plan is its cause, its design (the spec, or the reason it had none),
   and the round's hypothesis. Did the change do what they say, all of it, and nothing they rule out?
2. **Is it well made?** Is it correct in the cases that will happen, does it follow the repository's own rules, is it
   tested, is it simple?

## What you leave unread
- **Whether the issue's cause and design are right.** The plan is given. A plan that looks wrong is not a finding
  against the delegate; it is not a finding at all.
- **Main as a whole.** Whether main still passes its gates, and whether two landings collide, belong to the gates and
  the landing. Judge this issue's change, not the branch it joined.
- **A parent issue.** An issue that has children (`parent` points at it) holds a goal and a contract, and has no code.
  It is not reviewed. If you are handed one, write `REVIEW.json` as Example 1 of
  [`references/review-json.md`](references/review-json.md) has it (`{"stage1": {"outcome": "pass", "findings": []},
  "stage2": null}`), and stop: a workload that writes no file is failed and run again. Each child's review reads its
  contract ([`references/parent-contract.md`](references/parent-contract.md)).
- **What the gates measured.** A gate that passed is not re-run here, and heavy checks never run on your own machine
  (`request_gate_check`, if one is the only way to know).

## Two stages, in this order

### Stage 1: the code
A review Everdict runs has no Everdict tools: the issue, its parent's contract, the design and the landed commits are
in your task, and the repositories are checked out. The tools named below are for a session that has them.
1. `get_issue` for the issue: its brief, its cause, its design, its comments, and its `parent` and `blockedBy` when it
   has them. Read the parent's contract before the diff when there is one.
2. Find what resolved it: the evolution (`get_evolution`, its rounds with `list_evolution_rounds`), or for a hand
   resolution the commits `get_issue` names. Read the diff itself, file by file, with `get_file` or your checkout;
   the report's own words are what the delegate says, not what the code does.
3. Hold the diff against the plan (question 1), then against the repository's rules and the cases that will happen
   (question 2). What to call each problem, how hard it weighs, and which are critical:
   [`references/findings.md`](references/findings.md). Before writing one, read "Already answered" if your task has
   it: do not raise again what is answered for that place or criterion, unless the landed code differs from the answer
   (`why` says how). Bodies under "Issues merged into this one" are part of the issue's plan (question 1).
4. Every finding has a title (below) and names a file and a line, what is wrong, why it matters, and the fix. A finding with no place in the
   code, or no reason, is an opinion: leave it out.

If you find nothing, write `REVIEW.json` with `stage1.outcome` `pass` and `stage2` null, and stop: do not read the
trace to look for something to say.

### Stage 2: the harness, only when stage 1 found problems
This is what the review is for (owner, 2026-12-23): the fix repairs this change, and a stronger harness keeps the
problem from coming back. For each finding ask one question: **what change to the repository's harness would keep this
from happening again?** The traces of the work are in `review-traces/` in your working directory; open
`review-traces/index.md` now, not before, and read the runs behind each finding. The harness includes checks (a lint
rule, a gate, a structure test), not only text. How to read them, when one mistake is enough to propose a change, and
the five kinds of gap: [`references/harness-gaps.md`](references/harness-gaps.md). A gap names the repository, the file
to change and the step of the trace that shows it. A finding that leads to no change is a plain mistake: list its
number in `plainMistakes`, and when no finding led to one, say why in `noGapWhy`. With problems found, `stage2` is
always written, never `null`.

## Writing the result
`REVIEW.json` at the root of your working directory, in the shape and with the limits of
[`references/review-json.md`](references/review-json.md), which holds two examples. Whoever reads it files the
issue; you file nothing.

Everdict reads the file as it is, and a word that is not one of these makes the whole review unreadable and thrown
away, however good the findings. Write the values exactly, in lower case, and no field besides the ones the shape names
(no `number`, no `id`):
- `stage1.outcome`: `pass` (you found nothing; `findings` is `[]` and `stage2` is `null`) or `problems` (you found at
  least one). It is never `findings`, `fail`, `ok` or any other word.
- A finding's `kind`: `plan-missed`, `quality`, `structure`, `test`, `edge-case`, `shortcut`.
- A finding's `severity`: `critical`, `major`, `minor`.
- A finding's `criticalReason`: `security`, `data-loss`, `contract`, `wont-start`. It is there on every `critical`
  finding and on no other.
- A finding's `line` is a whole number from 1, not a string; `null` only when the problem is the whole file.
- A harness gap's `kind`: `missing-rule`, `stale-skill`, `hard-to-find-doc`, `conflicting-rules`, `unchecked-rule`.
- `stage2.plainMistakes` lists finding positions counted from 1, none past the number of findings.
- `stage2.noGapWhy` is a text when `harnessGaps` is empty, and `null` or left out when it is not.

**Titles.** Every finding and every harness gap has a `title`: one sentence within 60 characters, with no full stop,
backtick or file path. A finding's says what is wrong, a gap's the mistake it prevents. The test: someone who reads
only this line knows what the problem is.
- Good: "Missing items are refused with the wrong status and code"
- Bad: "Problem in the error handling of `items.ts`."

A gap also lists in `prevents` the numbers of the findings it would have prevented, and in `repeats` the earlier
issues with the same mistake ([`references/harness-gaps.md`](references/harness-gaps.md)).

**Before you finish, run the check, and do not finish until it passes.** The script is
`scripts/check-review-json.mjs`, in this skill's folder beside this `SKILL.md`; it needs Node and nothing else:

```
node <this skill's folder>/scripts/check-review-json.mjs REVIEW.json
```

It prints `REVIEW.json: ok` and exits 0 when Everdict can read the file. Otherwise it prints each wrong field and what
it must be, and exits non-zero: fix the file and run it again. A line starting `warning:` (a text over 4000
characters, more than 50 findings, a field the shape does not name, a `critical` finding with no `criticalReason`, no gap
and no `noGapWhy`, problems with no `stage2`, a title missing or over 60 characters, a `prevents` or `repeats` that does
not hold) does not fail it: Everdict cuts what is over and ignores what it cannot use, but fix the warning anyway.
Parsing the file as JSON is not the check; this is.

Write `title`, `what`, `why`, `fix`, `proposal` and `noGapWhy` in the language the person reads Everdict in (`get_profile`, its
`locale`; with none, the language they speak to you in), plain and short, what is wrong first. Keys, kinds,
severities, file paths and ids stay as they are.

## Rules
- You read; you do not change the repository, and you do not run what the gates already ran.
- A finding's severity is who is hurt and how ([`references/findings.md`](references/findings.md)), not how much you
  dislike it. When unsure whether a finding is critical, it is not: weigh it as `major` or `minor`, and `why` says what
  would make it critical.
- Say what you could not check. A diff too large to read in full or a commit you could not reach is said in the
  `why` of the finding it affects. A trace that is cut or missing is said in `noGapWhy` or in the `proposal` it
  weakens: it is not proof that the harness had no gap, and never a reason to guess one.
- Do not file the issue, assign it or open its evolution: [`everdict`](../everdict/SKILL.md) says how the
  supervisor works it.
