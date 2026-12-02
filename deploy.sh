#!/usr/bin/env sh

set -eu
cd "$(dirname "$0")"
npm run docs:build
printf '%s\n' 'Documentation built in docs/.vitepress/dist. Upload that directory through your hosting provider.'
