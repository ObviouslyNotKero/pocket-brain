#!/usr/bin/env bash

root=$(git rev-parse --show-toplevel) || exit 2
cd "$root" || exit 2

files=()
while IFS= read -r -d '' f; do
  case "$f" in
    package-lock.json | */package-lock.json | node_modules/* | */node_modules/* | assets/* | */assets/*) continue ;;
  esac
  [ -f "$f" ] && files+=("$f")
done < <(git ls-files -z --cached)

[ ${#files[@]} -eq 0 ] && { echo "Personal data scan passed (no files)."; exit 0; }

found=$(
  grep -nHIoE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' -- "${files[@]}" |
    grep -viE ':(noreply@anthropic\.com|[^:@]+@([A-Za-z0-9-]+\.)*example\.(com|org|net)|[^:@]+@[A-Za-z0-9.-]+\.(example|test|invalid))$' |
    sed -E 's/^([^:]+:[0-9]+):(.*)$/\1: email address \2/'
  grep -nHIoE '[A-Za-z0-9_-]{25,}' -- "${files[@]}" |
    awk -F: '{
      n = split($NF, part, /[-_]/)
      for (i = 1; i <= n; i++) if (part[i] ~ /[A-Z]/ && part[i] ~ /[a-z]/ && part[i] ~ /[0-9]/) { print $1 ":" $2 ": Google-style ID " $NF; break }
    }'
  grep -nHIoE '[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com' -- "${files[@]}" |
    sed -E 's/^([^:]+:[0-9]+):(.*)$/\1: Google client ID \2/'
  if [ -f .personal-words ]; then
    words=$(grep -vE '^[[:space:]]*(#|$)' .personal-words | sed -E 's/^[[:space:]]+//; s/[[:space:]]+$//')
    [ -n "$words" ] && grep -nHIoiwF -e "$words" -- "${files[@]}" |
      sed -E 's/^([^:]+:[0-9]+):(.*)$/\1: personal word \2/'
  fi
)

if [ -n "$found" ]; then
  echo "Personal data scan failed. Remove these before you push:"
  echo "$found" | sed 's/^/  /'
  exit 1
fi
echo "Personal data scan passed (${#files[@]} files)."
