#!/bin/sh
# w2: the repository's one check (scripts/check.mjs): manifests parse and agree, every tool the markdown names is
# served at the pinned commit, every variable an MCP config reads is documented. `claude plugin validate` runs too
# where the Claude Code CLI is installed (and the tests of the review skill's REVIEW.json check run, node --test); a sandbox without it says so and is judged on check.mjs alone.
node scripts/check.mjs || exit 1
node --test scripts/check-review-json.test.mjs scripts/check.test.mjs || exit 1
if command -v claude >/dev/null 2>&1; then
  claude plugin validate . || exit 1
else
  echo "GATE-CHECK-NO-CLAUDE-CLI: claude plugin validate skipped"
fi
echo "GATE-CHECK-OK"
