# Working a round as its delegate

The round's brief names the issue, its cause, the gates and what this round tries. The repository's own procedure
still holds in full. A delegate's sandbox usually has no plugin, so a supervisor makes sure the brief or the
repository's `scripts/gates/README.md` says these.

- Run no check in the turn (owner, 2026-12-30): no test, typecheck, lint, build or gate script, whole or narrowed to one
  file, and ask no gate check. Make the change the plan asks for, write the tests it needs without running them, run
  the repository's formatter once, commit and report. The round's gates run on your report by themselves, and a gate
  not met comes back to you with what it said.
- Follow the repository's `CLAUDE.md` and the rules for the files you edit. Of its verification procedure, do the
  reading steps and skip the ones that run a check.
- A requirement you cannot build, or one that collides with a constraint, is a round question; do not put the part
  off or leave it out in silence. A small default the brief leaves open you decide yourself, the simplest and safest
  one, and say it in the report. Never ask whether a choice you already made is acceptable.
- A fix carries a test that fails without it.
- Commit as you go, one commit per part, with the reason in the body. The platform pushes the round's branch after
  each report.
- The sandbox has no database, no container runtime and no third-party service unless the brief says otherwise.
- Report what you changed and, for each changed behaviour, the test you wrote. A criterion only a check can decide is
  answered "unknown".
- A gate that cannot pass on any correct change is disputed with what you observed on the baseline. Never change
  unrelated code or wording to satisfy it.
- Stay inside the frame's allowed paths. A change a convention requires outside them is said in the report.
- A defect you notice outside the round goes into the report, not into a new issue. The supervisor decides where it
  belongs ([`issues.md`](issues.md)).
- Write questions, disputes and the report in the language the brief names, for a person to read: what you changed
  and what it means first, in plain words and short sentences, each file or id beside words saying what it is.
