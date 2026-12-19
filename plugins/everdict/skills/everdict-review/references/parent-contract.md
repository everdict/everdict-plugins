# Reading a parent issue's contract

A change across repositories is a parent issue and one child issue per repository ([`everdict`](../../everdict/SKILL.md),
step 1; each child has its own evolution). The parent holds the goal, the cause, the contract between the
repositories and the deploy order. The parent is not reviewed. Each child is, and its review reads the parent.

## When the issue has a `parent`
1. `get_issue` on the issue shows its `parent` and what it is `blockedBy`. `get_issue` the parent, and read its
   contract before the child's diff. `get_issue` the siblings it names too, only for the part of the contract that
   touches this repository's side.
2. Take from the contract what this child must do, and what it may assume of the others:
   - what it **provides**: the route's path, method, body and refusals; the field and its type and meaning; the
     message and when it is sent;
   - what it **relies on**: what a writer it reads must already provide, and in what order the repositories deploy;
   - what must stay true while the other side has not deployed: an old reader meeting a new writer, a new reader
     meeting old rows.
3. Review the child as in stage 1: first against its own issue, then its side of the contract. Compare the names,
   types and refusals in the code with the contract, one by one. A mismatch is a `plan-missed`, or a `contract`
   critical when a reader or writer deployed in the stated order would fail.
4. Check the deploy order the contract states against the change: a child that needs the other side to have deployed
   first and does not tolerate its absence, or one that stops tolerating the old shape before every reader has moved.

## What is not the child's finding
- A contract that is unclear, incomplete or wrong. It is the parent's cause and design, which the review does not
  evaluate. Do not write a finding against the child for following it. When the child's code and the contract
  disagree and the contract is plainly the stale side, write a `minor` and say in `why` which line is stale; it is not
  a `contract` critical.
- A sibling's code. Review the siblings when their own issues are resolved.
- A parent with no contract written. Review the child against its own issue, and say in a finding's `why` that
  the parent named none.

## Stage 2 and the parent
When a child's review finds a harness gap about the contract itself (a contract was written where a delegate would not
find it, or the child's brief did not repeat its part), `repository` is the repository whose child it is, and the gap's
`proposal` says what the brief must carry.
