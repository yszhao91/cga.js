#!/usr/bin/env sh

# 确保脚本抛出遇到的错误
set -e

cd "$(dirname "$0")"
npm run release:check -- --complete
test "$(git config user.name)" = "yszhao91"
test "$(git config user.email)" = "18748498+yszhao91@users.noreply.github.com"
npm run verify
git diff --check
git add -A
git commit -m "${1:-Update cga.js}"
git push origin HEAD
