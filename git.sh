#!/usr/bin/env sh

# 确保脚本抛出遇到的错误
set -e

cd "$(dirname "$0")"
npm run typecheck
npm test
git diff --check
git add -A
git commit -m "${1:-Update cga.js}"
git push origin HEAD
