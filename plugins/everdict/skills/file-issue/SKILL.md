---
name: file-issue
description: Use right before creating an issue in Everdict, every time, to settle its project and assignee. Load it just before `create_issue`, `file_product_issue`, a script that files issues or a direct `POST /issues`, even when the `everdict` skill is already loaded and even when this skill was loaded earlier in the session. That includes follow-up issues, issues for review findings and child issues. Not for reading, updating, commenting on or closing an issue.
---

# File an issue

Load it every time, just before the issue is created, even when the `everdict` skill is already loaded. The same holds
for an issue a script files and for a direct `POST /issues`. Go through the steps in order.

## 1. Is it an issue, and is it new?
Each issue costs a whole loop. Read [`issues.md`](../everdict/references/issues.md) and take the first that fits: fix
the finding in the change at hand, add it to an open issue on the same code (`list_issues` with `q`), leave it as a
line in the review, or file it.

## 2. Project
Search `list_projects` (planned and in_progress, `q` with a word of the outcome) and read the candidates before you say
none fits: two goals for one outcome is the mistake to avoid.

A follow-up, a review's findings or a child issue starts from the project of the issue it comes from (`get_issue`).
Findings a review leaves go in the project of the issue whose evolution was reviewed. When that issue has no project,
do not copy the blank: search as above.

When no project fits:
- for an outcome the person asked for, make one under the initiative it serves (`create_project`,
  [`goals.md`](../everdict/references/goals.md)) before the issue, never after;
- for a finding or review issue nobody asked a goal for, propose the project and wait for agreement, or file the issue
  with no project and say why;
- when no initiative fits either, ask the person: making an initiative is theirs unless they stated the direction.

## 3. Assignee
The `assignee` is the person who will work it. Assign yourself (your id from `get_me`) only an issue you take up now.
An issue filed for later, review findings left for later among them, goes to the person who will work it, or has no
assignee. Never default to your own id: it marks the issue as held by someone who will not work it.

An issue left with no project or no assignee says why in the brief's `why`. An issue made with a blank and no word
about it is the mistake this skill is for: on 2026-12-19 a supervisor's issues had no project, assignee or initiative.

## 4. The line it moves
Give the project's line the issue moves as `doneWhen` (the line's id, from `get_project`) and name it in the brief's
`why`: a round's delegate is given the issue, never the project. An unknown id is a 400, and a stale answer means the
line was reworded. Leave `doneWhen` empty only for work whole by itself, and say "no line" and why in `why`; a finding
filed while its project waits says that there.

## 5. Create
Send `project`, `assignee` and `doneWhen` (and `milestone`, where the project has one for it) in the call that creates
the issue, not in a later update: `create_issue`, or `file_product_issue` for a finding anchored to a product. Give the
`brief`, the owner's words as `requestSource` where the call takes one, and write it in the person's `locale`
(`get_profile`).

A script that files several issues writes `project` and `assignee` for each one. Do not reuse the project of an
earlier script without checking that it fits these issues.

## 6. Check the answer
Read `projectId` and `assignee` in what came back (under `issue` for `file_product_issue`), for every issue a script
filed too. One that is not what you settled is corrected with `update_issue` and a `reason`. Then `link_issue` to what
the issue came from, its `note` saying how: "found while deploying X", "seeded from X's round 1", "merged in from X".
