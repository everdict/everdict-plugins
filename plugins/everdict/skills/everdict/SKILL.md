---
name: everdict
description: Work with the person's Everdict workspace through the `everdict` MCP server — who they are there, their products and the agents (compositions) that run them, evaluations and their case runs, verdicts between two evaluations, datasets and judges, issues, evolution loops and knowledge. Use when the person mentions Everdict, an evaluation, eval, verdict, scorecard, regression, benchmark, dataset, judge, composition or product in Everdict, asks whether their agent got better or worse, or asks to run, compare or look into an evaluation, or to fix an issue through an evolution loop (cause, spec, delegated rounds, review, retrospective), or to fix an issue, a bug or any change to a repository that is a product in their Everdict workspace (the change goes through an evolution, however small), or sets, plans or works toward a goal of any kind (an initiative, a project, a roadmap, work that is not software too), asks what to do next or how a goal is going, or when several people work the same workspace and the work should show there as it happens.
---

# Everdict

Everdict is where a workspace's people and agents work toward the same goals, and prove with evidence that they got
there. Its sharpest proof is the evaluation: it evaluates agents and records a defensible verdict. This session reaches
it through the `everdict` MCP server, whichever agent it runs in: Claude Code names its tools
`mcp__plugin_everdict_everdict__<tool>`, other agents `everdict` and the tool's name. An Everdict bot has the same tools
without the server, named `everdict_<tool>`: it finds them with its tool search and runs them as the member it talks
with, so the setup below is not its. The server serves almost 500 tools, so most agents load them on demand: search for
the tool by its name or what it does (`submit_evaluation`, "evaluation runs") before calling it.

The server acts as the person who minted the API key, in the one workspace the key belongs to, within the permissions
the key was given. It decides; this session asks and reports.

## Start here
Call `get_me` first. It answers who the key acts as, the workspace, and `actions`: every permission the key holds
(`evaluations:read`, `products:write`, …). Plan with that list: do not call a tool whose permission is missing, say
which permission the key lacks instead.

Then `get_profile`: its `locale` is the language the person reads Everdict in. Write everything you create in
Everdict in that language: an issue's title and brief, a comment, a knowledge entry, a spec you write there, a
retrospective, a resolution note, a review's reason, a gate amendment's reason, an answer to a question or a dispute,
and a round's hypothesis and constraints, which also tell the delegate to write its questions, disputes and report in
that language. With no locale set, use the language the person speaks to you in, for all of it. A person reads all
of it, so write it to be understood at once: plain words, short sentences, what happened first
([`references/working-together.md`](references/working-together.md), section 3). Identifiers stay
as they are: tool and field names, statuses, ids, code, commands, and the `via` line of a comment. Files in a
repository follow that repository's own rules, not the locale.

If the `everdict` server is missing, failed to connect, or answers 401, use the `setup` skill (`/everdict:setup` in
Claude Code).

## The words
| Word | Means |
|---|---|
| workspace | the tenant; the key lives in one |
| product | what is evaluated and evolved: its repositories and their revisions |
| revision | one commit of every repository of a product, with a digest (`list_revisions`, `get_revision`, `make_revision`) |
| composition | a versioned recipe that brings the product's agent up: its units and what they run with (`list_compositions`, `get_composition`) |
| dataset | versioned cases, each a task and how it is graded (`list_datasets`, `get_dataset`) |
| judge | a versioned grader: a model with a rubric, or a check (`list_judges`, `try_judge`) |
| evaluation definition | a product's standing question: a dataset version, a driver, judges, trials and retries (`list_evaluation_definitions`) |
| evaluation | one definition version (or a stated plan) run against a composition version at a revision; one case run per case and trial |
| experiment | an ungraded evaluation over cases or a one-off task (`run_experiment`), scored later if ever (`score_evaluation`) |
| verdict | a candidate evaluation judged against a baseline under criteria, recorded with each criterion's outcome |
| initiative | why: a direction a workspace or a team has chosen, served by projects (`list_initiatives`, `get_initiative`) |
| project | a goal: one outcome, the lines that complete it, each answered with evidence, and the issues that move them (`list_projects`, `get_project`) |
| issue | one piece of work, of any kind; `file_product_issue` anchors one at a revision, a case run or a verdict |
| knowledge entry | something the workspace learned; `get_task_context` ranks the entries about what you are touching |

