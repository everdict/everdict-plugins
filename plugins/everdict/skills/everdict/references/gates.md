# Gates: the repository's own, and the requirement's

A gate is a command that decides one criterion: exit 0 is met. An evolution has two kinds. The ordinary gates are the
repository's, the same for every evolution. The requirement gates are written for this one change.

A repository says what is its own in `scripts/gates/README.md`: the table of its gates, what its gate sandbox lacks,
the kind of requirement gate that works there. Read it before you open an evolution on that repository.

## The gate profile
`scripts/gates/profile.json` names the scripts an evolution's frame runs as its ordinary gates. Everdict reads it at
the baseline commit when the evolution opens and freezes each script's text into the frame, so a later change to a
script reaches only evolutions opened after it. A gate runs on each report, or once before settling (`tier`).

### Writing a gate script
- A helper is named `$(dirname "$0")/<name>`, literally. The frame copies a script with the helpers it finds written
  so, and only those. A script that named its helper through a variable stalled a landing with every other gate met.
- A frozen gate command holds at most 2,000 characters, the script and its helpers together.
- It runs in a checkout of the candidate where dependencies may not be installed, and it must still answer when the
  baseline commit is missing, as in a landing's merge check.
- It exits 0 for met, prints the end of what it ran and one line naming why it failed. A run's tail is all a reviewer
  sees.
- It stops what it runs at least a minute before its `timeoutSeconds`. At that bound the platform kills the script,
  which then prints nothing of where it hung.
- It passes on the default branch as it is. A script red on the baseline makes every evolution opened after it
  unpassable.
- A heap or a concurrency a gate needs is the profile's (`nodeOptions`, `concurrency`), not a frame's amendment.
- It sets no worker count of its own (`--maxWorkers` and the like). The platform sets it from the CPUs the sandbox
  asked for, and a command-line flag overrides that.

### Heavy commands
`scripts/gates/heavy.json` lists the commands a delegate's sandbox refuses, since that sandbox is sized for editing.
The delegate leaves them to the round's gates, which run once on its report. A narrowed command is another command and
is not refused, but the only check a delegate runs is the tests of the files it changed (owner, 2026-12-30).

A supervising session does not run them on its own machine either. That includes a whole typecheck, the whole
suite, a smoke run, and a gate script run on a scratch worktree. Send them to `request_gate_check` with the trial
fix as its `patch`. Run locally only the tests of the files you changed. The machine a session runs on may also host
the platform: its scheduler, its services, the herders' heartbeats. Several sessions running whole checks there at
once starve it. On 2026-12-18 such checks pushed a host with 18 cores to a load of 121. Its scheduler then missed
two nodes' heartbeats and called them down. It moved every herder, and the delegates' sandboxes on them were lost.
Three turns of one evolution ended with no report.

## Requirement gates
A requirement gate states one of the change's failure modes as a check that fails on the baseline and passes on a
fix. The supervisor or a separate agent writes it, never the delegate.

### Writing it
- Derive it from the failure modes: who could bypass what, and what an error, a timeout, a restart, a race, a signal
  that arrives twice, another workspace or a populated table does.
- Carry it as the gate's `files`, which Everdict places before the command runs and removes after it. A command that
  copies a file in itself removes it again whatever the status, so the scope gate does not count it as the
  candidate's.
- It passes the repository's own checks as a file (line length, layout, no unused export), or it breaks the lint gate
  on every candidate.
- It depends on no live service, no person's session, and no timing finer than the difference it measures.
- "Every invariant has a named test" is a completeness check. It is never the only requirement gate.

### Trying it before the loop opens
- On the baseline it fails for the reason it names, and every other assertion passes. Read why, not only that.
- On a trial fix, written in a scratch worktree and thrown away, it passes. A gate no fix can pass is a defect the
  delegate would have to dispute. Prove both through `request_gate_check`, not by running the gate on your own machine
  (see "Heavy commands").
- Run the checks with `request_gate_check`, once with no patch and once with the trial fix as the `patch`, and name
  them as `prechecks` when you open. With two or more requirement gates this matters more: when no precheck covers
  the baseline, the check made on opening stops at the first gate that fails, so the others stay unproven and the
  adoption waits for an admin, its baseline unproven.
- What the gate sandbox cannot run (a container, a cluster, a real store) is the supervisor's check before accepting,
  and the review says so.
