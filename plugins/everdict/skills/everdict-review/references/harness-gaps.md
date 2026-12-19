# Stage 2: the gaps in a repository's harness

Only after stage 1 found problems. The harness is what a delegate works from: the repository's `CLAUDE.md` and the
rules it loads, its skills, its `scripts/gates/README.md` and gate scripts, the docs they point to, and what Everdict
tells the delegate (the issue, the cause, the spec, the round's brief). The review evaluates it: the code a delegate
wrote shows what it lacked.

## Where the evidence is
- The round's plan: the issue's brief and design, and the round's hypothesis and constraints
  (`get_evolution_round`).
- The round's trace: what the delegate read, ran, asked and reported (`get_evolution_round_work`,
  `read_evolution_round_timeline`; `list_evolution_gate_runs` for what the gates saw). A question the delegate asked
  is a round question; cite it by its number.
- The harness file itself (`get_file`, or your checkout of the repository at the commit before the round).

## For each finding: a gap or a plain mistake?
Ask what the delegate had in front of it when it made the mistake.
1. Would a rule, a doc or a skill that exists, or one that could have, have prevented it? If the answer is no (the
   rule was clear and was in context, and the delegate did the opposite), it is a **plain mistake**.
2. If yes, find the trace that shows it: the delegate searching for the answer, asking, guessing or following a
   wrong instruction. **No such trace is no gap.** A gap with no run id or question number behind it is a plain
   mistake.

A plain mistake goes into `plainMistakes` by the finding's number. One finding may have a gap and be a mistake too;
list the gap, and leave the number out of `plainMistakes`.

## The four kinds of gap
| `kind` | What it is | What the trace shows |
|---|---|---|
| `missing-rule` | The harness is silent on a choice the change had to make. | The delegate searched for a convention and found none, asked a round question the repository should have answered, or picked an answer in its report with no source. The finding is what a rule would have settled. |
| `stale-skill` | A skill or doc says something the code no longer does. | The delegate ran a command, named a path or a tool, or followed a step that fails or does not exist, or the doc and the code it describes disagree. Open both and quote the difference. |
| `hard-to-find-doc` | The answer exists and the delegate did not reach it. | The delegate read many files, searched with the wrong words or never opened the file that holds the answer, and then guessed or asked. The file exists: name it, and name what would have led the delegate there. |
| `conflicting-rules` | Two instructions say opposite things. | The delegate hesitated, asked or disputed, or chose one and broke the other. Name both, with their files. |

## Writing the gap
- `repository` is the one whose harness changes, `harnessFile` the file in it (a new file is the path it should
  have). A lesson true of every repository belongs in the Everdict plugin, so its `repository` is `everdict-plugins`
  and its file one of the plugin's skills; a lesson true of one repository belongs in that repository's own harness.
- `evidence` lists the run or trace ids and round question numbers that show it. At least one.
- `proposal` is the change itself in a few lines: the rule's words, the line to correct, the link to add, which of the
  two rules wins. A gap with no proposal is a complaint.
- Do not propose a change to the gates to make this one defect pass; propose the rule that would have prevented the
  defect.
