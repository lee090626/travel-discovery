#!/bin/sh
# Lint only files changed from $LINT_BASE (default: main), committed, uncommitted, or untracked.
# Existing code predates Biome; new or edited files must pass.
base=${LINT_BASE:-main}
changed=$(git -c core.quotePath=false diff --name-only --diff-filter=d "$base") || { echo "lint-changed: cannot diff against $base" >&2; exit 1; }
files=$( { [ -n "$changed" ] && echo "$changed"; git -c core.quotePath=false ls-files --others --exclude-standard; } | sort -u)
[ -z "$files" ] && { echo "lint-changed: no files changed from $base"; exit 0; }
echo "lint-changed: checking files changed from $base:"
echo "$files" | sed 's/^/  /'
# One path per line: split on newlines only, no globbing ([id] routes, spaces, Korean names).
set -f
IFS='
'
exec npx biome lint --no-errors-on-unmatched --files-ignore-unknown=true -- $files
