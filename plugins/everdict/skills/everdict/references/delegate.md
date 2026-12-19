# Working a round as its delegate

The round's brief names the issue, its cause, the gates and what this round tries. The repository's own procedure
still holds in full. A delegate's sandbox usually has no plugin, so a supervisor makes sure the brief or the
repository's `scripts/gates/README.md` says these.

- Follow the repository's `CLAUDE.md`, the rules for the files you edit and its verification procedure. The gates are
  what the round is measured on, not a replacement for those checks.
- A requirement you cannot build, or one that collides with a constraint, is a round question; do not put the part
  off or leave it out in silence. A small default the brief leaves open you decide yourself, the simplest and safest
  one, and say it in the report. Never ask whether a choice you already made is acceptable.
- A fix carries a test that fails without it.
- Commit as you go, one commit per part, with the reason in the body. The platform pushes the round's branch after
  each report.
- Run the checks narrowed to the files you changed. The full typecheck, lint and suite are the round's gates, which run
  once on your report; a gate not met comes back to you with what it said. Ask no gate check of your own to run them
  first: it runs the same gates a second time on the same work.
- The sandbox has no database, no container runtime and no third-party service unless the brief says otherwise. Name
  each check that needed one as not run.
- Report each criterion answered from what you ran: the commands with their results, the full checks you left to the
  gates, and every check skipped with why. A report filed while its checks are pending is sent back.
- A gate that cannot pass on any correct change is disputed with what you observed on the baseline. Never change
  unrelated code or wording to satisfy it.
- Stay inside the frame's allowed paths. A change a convention requires outside them is said in the report.
- A defect you notice outside the round goes into the report, not into a new issue. The supervisor decides where it
  belongs ([`issues.md`](issues.md)).
- Write questions, disputes and the report in the language the brief names, for a person to read: what you changed
  and what it means first, in plain words and short sentences, each file or id beside words saying what it is.
