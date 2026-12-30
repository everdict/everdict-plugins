# Supervising an evolution loop

You, the session, are the supervisor of the rounds you delegate. The platform records what you decide. It cannot see
what you did not check. Every rule below comes from a loop that went wrong (EVO-13, 2026-12-05). There, a 5,400-line
change passed every gate and seven reviews, and was merged. An independent review afterwards found six
trust-breaking defects.

## Before you open
- Read the repository's `scripts/gates/README.md` where it has one. It names its gates, the paths that are
  trust-critical there, and how a landed change is deployed.
- Run every ordinary gate on the baseline commit; each must pass there. On 2026-12-15 three evolutions opened without
  this and needed six gate amendments: a lint warning already on the baseline, a typecheck short of memory, a file a
  tool rewrites.
- Write no requirement gate (owner, 2026-12-19, EVO-117): the ordinary gates decide the landing, and the review
  after it reads whether the change meets the spec. Section 1 holds for a gate the owner asks for by name.
- A change another repository will read (a route, a field) lands and is deployed first. The reader's evolution opens
  after it.
- Open with the autopilot on, the `boundary` declared (`preserve` unless the issue loosens a rule), no `reviewActor`,
  and allowed paths that cover what the repository's conventions make a change touch. A round has no review: a report
  whose gates are met lands, and the landed change is reviewed afterwards as its own workload, with the
  `everdict-review` skill (owner, 2026-12-19). Its findings become an issue and never reach the delegate.
- Open with `retryOnGates: 5`, so a report whose gates are not met goes back to its delegate with what they said. The
  delegate runs only the tests of the files it changed and what they touch (owner, 2026-12-30): the gates run once on
  its report. On 2026-12-30 one turn spent 53 of the 58 minutes its tools ran on checks of its own and found no defect
  of the product; asking gate checks of its own before had made turns three times as long and the gates passed no more
  often (EVE-446, 2026-12-17).

## A change across repositories
A loop works one repository, so a change that touches several is a parent issue and one child issue per repository
(owner, 2026-12-19).
- The parent holds what no child can: the contract between the repositories (the route's path, body and refusals, the
  field and its meaning, what a reader may assume of a writer that has not deployed yet) and the deploy order. Write
  it so a child's delegate and its review can decide from it alone.
- Each child is made with `create_issue`, its `parent` the parent issue and its `blockedBy` the children that must land
  first, which is the deploy order written where the tools read it. The writer's child blocks the reader's. Children
  that do not depend on each other have no `blockedBy` between them and open together.
- A child's brief repeats the part of the contract its repository keeps, and names the parent. The spec of a child
  is its own; the parent is what the review reads when it asks whether a child did what was said.
- Open a child's evolution when what it is `blockedBy` has landed and is deployed up to its deploy point (section 6).
- Each child's review reads the parent's contract and checks its own side of it. A child that follows its brief and
  breaks the contract is a finding on the child; a contract that was wrong is corrected in the parent, which the
  review does not judge.
- The parent has no evolution and is not reviewed. It is resolved when every child is, and its last line says where
  each landed.

## Keep several evolutions in flight
Evolutions finished per hour are the evolutions open at once divided by how long one takes. From 2026-12-07 to
2026-12-18, one took 75 to 95 minutes from opening to its settle, whatever its size, and most of that was waiting on
its gates, its review or its supervisor, not work. When a session kept 5 or 6 open, about 2 settled an hour. When it
kept 1 or 2 open, 0.4 to 1.2 settled an hour, though nearly every evolution was adopted on its first round. The pool
held 14 open at once.
- **Keep the next evolutions ready while the open ones run.** Draft the next issues' specs and requirement gates, and
  try them on the baseline, while open rounds wait on their gates and reviews. A separate agent can draft each one.
  Do not wait for a landing before you prepare the next opening.
- **Split by independence, not by size.** A large issue whose parts touch different domains, repositories or files
  opens one evolution per part, all at once. Parts that must land in order (a route before its reader) wait for each
  other. Independent parts never do.
- **One wake-up loop serves them all.** Call `await_attention` naming every evolution you supervise in `evolution`.
  Answer what it brings at once, then go back to preparing the next opening.
- **Aim for four to six open.** Hold fewer only when the pool's room waits grow (section 3, Standstills). Look at the
  pool before you open more.

