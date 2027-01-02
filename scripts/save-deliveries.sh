#!/usr/bin/env bash
# Pushes what has been delivered (digests/delivery-state.json) from the delivery job. It runs right after the
# messages and again at the end: a job that is cut off in between would otherwise send them again.
set -euo pipefail

git config user.name "github-actions[bot]"
git config user.email "github-actions[bot]@users.noreply.github.com"
git add digests/
git diff --cached --quiet || git commit -m "chore: record deliveries"
# Also a commit whose push failed earlier in the job.
[ -n "$(git log '@{upstream}..')" ] || exit 0
# A push that meets another one is tried again.
for attempt in 1 2 3; do
  git pull --rebase && git push && exit 0
  [ "$attempt" = 3 ] || sleep 5
done
exit 1
