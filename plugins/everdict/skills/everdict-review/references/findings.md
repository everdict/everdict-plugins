# Findings: kind, severity, and what is critical

A finding is one place in the code with one problem. Many small points about one place are one finding.

## Kind
Choose the one that names why it is a problem.

| `kind` | The problem |
|---|---|
| `plan-missed` | The change does not do what the issue's plan says: a part left out, done differently, or something the plan rules out done anyway. Question 1. |
| `edge-case` | A case that will happen is not handled: an error, a timeout, a restart, a race, an empty or populated table, a value at its limit, a caller that is not the one the author pictured. |
| `test` | A changed behaviour has no test that would fail without it, or a test that cannot fail (asserts what it set up, stubs the thing under test, is skipped). |
| `structure` | The change breaks the repository's own rules: its layout, naming, size limits, the paths a convention says to update together, a rule in its `CLAUDE.md` or skills. Name the rule. |
| `quality` | It works and is still hard to keep: a wrong abstraction, a copy of what exists, a name that misleads, code the next change must work around. |
| `shortcut` | The change passes a check without doing the work: a hard-coded answer, a disabled or loosened test or gate, a suppressed warning, a stub left where a real call belongs, a TODO in place of the part. |

## Severity
| `severity` | Meaning |
|---|---|
| `critical` | One of the four things below, and it can happen in what would be deployed. Blocks the deploy. Carries a `criticalReason`. |
| `major` | A person would send the change back: the plan is missed, or a reachable case gives a wrong result. Fixed soon, holds nothing. |
| `minor` | Worth fixing, and would not hold a release by itself: a missing test of something small, a rule broken with no effect, a quality point. |

## The four criteria of critical
A finding is `critical` only when it meets one of these, and `criticalReason` says which. Each needs the path by which
it happens, from an input or a state someone can reach to the harm, written in `why`.

| `criticalReason` | It is critical when the change… |
|---|---|
| `security` | lets someone see or do what they may not: a missing or wrong permission check, a tenant boundary crossed, a secret written to a log, a response or the repository, unchecked input reaching a command, a query or a path. |
| `data-loss` | loses, overwrites or corrupts stored data, or makes what is stored unreadable: a migration that drops or rewrites rows, a delete with the wrong scope, a changed shape that older rows read back wrongly (read the old rows' shape, not only the new tests). |
| `contract` | breaks what something else relies on: a route, a field, a message, a digest, a stored record's meaning, or the contract in the parent issue, so that a reader already deployed, or one deployed in the order the parent says, fails. |
| `wont-start` | stops the service from building, booting or migrating, or makes a flow every user takes fail every time. |

Not critical, whatever it looks like: a defect nobody can reach, a wrong message, slow code, a missing test, an
untidy change to a trust-critical path with no wrong behaviour. Those are `major` or `minor`.

## Writing one
- `what` says what the code does, `why` says what follows from it (the path to the harm, for a critical one), `fix`
  says what to change, as far as the repository's rules let one say it.
- Order `findings` by harm, critical first. The numbers `plainMistakes` uses are positions in this list.
