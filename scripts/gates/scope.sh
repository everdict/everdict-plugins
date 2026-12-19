#!/bin/sh
# w5: the change stays inside the allowed paths.
# Usage: scope.sh <baseline commit> <allowed path>...
# An allowed path ending in / allows everything under it; any other names one file.
base=$1
shift
git cat-file -e "$base^{commit}" 2>/dev/null || { echo "GATE-SCOPE-NO-BASELINE $base"; exit 1; }
changed=$( (git diff --name-only "$base"; git ls-files --others --exclude-standard) | sort -u)
outside=""
for file in $changed; do
  allowed=no
  for path in "$@"; do
    case $path in
      */) case $file in "$path"*) allowed=yes ;; esac ;;
      *) [ "$file" = "$path" ] && allowed=yes ;;
    esac
  done
  [ "$allowed" = yes ] || outside="$outside $file"
done
if [ -n "$outside" ]; then
  echo "GATE-SCOPE-OUTSIDE$outside" | tail -n 60
  exit 1
fi
echo "GATE-SCOPE-OK"