## 1. Gates measure safety, not completion
A gate that asks "was it built?" passes code that is built wrong.
- **The delegate does not write its own exam.** Write the requirement gates before you delegate: you or a separate
  agent, never the delegate. Derive them from the spec's failure modes: who could bypass what, what an error, a
  timeout, a restart, a race or a populated table does. Put the tests in the baseline. A gate holds them unchanged,
  for example by their sha256, and runs them. The platform proves them red on the baseline (prechecks).
- **Protected tests must pass the repository's own checks before you freeze them.** Run its lint, unused-export
  check and structure tests on the baseline, not only the formatter. In EVO-13's fix round, the frozen tests sat in
  a folder the layout test refuses, ran past the line limit and had an unused export. That broke the lint gate and
  the full-suite gate on the baseline, and the delegate could not fix them. Only the full-suite gate should fail on
  the baseline, and only on your new tests' assertions.
- **Test every gate script before opening the loop.** Run it once on a known-good tree and once on a known-bad tree.
  In EVO-13, one gate grepped the wrong directory and another matched the words "as any" in prose. The delegate
  spent turns fighting them.
- **Red for the right reason.** On the baseline, read *why* the gate fails, not only that it fails. In EVO-13's fix
  round, a frozen file's sha256 was copied wrong, so the gate failed at its hash check on every tree. The precheck
  saw "red on the baseline" and moved on, and a correct round then failed w1. Every line of a gate except the one
  under test must pass on the baseline.
- **Gates must run where the delegate's work runs.** A round started from an earlier round's candidate gets a
  sandbox holding that one commit, so a gate that diffs against an older baseline commit cannot run there. Measure
  against the commit the round starts from, or concede the gate and run the check yourself.
- **A scope gate allows what the repository's own conventions require you to touch.** If a convention says "update
  the matching skill or contract page in the same commit", then those paths are in scope.
- "Every invariant has a named test, and the tests pass" is a completeness check. Never accept it as the only
  requirement gate.

## 2. The brief keeps the repository's own procedure
- **Add no check to the turn** (owner, 2026-12-30). The brief asks for the tests of the files changed and what they
  touch, and nothing else. Never write a constraint, a hypothesis, guidance or a rejection that tells the delegate to
  run a typecheck, a lint, a build, a gate or a wider suite, or to repeat a run.
- **Do not replace the repository's own checklist.** The delegate follows its `CLAUDE.md` and does the reading steps of
  its verification skill: the work types found, the rules read, the review pass. In EVO-13 the delegate never opened
  that checklist, which already named every defect class that shipped.
- Constraints that keep a turn cheap: no subagents, and one commit per part.
- **Decide in the brief what you would be asked.** Every question stops the round until you answer it. From 2026-12-15
  to 2026-12-18, most delegates' questions asked whether a choice they had already made was acceptable: a new field,
  a default value, a case the spec left open. Each held its round for minutes to hours. Name the defaults, the
  limits and the edge cases in the spec. Do not add a constraint that asks the delegate to check with you.
- **Never write "do not ask questions" in a round's constraints.** All 41 briefs of 2026-12-19 carried it, and the
  delegates put work off instead: the review found 31 points in those rounds, 6 of them major. A delegate that may not
  ask still meets a requirement it cannot build, and then it guesses or leaves the part out. A delegate asks what it
  cannot decide ([`delegate.md`](delegate.md)); the questions you save are the ones the brief answers.
- **Remove a constraint that collides with a requirement before you delegate.** Read each constraint against each
  "done when" line, and each line against what the sandbox can do (no browser, no origin, no database). Where they
  collide, change the constraint, move the part to yourself ("done after landing, by the supervisor"), or change the
  requirement. Never send both and leave the delegate to find out.
- **A merged issue's body is the brief.** When you merged issues (`issues.md`), send the kept issue's whole body as
  the round's brief, with every part it took in. A shortened summary drops the parts, and the delegate builds what is
  left.
- **Keep a round reviewable.** About 1,500 changed lines is the most a review reads well. One issue may land through
  several rounds or adoptions. "One issue" does not mean "one pull request".

## 3. Watching a turn
A delegated round's work belongs to the round. The tools below that act on a round name the evolution and the round
number.
- **Let the platform wake you; do not write a watcher.** Call `await_attention` with a `wait` of 600 seconds, in a
  loop. It answers as soon as a round you supervise needs you, and answers none when the wait ends; then call it
  again. Hand-written watchers that polled a round's state missed reports for hours: one day of loops lost 31 hours
  between a report and the supervisor's next step (EVO-54, 2026-12-07).
