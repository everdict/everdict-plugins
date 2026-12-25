# Stage 2: strengthening the repository's harness

Only after stage 1 found problems. The harness is what a delegate works from and is held to: the repository's
`CLAUDE.md` and the rules it loads, its skills, the docs they point to, its `scripts/gates/README.md` and gate scripts,
its lint rules, hooks and structure tests, and what Everdict tells the delegate (the issue, the cause, the spec, the
round's brief). The goal is that the next delegate does not make the same mistake.

## Where the evidence is
A review Everdict runs finds it in `review-traces/`, in its working directory:
- `index.md`: every run of the work, in order, with the file it is in and whether it is whole, cut or missing. Start
  here.
- `runs-NN.md`: what each run was told, thought, said, called and was answered. Each step is numbered `[#n]`. Search
  them (`grep -n`) for the file, the symbol or the rule a finding is about, then read around the step.
- `history.json`: every evolution of the issue, an abandoned one too, with its rounds, gates and reasons.
- `earlier-findings.md`: what earlier reviews found in the same repositories.

The harness files themselves are in the checkout. A session with Everdict's tools reads the same with
`list_evolution_rounds`, `read_evolution_round_timeline` and `list_evolution_gate_runs`.

## For each finding
1. **Find where it was decided.** The step where the delegate wrote the wrong code, and the steps before it: which
   rules, skills and docs it had read, what it searched for, what it thought, what a gate told it.
2. **Read what the harness says about it.** Search the checkout for a rule, a doc, a skill or a check that covers it.
   The trace does not list the rules an agent loads by itself: the root `CLAUDE.md` (or `AGENTS.md`) is always in
   context, and a rule file with `paths` in its front matter is loaded only when a file tool (Read, Edit, Write)
   handled a matching file. A file read or written through the shell loads no rule: when that is why the delegate
   missed one, say so.
3. **Name the change that would have stopped it**, with the table below. A delegate that did not hesitate counts too:
   it did not know there was a choice to make, or it knew the rule and nothing caught it.
4. **Decide whether to propose it.** Propose it when at least one holds:
   - the trace shows the harness failing: the delegate searched and found nothing, guessed, asked, followed a wrong
     instruction, or chose between two;
   - the mistake repeats: more than one finding here, more than one round, or one of the same kind in
     `earlier-findings.md`;
   - the finding is `critical`, or `major` with harm to data, security or a contract.

   A minor slip seen once is a plain mistake. A rule for every slip makes a harness nobody reads.

## The five kinds of gap
| `kind` | What it is | What the trace shows |
|---|---|---|
| `missing-rule` | The harness is silent on a choice the change had to make. | The delegate searched for a convention and found none, asked, picked an answer with no source, or wrote it with no sign of knowing there was a choice. |
| `stale-skill` | A skill or doc says something the code no longer does. | The delegate ran a command, named a path or a tool, or followed a step that fails or does not exist. Open both and quote the difference. |
| `hard-to-find-doc` | The answer exists and the delegate did not reach it. | The delegate never opened the file that holds the answer, searched with other words, or read many files and guessed. Name the file, and what would have led the delegate there. |
| `conflicting-rules` | Two instructions say opposite things. | The delegate hesitated, asked, disputed, or followed one and broke the other. Name both, with their files. |
| `unchecked-rule` | The rule is clear and was in reach, and nothing fails when it is broken. | The delegate opened the rule, or it is in a file always loaded, and the code breaks it while every gate passed. Propose the check: a lint rule, a structure test, a hook or a gate step. Do not propose more samples or recognised shapes for a structure check beyond what [`findings.md`](findings.md#structure-checks) calls a finding. |

## Writing the gap
- `title` is the mistake the gap prevents, in one sentence within 60 characters, with no full stop, backtick or file
  path. Someone who reads only this line knows what goes wrong. Good: "A refusal code is chosen without reading the
  contract". Bad: "Add a rule to `CLAUDE.md`.", which says where the change goes and not what it stops.
- `prevents` lists the numbers, counted from 1, of the findings this gap would have prevented. None of them is in
  `plainMistakes`.
- `repeats` lists the identifiers of the earlier issues where the same mistake happened (`EVE-876`), only those you
  confirmed in `earlier-findings.md`, and `[]` when there is none. Whenever `proposal` says the mistake repeats, write
  `repeats` with it.
- `repository` is the one whose harness changes, `harnessFile` the file in it (a new file is the path it should
  have). A lesson true of every repository belongs in the Everdict plugin, so its `repository` is `everdict-plugins`
  and its file one of the plugin's skills; a lesson true of one repository belongs in that repository's own harness.
  The issue of a repository that did not land in this change is filed with the first landed repository's team, so begin
  the `proposal` with the repository's name: whoever picks it up must see at once where the change goes.
- `evidence` lists the steps that show it, each as `<run id>#<step>` with the run id and step number of
  `runs-NN.md`, and a round question by its number. At least one. The earlier issues a mistake repeats go in
  `repeats`.
- `proposal` is the change itself in a few lines: the rule's words, the line to correct, the link to add, which of the
  two rules wins, what the check refuses. Begin with the mistake it prevents. A gap with no proposal is a complaint.
- Write one gap for one change. Findings with one cause share it.
- A check must refuse the kind of mistake, not this one line of code, and never loosens a gate that exists.

## When there is no gap
A finding that leads to no change goes into `plainMistakes` by its number. One that has a gap stays out of that list.
When `harnessGaps` is empty, `noGapWhy` says why in a sentence or two: the harness said it and a check exists, or it was
a small slip seen once. When the runs behind the findings are cut or missing in `index.md`, say so there: what you could
not see is not proof that the harness was enough.
