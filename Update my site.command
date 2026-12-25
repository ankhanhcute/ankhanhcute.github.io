#!/bin/zsh
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "${0:A:h}" || exit 1
python3 tools/update.py || { echo; read -k1 "?Press any key to close."; exit 1; }
if git remote get-url origin >/dev/null 2>&1; then
  git add -A
  if git diff --cached --quiet; then echo "The website is already up to date."
  elif read -q "?Put these changes on your public website now? (y/n) "; then
    echo; git commit -qm "Update site" && git push && echo "Done! Your site updates in a minute or two."
  else echo; echo "OK, nothing was published."; fi
else echo "Saved on your Mac. The site is not on GitHub yet."; fi
open index.html
