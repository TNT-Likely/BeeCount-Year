#!/bin/zsh
set -eu
report="$HOME/Library/Application Support/BeeCount/YearLocal/BeeCount-2026.html"
if [[ ! -r "$report" ]]; then
  print '尚无 2026 本地年报。请先在 BeeCount-Year 项目运行 python3 year.py。'
  exit 1
fi
/usr/bin/open "$report"
