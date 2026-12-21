# Issues: what to file, and how large

This page sizes the issues a loop works. Work of another kind ([`goals.md`](goals.md)) follows the same tests with one
change: in place of a loop, the size is one result that one person or agent finishes and someone else can check.

An issue is worked by a loop: a sandbox, a full gate run, a review and often a deploy, whatever its size. On
2026-12-16 one workspace's 61 open issues were read one by one. 21 were too small for a loop of their own, most of
them single findings a review had left behind, each filed apart. They cost a day of sorting and merging, and the few
issues that mattered were lost among them. File fewer issues, each worth a loop.

## Before you file
Take the first of these that fits:
1. **Fix it now.** A finding in the code the current round or change already touches goes into that round: reject with
   it, or fix it in the same change. A wrong sentence, a missing test of the change or a rename is never an issue.
2. **Add it to an open issue.** Search first: `list_issues` with `q`, and the open issues of the same repository and
   code path. When one covers the same code, the same feature or the same deploy, add the finding there with
   `update_issue` (its description) or `write_comment`.
3. **Leave it out.** A defect nobody has seen happen, that no person using or running the product could meet, with a
   small effect and a way around it, is a line in the review or the retrospective. Say there what would make it worth
   an issue. A defect a person could meet is never left only there: see "A small defect already on main".
4. **File one issue** when it passes the test below.

## The size of one issue
File it only when every answer is yes:
- A person who uses or runs the product would notice that it is done. "Clean up X" and "align the wording of Y" are
  parts of an issue, not issues.
- It is worth its own loop: the change is larger than the gates, the review and the deploy it costs.
- It can be finished and checked by itself, in one to three rounds that a review can still read.
- It says when it is done, in conditions a gate or a person can check.

Too large is wrong too: work that needs more rounds than that is split by what a person gets from each part, never
by layer, file or repository step.

## Findings a review leaves
- All the findings one review leaves for later are one issue, a list ordered by harm, never one issue per finding.
  Put it in the project of the issue whose evolution was reviewed.
- Findings about the same feature from several reviews go into the same issue. Look for it before filing.
- An issue for later work names what it follows with `link_issue` (`follows`).

## A small defect already on main
A defect found on main that is too small for a loop of its own still gets fixed through an evolution, never by hand on
main (the rule in the skill's "Rules"). It goes where a loop is already going:
1. Add it to an open issue of the same repository (`update_issue` or `write_comment`). When that issue's evolution has
   not started, the evolution fixes it with the rest.
2. When no such issue is open, make one issue that gathers the small defects of that repository, and open an
   evolution on it. The next small defect of the repository goes into it, or into a new one when it has started.

Do not leave a defect a person could meet only in a comment or a report: it is lost the day the round ends.

## A plan in slices
Do not file a spec's slices ahead of time. The spec lists them; file the next one when it is about to start. Slices
filed together on 2026-11-30 were still open two weeks later, written against a design that had since changed. What a
project needs beyond one spec is kept the same way, as the steps of its plan ([`goals.md`](goals.md)).

## Writing it
- The title says what will be true for a person when it is done, not the function that changes.
- The `brief`'s `why` carries evidence: what happened, when, how often. Say so when it was only read in the code.
- The priority follows the harm seen. A defect that has not happened is `low`, unless it loses data, crosses a
  security boundary or blocks a landing.
- The `project` is the one whose line it moves, and the `why` names the line. Set it, and the `assignee`, in the
  `create_issue` call itself, after you searched `list_projects`. When no project fits, make one under the initiative
  it serves first ([`goals.md`](goals.md)) only for an outcome the person asked for. For a finding or review issue
  nobody asked a goal for, propose the project and wait for agreement, or file it with no project and say why. When
  no initiative fits either, ask the person: making an initiative is theirs unless they stated the direction
  ([`goals.md`](goals.md)). An issue that is whole by itself, or a finding filed while its project waits for
  agreement, has none, and you say why.
- The `assignee` is the person who will work it. Assign yourself only an issue you take up now; one filed for later
  goes to whoever will work it, or has none, and you say so in the call. Never default to your own id from `get_me`.
- The description lists the parts in order and ends with the conditions that mean it is done.

## Merging small issues
1. Choose the issue that stays: the one with the largest part, or a new one when none covers the others. It is in
   the project of the issues it takes in; when they are in different projects, choose the one whose line the whole
   moves and say so in the `because` of each `cancel_issue`.
2. Check each part against the code as it is now and leave out what is already done. Move the rest over with enough
   text that nobody needs the old issue.
3. `cancel_issue` each old one, its `because` naming the issue and the part it became. Prefer it to `delete_issue`,
   which removes the issue and its history for good.

## Keeping the list true
- Work that changes no repository (research, writing, work done outside), or that the owner had put in by hand (the
  exceptions in the skill's "Rules"), is closed the same day with `resolve_issue`; a landing inside a loop closes its
  issue once the retrospective is recorded.
- When a design changes, read the open issues written against the old one. Rewrite what is still needed and cancel
  the rest with the reason.
- An issue that waits on a person's decision says which decision in its first lines.
