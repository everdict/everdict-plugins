---
name: everdict
description: Work with the person's Everdict workspace through the `everdict` MCP server — who they are there, their products and the agents (compositions) that run them, evaluations and their case runs, verdicts between two evaluations, datasets and judges, issues, evolution loops and knowledge. Use when the person mentions Everdict, an evaluation, eval, verdict, scorecard, regression, benchmark, dataset, judge, composition or product in Everdict, asks whether their agent got better or worse, or asks to run, compare or look into an evaluation, or to fix an issue through an evolution loop.
---

# Everdict

Everdict evaluates agents and records a defensible verdict. This session reaches it through the `everdict` MCP server
(tools named `mcp__plugin_everdict_everdict__<tool>`). The server serves about 420 tools, so Claude Code loads them on
demand: search for the tool by its name or what it does (`submit_evaluation`, "evaluation runs") before calling it.

The server acts as the person who minted the API key, in the one workspace the key belongs to, within the permissions
the key was given. It decides; this session asks and reports.

## Start here
Call `get_me` first. It answers who the key acts as, the workspace, and `actions`: every permission the key holds
(`evaluations:read`, `products:write`, …). Plan with that list: do not call a tool whose permission is missing, say
which permission the key lacks instead.

If the `everdict` server is missing, failed to connect, or answers 401, tell the person to run `/everdict:setup`.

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
| issue | tracked work; `file_product_issue` anchors one at a revision, a case run or a verdict |
| knowledge entry | something the workspace learned; `get_task_context` ranks the entries about what you are touching |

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

**Try something once.** `run_experiment` runs a composition at a revision over a dataset's cases or a one-off `task`,
ungraded. Same confirmation as an evaluation.

**Write down what you found.** A failure worth fixing is `file_product_issue` with the product's id and, where it
holds, the `revision`, the case `run` and the `verdict` it rests on, so the issue cites its evidence. Before starting
work on a product, `get_task_context` with its anchors reads what the workspace already knows.

## Fix through an evolution, and keep the issue's record
An issue read on its own must say where it came from, which loop solved it and what landed.
Until everdict-api records this by itself (EVO-11), this session records it, at each step:

1. **Origin.** A new issue cites what it came from.
   - Use `create_issue` with the owner's words as `requestSource`.
   - Then `link_issue` to the issue, evaluation or commit it arose from. The `note` says how: "found while
     deploying X", "seeded from X's round 1", "merged in from X".
   - Group work by repository and code path, one issue per loop. Every loop costs a sandbox, a full gate run and
     a review, so small issues are expensive.
2. **Open.**
   - Run `open_evolution`, then `set_issue_status` to in_progress with the evolution's id in the reason.
   - A requirement gate must fail on the baseline and pass on a simulated fix before the loop opens.
   - Requirement gates test the spec's failure modes, and someone other than the delegate writes them. Try every
     gate script on a good tree and on a bad tree before the loop opens.
3. **Rounds.**
   - `delegate_evolution_round` names its model.
   - The brief tells the delegate to follow the repository's own `CLAUDE.md` and verification skill, and to report
     their checks. Never replace them with a shorter rule of your own.
   - A known fix still goes through a delegated round. Its gates are what make it trustworthy.
   - A round's work is the round's: read it with `get_evolution_round_work`, and supervise it with the round's
     tools, by evolution and round number.
   - Read `list_evolution_gate_runs` and the diff before `review_evolution_round`. A check the report says it
     skipped is a finding. A rejection is the review, which sends the delegate back; a round you give up is
     `prune_evolution_round`, which closes its work.
   - A change to a trust-critical path gets an independent review before you settle: a fresh agent given the diff,
     not your conclusions.
4. **Close.**
   - `settle_evolution`, then `adopt`, then `get_adoption` until it has landed.
   - Then `resolve_issue` with a note naming the evolution, round, model, gate run, PR and merged commit.
   - An evolution that is `abandon_evolution`ed, or an issue cancelled as merged (`cancel_issue`), says where
     the work went, and `link_issue` points there.
5. **Waiting.** Gates, delegates and adoptions take minutes. Keep answering the person meanwhile, and never hold the
   conversation in a polling loop.
   - For the rounds you supervise, wait with `await_attention` in the background: it answers when one needs an
     answer, a retry or a review, and you act on that round. Do not write a watcher of your own.
   - Also look at a long turn and at cost.

Before you supervise a loop, read [`references/supervising-evolutions.md`](references/supervising-evolutions.md).
It covers gates, the brief, watching, review and landing, and each rule there comes from a loop that went wrong.

## Rules
- Reads run freely. A write — submitting or cancelling an evaluation, recording a verdict, registering a dataset or
  judge, filing or changing an issue — is said to the person in one line and done after they agree, unless they
  already asked for exactly that.
- A refusal is an answer, not a glitch: 403 means the key or the person may not, so name the permission and stop; do
  not retry the same call. 404 means it is not there or not visible to this key.
- "Could not find out" is not "none": a 503 or a timeout is reported as the server not answering, never as an empty
  list or a passing result.
- A tool's description and its input schema are the contract. Read them before the first call of a tool; do not guess
  field names from these notes.
- Never print, log or write the API key. It is the person's credential.
- Link the person to their web app for anything visual (a timeline, a leaderboard): this session reports, the web
  app shows.
