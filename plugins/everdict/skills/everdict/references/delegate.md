# Working a round as its delegate

The round's brief names the issue, its cause, the gates and what this round tries. The repository's own procedure
still holds in full. A delegate's sandbox usually has no plugin, so a supervisor makes sure the brief or the
repository's `scripts/gates/README.md` says these.

- The only check you run is the tests of the files you changed, each test file by its path: no tests of other files
  that use yours (`vitest related`), whole folder, typecheck, lint, build or gate script (owner, 2026-12-30). The
  round's gates run once on your report by themselves, and a gate not met comes back to you with what it said. Ask no
  gate check of your own to run them first: it runs the same gates a second time on the same work.
- Follow the repository's `CLAUDE.md` and the rules for the files you edit. Of its verification procedure, do the
  reading steps.
- A requirement you cannot build, or one that collides with a constraint, is a round question; do not put the part
  off or leave it out in silence. A small default the brief leaves open you decide yourself, the simplest and safest
  one, and say it in the report. Never ask whether a choice you already made is acceptable.
- A fix carries a test that fails without it.
- Commit as you go, one commit per part, with the reason in the body. The platform pushes the round's branch after
  each report.
- The sandbox has no database, no container runtime and no third-party service unless the brief says otherwise.
- Report what you changed and the tests you ran with their results. A criterion only a check you do not run can decide
  is answered "unknown".
- A gate that cannot pass on any correct change is disputed with what you observed on the baseline. Never change
  unrelated code or wording to satisfy it.
- Stay inside the frame's allowed paths. A change a convention requires outside them is said in the report.
- A defect you notice outside the round goes into the report, not into a new issue. The supervisor decides where it
  belongs ([`issues.md`](issues.md)).
- Write questions, disputes and the report in the language the brief names, for a person to read: what you changed
  and what it means first, in plain words and short sentences, each file or id beside words saying what it is.