- Each round it answers names its evolution, its round, what it needs and since when:
  - `needs-answer`: the delegate asked a question or filed a dispute nobody answered. Read it
    (`get_evolution_round_work`) and answer at once (`answer_evolution_round_question`,
    `answer_evolution_round_dispute`). The delegate waits on you, and so does the loop. The answer to the last open
    question starts the next turn.
  - `needs-retry`: the round's work failed. Read why (`get_evolution_round_work`, `read_evolution_round_timeline`),
    then ask its next turn or prune the round.
  - `needs-review`: the report's gates have read and nobody has reviewed it. Review it (section 4).
- **Act only on your own evolutions.** Several sessions may act with the same key, and with no filter the call answers
  every round that key supervises. Name in `evolution` the ones you opened or took over in this session.
- A round left 15 minutes after it needs you also notifies you and the evolution's opener ("evolution_round_unattended"
  in `list_notifications`). Treat that notification as a wake-up you missed.
- **Give a round no bound.** Leave `maxTurns` out for the delegate (and a review actor, on an older round), which everdict-api reads as
  none, and never stop or prune a round for how long it runs or what it costs (the owner, 2026-12-15). A delegate
  bound to 150 turns on a five-screen change ended without a commit, and its work was lost. Between wake-ups, look
  only for a round that stands still; `read_evolution_cost` says what a loop spent, never when to stop it.
- When a turn runs long, read what it is doing (`read_evolution_round_timeline`). Steer it with
  `guide_evolution_round`, or stop it with `interrupt_evolution_round`.
- Guidance the delegate has not taken waits for a next turn, so accepting the report drops it, and the autopilot
  accepts without looking (EVE-720; EVE-1449: it came after the turn ended): after you send it, read its delivery with
  `get_evolution_round_work`, and if the turn ended with it still waiting, reject in `review_evolution_round` at once,
  so the next turn carries it, or file a follow-up issue if the change already landed. When a failed gate has already
  sent the turn back by itself, your rejection is refused and never reaches the delegate: send its words as guidance,
  and read in the round's work whether it was carried (2026-12-24).
- The round pushes its work to its branch after each report by itself. Ask again by hand with
  `push_evolution_round` only when a push failed and its cause is gone.

- **One supervisor per evolution.** Several sessions may act with the same key. Before you abandon, settle or
  reopen an evolution you did not open in this session, read its live rounds and their latest review
  (`get_evolution_round`, `get_evolution_round_work`). If a turn is running, or another session supervises the
  evolution, ask that session first. In EVO-13, a second session abandoned a fix evolution mid-turn. It did not see
  the review that had sent the delegate seven fixes, so the turn was lost.

### Standstills
A round can wait for something that will never come, with nothing to answer and no notification. On 2026-12-15 two of
them held one evolution for over three hours.
- Watch for change, not for a known state. When nothing about the round moved for 30 minutes, read
  `get_evolution_round_standing`, `get_evolution_answer` and the latest gate run of each tier
  (`list_evolution_gate_runs`).
- A gate run that waits long for room is waiting for a sandbox. Look at the pool before you blame the loop.
- An answer `adoptable` on an evolution still open after the autopilot's pass is a standstill. Settle it as its opener
  on the same answer, say why, and see that the cause gets fixed.

### Amendments
- A gate that is wrong is amended with `amend_evolution_gate`: the new one is frozen into the frame and the gates run
  again on each live round's last report. Change several gates in one amendment.
- The next amendment is refused while the last one's runs are under way (`evolution-amendment-pending`).
- A defect in an ordinary gate is also fixed in the repository's `scripts/gates/` on the default branch, or the next
  evolution meets it again.

## 4. Reviewing a round
- **Read the diff, not only the report.** Use `list_evolution_gate_runs` for what the gates observed, and
  `get_evolution_round` for the round's record.
- **A new call to another system is run against that system before you accept.** A delegate's sandbox has no
  database and no third-party service, so its tests answer with stubs it wrote itself. In EVO-13's fix round, a new
  Forgejo call passed every gate but was refused by a real Forgejo on every pull request: it sent a wrong body key,
  and the repository setting it needs is off by default. SQL the round adds runs against a real database the same
  way.
- **A report that ran only its targeted tests is right** (owner, 2026-12-30). Never send one back for a typecheck, a
  lint, a smoke or a suite it did not run. When a change needs a check its gates do not make, ask it yourself with
  `request_gate_check`.