## Others are working here too
Other people work this workspace at the same time, each from their own agent, and Everdict is the only place they
all see. So the work is written there while it happens: read what the others are doing before you start, claim an
issue before you work it, comment on it as things happen with a line saying which agent, model, branch and commit
it came from, link the pull request, share what you learned as a workspace knowledge entry, and leave every issue
you touched saying where it stands. How, with the tools, is in
[`references/working-together.md`](references/working-together.md); read it before the first write of a session.

## Work toward the goal
A workspace and its teams have goals: initiatives say why, projects say what will be true and how anyone will know.
People and agents look at the same ones, whatever the work is. So before work starts, find the goal it serves and the
line it moves; choose the next piece by the line furthest from met; judge what is finished against that line, with
evidence, and say what changed. Work that is whole by itself needs no goal. The loop, how each kind of work is done and
shown, and what you do on your own or ask first are in [`references/goals.md`](references/goals.md): read it when a
person asks for an outcome, a direction or what to do next, and before you file or start an issue.

## Workflows

**Find your way.** `get_me` → `list_products` → `get_product` (its repositories) → `list_compositions` and
`list_evaluation_definitions` for that product → `list_evaluations` filtered by `product`, `definition` or
`composition` for what already ran.

**Did it get better?** Pick two settled evaluations of the same definition: the baseline and the candidate.
`diff_evaluations` compares them case by case and records nothing; show the person the cases that moved. Only when
they ask for a recorded answer, `decide_verdict` (a write) records the verdict; `list_evaluation_verdicts` and
`get_verdict` read the ones already made.

**Run an evaluation.** Confirm the plan with the person first: it starts sandboxes and spends model tokens.
1. The subject: a composition (`{ "id", "version" }`, version `latest` is allowed) and a revision of its product
   (`list_revisions`; `make_revision` when the commit they want has none yet).
2. The plan: a definition (`{ "id", "version" }`), or a dataset and a driver, never both.
3. `submit_evaluation` with an `idempotencyKey` you make once and reuse on a retry, so a retried call submits once.
4. Follow it with `get_evaluation` (how its case runs stand). Do not poll in a tight loop; check again when the
   person asks or after a pause.
5. When it settles: `list_evaluation_runs` for each case run, `get_evaluation_evidence` for what each run's evidence
   seals, and `read_run_timeline` on a failed run to see why it failed.

