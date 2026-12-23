# Working together through Everdict

Several people work the same workspace at once, each from their own agent: Claude Code, Codex, Antigravity, Gemini
CLI or Cursor. None of those sessions can see the others. Everdict is the one place they all see, so it has to hold
what each session is doing while it is doing it, not only after it is done. A session that keeps its work to itself
makes the next one guess, start the same thing twice, or overwrite a decision.

The server records who did each write: the person whose key the session holds, and the time. It does not record which
agent or model wrote it, which branch it was on, or why. Those you write down yourself.

## 1. Before you start: read what the others are doing
- `get_me`: who you are here, and what your key may do.
- `list_activity`: what changed in the workspace recently. Narrow it with `kinds` when you know what you are looking
  for (`issue.created`, `evaluation.settled`).
- `list_issues` for the product or team, with `status` in_progress and in_review: what is already held, and by
  whom. `get_issue` on the one you are about to touch: its assignee, its revision, and the evolutions working
  it.
- `get_project` on the project it is in, and its last updates (`list_project_updates`): the outcome the others are
  working toward, and what they last said of it ([`goals.md`](goals.md)).
- `list_comments` on that issue: the last thing someone said about it is usually what you need to know.
- `get_task_context` with the anchors you are touching (the product, the issue, the composition): what the workspace
  already learned there.

If someone else holds the work (it is assigned to them, it is in_progress, or an evolution on it is open), do not
start it. Say so to the person, and offer to ask the holder with `write_comment`, naming them in `mentions`.

## 2. Claim the work before you do it
A claim is what keeps two sessions off the same issue.
- `update_issue` with `assignee` set to your own id (from `get_me`) and `expectedRevision` set to the revision you
  read. Then `set_issue_status` to in_progress, unless an evolution will work it: opening one does that by
  itself.
- A 409 means someone moved the issue after you read it. Read it again and decide with the person; never resend the
  same update over theirs.
- Work that has no issue yet gets one first (`create_issue`, or `file_product_issue` for a failure in a product, after
  loading the [`file-issue`](../../file-issue/SKILL.md) skill), so there is something to claim and something the others
  can find.
- `set_watch` on the issue, so that what the others write about it reaches the person.

## 3. Write as you go
The others read the issue, not your conversation. Comment on the issue (`write_comment`) when any of these happens:
- you started, and what you plan to do
- you decided something another person could have decided differently, and why
- you are blocked, and on what
- a pull request opened, an evaluation settled, or a verdict was recorded
- you stop for now, and where the work stands

Write it in the language of the person's `locale` (`get_profile`), as everything you create in Everdict. Write it
for a person who was not there, so that it reads at once:
- what happened and what it means for them first, then why, then what comes next;
- plain words and short sentences, one point to each; a term they may not know said in words first, and an id, a
  file or a commit only beside words saying what it is;
- a number with its unit and what it is compared with; a list, a table or a chart only where it reads easier;
- read again as that person, and rewritten where it does not read, as is text already written that reads badly.

End every comment with one line saying
where it came from, so a reader can tell the agents apart and find the code:

```
via <agent> (<model>) · <repository>@<branch> <short commit>
```

for example `via Codex (gpt-5.5) · everdict-api@fix/verdict-audit 3f9c2a1`. Leave out what you do not know; do not
guess a model's name.

Link the record, not only the words:
- a pull request: `link_issue_pull_request`
- an issue it came from, blocks or duplicates: `link_issue`, whose `note` says how they relate
- a failure: `file_product_issue` with the `revision`, the case `run` and the `verdict` it rests on

## 4. Share what you learned
A lesson the next person needs is a knowledge entry, not a comment:
- Search first: `list_knowledge_entries` with `q`, or `get_task_context`. An entry that says something else about
  the same thing is replaced with `supersedes`, never written twice.
- `create_knowledge_entry` with `visibility` `workspace`. Its default is `private`: only you would see it.
- Pin it to what it is about (`pins`) and cite what backs it (`evidence`), so `get_task_context` finds it for the next
  person working there.
- Change an entry with `update_knowledge_entry` and its `expectedRevision`, as with an issue.

## 5. Hand off, and leave the work readable
- When you stop and someone else will go on, say so in a comment: what is done, what is left, which branch and commit
  hold it. Assign it to them (`update_issue`, with a `reason`) only when they agreed; otherwise clear the assignee so
  the issue reads as free.
- When you will not come back to work you claimed, release it the same way. A claim nobody works is worse than none.
- Before the session ends, every issue you touched should say where it stands.

## 6. Writes are still the person's to agree to
Everything above is a write. The rule in the skill still holds: say each one to the person in one line and do it
when they agree, unless they asked for exactly that. A person can agree once for the whole of this practice ("keep
Everdict up to date as we go"); then comment, link and claim without asking each time, but still ask before you
assign work to someone else, cancel, resolve, or write a workspace knowledge entry. Keeping the project of the work in
hand true needs no such agreement; what still does is the table in [`goals.md`](goals.md).