- **Trust-critical paths get an independent review before you settle.** These are access, landing and merging,
  fact handlers and loops, migrations, and anything automatic that acts for a person. Hand a fresh agent the diff
  and the spec, not your own conclusions. Ask it for findings with file and line. Verify each finding in the code
  before you act on it. A finding blocks the round when a test reproduces it. Record the review with
  `verify_evolution_round` where the frame names a verifier.
- **A rejection is the review.** To send the delegate back, reject in `review_evolution_round`: its rejection
  becomes the work's next turn. There is no separate tool to reject a report.
- **A round has no review actor** (owner, 2026-12-19). A report whose gates are met is accepted, and what a review
  finds after the landing never goes back to the delegate (section 6). Rounds opened before that date may still name
  a `reviewActor`: its findings reached the delegate by themselves, and a blocker or a major sent the report back.
- **The brief already names the allowed paths, the rules to read and the tests to run.** Do not repeat them in
  constraints; spend constraints on what only this change needs.
- **A close is the prune.** A round you give up is `prune_evolution_round`, which closes its work and frees its
  branch. There is no separate tool to close the work.
- **A broken gate is conceded, not bent.** The delegate files a dispute, and you concede it with
  `answer_evolution_round_dispute`. Never let the delegate change code or prose to satisfy a defective gate.
- **A change to a stored record is read back from the rows already stored before you accept.** That covers a field
  added to a digested record such as a proof, a migration that rewrites a constraint, and a renumbered migration. In
  EVO-13, a field added to a proof's review was read back from older rows as `null`. That changed every stored
  proof's digest, so after a deploy no existing evolution could be restored. Dump the live rows read-only and run
  the new code's read over them. Hold one recorded row in a test, with its recorded digest.
- **A merge that resolves cleanly can still be wrong.** In EVO-13, two branches each rewrote one constraint's list of
  kinds, and the later migration dropped the earlier one's kinds. When main moved under a candidate, read what both
  sides changed, not only what git marked as a conflict.
- An override sends the adoption to an admin. Use it only when the gate is right and the person decides to accept
  anyway.

- **Sort what you do not send back before you settle.** Findings left for later become one issue at most, or a line in
  the retrospective, never one issue each ([`issues.md`](issues.md)).

## 5. Landing
- An evolution's gates run only on a report (owner, 2026-12-18): not on the baseline at opening, and not on a clean
  merge at landing. When the default branch moved, the adoption lands through a merge commit with no gate run on it;
  a merge whose conflicts an AI resolved is the one the owner asked to keep gated. Prove a baseline or a merge
  yourself with `request_gate_check` when you doubt it.
- A check not met on a resolved merge stalls the adoption (`drift-not-met`). Read the check's tail before anything
  else.
- A stalled landing whose failure is the gate's, not the change's, is landed by hand only with the owner's yes: push
  the checked merge commit as a fast-forward while the branch is still its first parent, then `relaunch_adoption`, so
  Everdict records it landed.
- A migration's number is checked above every one on the default branch at the final merge.

## 6. After landing
- A merged change is not a deployed one. The landed change is reviewed as its own workload, with the `everdict-review`
  skill: for each resolved issue, was it done as the spec said, and is it well made. Do not deploy a
  trust-critical change until that review has ended. Its findings are an issue linked to the evolution's issue; only
  a critical finding (security, data loss, contract or won't start) blocks the deploy, and any other waits like any
  issue.
- Read the review's issue with `get_issue`, and the workload that wrote it with `get_workload` and
  `read_workload_timeline`. Fix it through its own evolution, with a failing test per defect. A finding about the
  harness (a gap in the instructions, the gates or the knowledge the delegate worked from) is fixed where the gap is:
  in the `harnessFile` the review names, in the repository it names. What the lesson says about working through
  Everdict is written by the same rule as always: one true of every repository in this plugin, one true of a single
  repository in its own `scripts/gates/README.md`.
- The retrospective is recorded before the adoption, as steps 7 and 8 of [`everdict`](../SKILL.md) say (after
  `settle_evolution`, before `adopt`), so it does not name the review: the review runs after the landing. When the
  review ends, keep a lesson from it as a knowledge entry.
- The review's issue about a landing goes in the project of the evolution's issue (`update_issue` with a `reason`)
  before you open its evolution, so the fix counts toward the same goal.
- Resolve the issue with its evidence: the evolution, the round, the model, the gate run, the pull request and the
  merged commit.
- A defect found after landing is fixed through the review issue's own evolution, never as a new round of the
  resolved issue. It also goes into the repository's record of defects that passed every test, so the next loop's
  gates are drawn from it.