**How is it going, and what next?** `list_initiatives` and `list_projects` (status planned and in_progress, `team` for
one team's), then `get_project` for each that matters: its `standings` say which lines hold, `count_issues`
(`project`, `groupBy` status) what is under way. Answer by goal: what is proven, with its evidence, what nothing moves
yet, what waits on the person, and the one piece of work you would do next. A count of closed issues is not an answer.

**Try something once.** `run_experiment` runs a composition at a revision over a dataset's cases or a one-off `task`,
ungraded. Same confirmation as an evaluation.

**Write down what you found.** A failure worth fixing is `file_product_issue` with the product's id and, where it
holds, the `revision`, the case `run` and the `verdict` it rests on, so the issue cites its evidence. Before starting
work on a product, `get_task_context` with its anchors reads what the workspace already knows.

**File an issue, sparingly.** Each issue costs a whole loop. Before any `create_issue` or `file_product_issue`, read
[`references/issues.md`](references/issues.md), then take the first that fits: fix the finding in the change at hand,
add it to the open issue on the same code, leave it as a line in the review, or file it. File it only when a person
would notice it done and it can be finished and checked by itself. When you file it, give it its project and its
assignee in the same call, on the conditions of step 1 of the evolution below.
All that one review leaves for later is one issue, never one each, and a spec's later slices stay in the spec until
they start.

## Fix through an evolution, in order
**The exceptions come first (owner, 2026-12-21).** An issue that changes a repository is solved through an evolution,
whatever its size: no person or supervising session puts the fix on main by hand. The only exceptions are the owner
saying in that conversation to put it in by hand, and a stalled landing the owner allowed. Being small, knowing the fix
and being in a hurry are not exceptions. Work that changes no repository (research, writing, work done outside) goes as
[`references/goals.md`](references/goals.md) says.

This is how a change to a repository is made.

An evolution is worked in eight steps, each written into Everdict as it happens, so anyone reading the issue later
sees why it was done, how, by which loop, and what was learned. Do not skip a step because the fix looks known: a
known fix still goes through a delegated round, because its gates are what make it trustworthy.

1. **Pick the issue.** Choose one the others are not holding (see "Others are working here too"), and claim it.
   - Before you create an issue, settle which project the work belongs to: search `list_projects` (planned and
     in_progress) and read the candidates. When none fits:
     - for an outcome the person asked for, make one under the initiative it serves (`create_project`,
       [`references/goals.md`](references/goals.md)) before the issue, never after;
     - for a finding or review issue nobody asked a goal for, propose the project and wait for agreement, or file the
       issue with no project and say why;
     - when no initiative fits either, ask the person: making an initiative is theirs unless they stated the
       direction ([`references/goals.md`](references/goals.md)).

     An issue made with no project, or no assignee, and no word said why, is the mistake this step prevents: on
     2026-12-19 a supervisor's issues had no project, assignee or initiative.
   - A new issue is `create_issue` with its `brief`, the owner's words as `requestSource`, the `project` it moves and
     the `assignee`, then `link_issue` to what it came from. The `note` says how: "found while deploying X", "seeded
     from X's round 1", "merged in from X".
   - Assign yourself (your id from `get_me`) only an issue you take up now, as this step's claim. An issue filed for
     later, review findings left for later among them, is assigned to the person who will work it, or left with no
     assignee, and you say so in the call. Never default to your own id: it marks the issue as held by someone who
     will not work it.
   - Give the line the issue moves as `doneWhen` and name it in the brief's `why`: the delegate is given the issue,
     never the project ([`references/goals.md`](references/goals.md)). Work whole by itself has no line, and a finding
     filed while its project waits has no project; say why when you file it.
   - **A change across repositories is a parent issue and one child issue per repository** (owner, 2026-12-19). A loop
     works one repository, so each repository gets its own issue, made with `create_issue` and its `parent` set to the
     parent issue, and one that must land first is named in the later one's `blockedBy`. The parent is where the
     whole change is written: the goal, the cause, the contract between the repositories (the route, the field, the
     message, what each side may assume) and the deploy order. Each child's brief repeats the part of the contract
     its repository keeps, and says which child it waits for. The parent carries no loop of its own, is not reviewed,
     and is resolved when its children are ([`references/supervising-evolutions.md`](references/supervising-evolutions.md), "A change across
     repositories").
   - Group work by repository and code path, one issue per loop. Every loop costs a sandbox, a full gate run and a
     review, so small issues are expensive. Merge the open small ones on the same code before you open the loop
     ([`references/issues.md`](references/issues.md)). The issue that stays, and the one a merge makes, is in the same
     project as the issues it takes in.
2. **Find the cause.** Read before you decide: `get_task_context` on the issue and the product, the evidence it cites
   (`read_run_timeline`, `get_evaluation_evidence`, `diff_evaluations`), and the code. Write the cause on the issue
   with `write_comment`: what is wrong, why, and the evidence by its id. A cause you could not confirm says so.
3. **Write the spec.** `write_file` it under `docs/specs/<slug>.md`, with front matter naming `kind` (`spec`),
   `title`, `status` (proposed) and the `issue`'s identifier, so `list_specs` finds it:

   ```yaml
   ---
   kind: spec
   title: <what the change does>
   status: proposed
   issue: <the issue's identifier>
   ---
   ```

   The spec holds the cause, what changes, the failure modes the gates will test, and what is out of scope. Ask the
   owner to accept it before the loop opens. A change too small for a spec gives the reason when the loop opens, in
   place of the spec.
4. **Open the loop.** `open_evolution` on the issue, with its `design`: the `cause` from step 2, and the `spec` by its
   `path`, or `declined` with why it needs none. The server refuses a spec that is not under `docs/specs`, declares no `kind: spec`,
   names another issue, is not proposed or accepted, or is labelled above the issue; it keeps the spec as read and
   briefs every delegate on it.
   - Open with the repository's ordinary gates only (its `scripts/gates/profile.json`). Write no requirement gate:
     the owner turned them off (2026-12-19, EVO-117). The review after landing (step 6) is what reads whether the
     change meets the spec.
   - Name no `reviewActor`. There is no review of a round: the landed change is reviewed once, as its own workload,
     with the default review method (`everdict-review`), and the round's delegate is never sent back by it (owner,
     2026-12-19).
   - Opening moves the issue to in progress by itself; do not move it again.
5. **Delegate, round by round.** `delegate_evolution_round` names its model. The delegate already gets the cause and
   the spec from the evolution's design; the `hypothesis` says what this round tries.
   - The brief tells the delegate to follow the repository's own `CLAUDE.md` and verification skill, and to report
     their checks. Never replace them with a shorter rule of your own.
   - A round's work is the round's: read it with `get_evolution_round_work`, and supervise it with the round's
     tools, by evolution and round number.
   - Gates, delegates and adoptions take minutes. Keep answering the person meanwhile, and never hold the
     conversation in a polling loop. For the rounds you supervise, wait with `await_attention` in the background: it
     answers when one needs an answer, a retry or a review, and you act on that round. Do not write a watcher of your
     own. A long turn and what it costs are no reason to stop it: give a delegate no `maxTurns`.
6. **The review runs after the landing, as its own workload.** There is no review of a round: the work lands on main
   as soon as its ordinary gates are met, and the autopilot accepts, settles and adopts it. A finding never sends the
   delegate back (owner, 2026-12-19, EVO-117). Once an issue is resolved, a review workload reads it with the
   `everdict-review` skill, one review for each resolved issue, whether a loop landed it or a person did by hand
   under the exceptions above. It asks two things only: was it done as the issue's plan said, and is it well made.
   It looks at the code first, and only when the code has a problem does it read the plan and the trace for the gap
   in the repository's harness that let the problem through. Whether the issue's cause and design were right is not
   its question, and neither is main as a whole or how landings meet. Read what it left:
   - Its findings become one issue linked to the evolution's issue, a list ordered by harm. Each finding names its
     kind and severity, and a harness gap names the repository, the file to change and the proof
     ([`everdict-review`](../everdict-review/SKILL.md)). Read it with `get_issue`; `get_workload` and
     `read_workload_timeline` say how the workload ran, and `list_workloads` finds it when the issue does not.
     No review issue means the review passed the code, or it has not ended: `get_workload` says which.
   - A finding is **critical** only when it is one of four things: a security hole, data loss, a broken contract or
     a service that will not start. Only a critical finding blocks the deploy; every other finding is an ordinary
     issue and holds nothing back. Do not deploy past a blocking issue
     ([`references/supervising-evolutions.md`](references/supervising-evolutions.md), "After landing").
   - Fix it through its own evolution, and when you take it up put it in the project of the evolution's issue it
     came from (`update_issue` with a `reason`), so the fix counts toward the same goal. A harness gap is fixed where
     the gap is: in the `harnessFile` the review names, in the repository it names. What the lesson says about
     working through Everdict goes by the usual rule: one true of every repository in this plugin, one true of a single
     repository in its `scripts/gates/README.md`. A finding you judge wrong is answered on the issue with why.
   - A change across repositories is reviewed child by child. The parent is not reviewed; each child's review reads
     the parent's contract and checks its own side of it.
   You review by hand only when the autopilot is off or something holds it (a question, a failed gate past its
   retries); a round you give up is `prune_evolution_round`, which closes its work.
7. **Look back.** Before the loop closes, ask what it taught: a cause the next person would miss, a gate that was
   wrong, a convention the delegate broke.
   - Each lesson worth keeping is `create_knowledge_entry` with `visibility` workspace, pinned to the product, issue or
     code path it is about, evidence cited.
   - Once `settle_evolution` (step 8) has closed the loop, `record_evolution_retrospective` on it: `learned`, and
     the entries' ids as `knowledge`, or `knowledgeDeclined` with why nothing is worth keeping. Only the opener or an
     admin may.
   - The issue does not reach done without it: a landing leaves the issue in review until the retrospective is
     recorded, and `resolve_issue`, `cancel_issue` and a new `open_evolution` on the issue are refused while one is
     owed.
8. **Close.** `settle_evolution`, then the retrospective (step 7), then `adopt`, then `get_adoption` until it has
   landed.
   - Adopting moves the issue to in review, and landing with a retrospective recorded resolves it with the landing's
     evidence, by themselves. Read `get_issue` to confirm; call `resolve_issue` only for work that changes no
     repository, or for a landing the owner let you put in by hand (the exceptions at the top of this section).
   - Then look at the issue's project: which line did this move? Check it and say where it stands
     (`set_project_line_standing`; **met** only after the person agrees, as `references/goals.md` says), post an update
     when it changes what a reader would believe, and bring the person the completion when every line is met.
   - An evolution that is `abandon_evolution`ed, or an issue cancelled as merged (`cancel_issue`), still gets step 7,
     says where the work went, and `link_issue` points there.
   - Landing is not deploying. Deploy a repository only up to its deploy point (`GET /products/:id/deploy-point`):
     the last landed commit before the first landing whose review has not ended or whose blocking issue is still
     open.

Read the page for what you are about to do:

| Before you | Read |
|---|---|
| plan, choose or start work of any kind, or report on it | [`references/goals.md`](references/goals.md): the goal it serves, the loop toward it, writing its lines, updates, completion |
| file, size or merge an issue | [`references/issues.md`](references/issues.md): what is worth an issue, and how large one is |
| supervise a loop | [`references/supervising-evolutions.md`](references/supervising-evolutions.md): opening, the brief, watching, standstills, review, landing; each rule comes from a loop that went wrong |
| review a resolved issue, or read a review's findings | the `everdict-review` skill: the two questions, what it leaves unread, finding kinds and severity, what blocks a deploy, harness gaps, the parent's contract, the `REVIEW.json` it writes |
| write or change a gate | [`references/gates.md`](references/gates.md): the repository's gate profile, requirement gates, how to try them |
| work a round as its delegate | [`references/delegate.md`](references/delegate.md): what a delegate does and reports |
| open, work or land on a repository | its own `scripts/gates/README.md`, where it has one: its gates, its trust-critical paths, how it deploys |

## Rules
- **A change to a repository is made through an evolution, whatever its size.** An issue that changes a repository is
  solved through an evolution, whatever its size: no person or supervising session puts the fix on main by hand. The
  only exceptions are the owner saying in that conversation to put it in by hand, and a stalled landing the owner
  allowed. A delegate's commits in its own sandbox, and a deploy that changes no repository, are not covered by this
  rule (owner, 2026-12-21). A defect already on main goes where
  [`references/issues.md`](references/issues.md) says, never only into a comment or a report.
- A session that has run for days reads this skill again before it opens an evolution: the copy it loaded may be old
  (the `setup` skill says how to tell).
- Reads run freely. A write — submitting or cancelling an evaluation, recording a verdict, registering a dataset or
  judge, filing or changing an issue — is said to the person in one line and done after they agree, unless they
  already asked for exactly that. Keeping the project of the work in hand true is the exception: the left column of the
  table in [`references/goals.md`](references/goals.md) is done and said, not asked.
- Heavy checks run in Everdict, never on your own machine: a whole typecheck, the whole suite, a smoke run, or a gate
  tried before a loop opens. Send them to `request_gate_check` with the change as its `patch`, and run locally only
  the tests of the files you changed. The machine may also host the platform, and whole checks from several sessions
  at once stall it, which ends every evolution's runs (owner, 2026-12-18; [`references/gates.md`](references/gates.md),
  "Heavy commands").
- A refusal is an answer, not a glitch: 403 means the key or the person may not, so name the permission and stop; do
  not retry the same call. 404 means it is not there or not visible to this key.
- "Could not find out" is not "none": a 503 or a timeout is reported as the server not answering, never as an empty
  list or a passing result.
- A tool's description and its input schema are the contract. Read them before the first call of a tool; do not guess
  field names from these notes.
- Never print, log or write the API key. It is the person's credential.
- Link the person to their web app for anything visual (a timeline, a leaderboard): this session reports, the web
  app shows.
