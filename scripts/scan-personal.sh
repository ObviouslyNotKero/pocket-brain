#!/usr/bin/env bash

root=$(git rev-parse --show-toplevel) || exit 2
cd "$root" || exit 2

skipped() {
  case "$1" in
    package-lock.json | */package-lock.json | node_modules/* | */node_modules/* | assets/* | */assets/*) return 0 ;;
  esac
  return 1
}

pushed_commits() {
  local lref lsha rref rsha
  while read -r lref lsha rref rsha; do
    [[ $lsha =~ ^0+$ ]] && continue
    if [[ $rsha =~ ^0+$ ]] || ! git cat-file -e "$rsha^{commit}" 2>/dev/null; then
      git rev-list "$lsha" --not --remotes
    else
      git rev-list "$rsha..$lsha"
    fi
  done | sort -u
}

write_added_lines() {
  git -c core.quotePath=false log --stdin --no-walk -p -U0 --no-color --no-ext-diff --no-textconv \
    --diff-merges=first-parent --src-prefix=a/ --dst-prefix=b/ --format='commit %h' |
    awk -v out="$1" '
      function open_file(path) {
        if (file != "") close(file)
        file = ""
        if (path == "") return
        file = out "/" ++count
        print count "\t" sha "/" path
        printf "" > file
        written = 0
      }
      /^commit / { sha = $2; hunk = 0; open_file(""); next }
      /^diff --git / { hunk = 0; open_file(""); next }
      !hunk && /^\+\+\+ / {
        path = substr($0, 5)
        sub(/\t$/, "", path)
        open_file(path ~ /^b\// ? substr(path, 3) : "")
        next
      }
      /^@@ / { hunk = 1; split($3, range, ","); line = substr(range[1], 2) + 0; next }
      hunk && /^\+/ && file != "" {
        while (written < line - 1) { print "" > file; written++ }
        print substr($0, 2) > file
        written = line
        line++
      }
    '
}

files=()
if [ "$1" = "--pushed" ]; then
  tmp=$(mktemp -d) || exit 2
  trap 'rm -rf "$tmp"' EXIT
  mkdir "$tmp/raw" "$tmp/tree" || exit 2
  commits=$(pushed_commits)
  [ -n "$commits" ] && added=$(echo "$commits" | write_added_lines "$tmp/raw")
  while IFS=$'\t' read -r n f; do
    skipped "${f#*/}" && continue
    mkdir -p "$tmp/tree/$(dirname "$f")" && mv "$tmp/raw/$n" "$tmp/tree/$f" && files+=("$f")
  done <<<"$added"
  cd "$tmp/tree" || exit 2
else
  while IFS= read -r -d '' f; do
    skipped "$f" || { [ -f "$f" ] && files+=("$f"); }
  done < <(git ls-files -z --cached)
fi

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
  if [ -f "$root/.personal-words" ]; then
    words=$(grep -vE '^[[:space:]]*(#|$)' "$root/.personal-words" | sed -E 's/^[[:space:]]+//; s/[[:space:]]+$//')
    [ -n "$words" ] && grep -nHIoiwF -e "$words" -- "${files[@]}" |
      sed -E 's/^([^:]+:[0-9]+):(.*)$/\1: personal word \2/'
  fi
)

if [ -n "$found" ] && [ -n "$tmp" ]; then
  found=$(echo "$found" | sed -E 's/^([0-9a-f]+)\/([^:]+:[0-9]+):/\2 (commit \1):/')
fi

if [ -n "$found" ]; then
  echo "Personal data scan failed. Remove these before you push:"
  echo "$found" | sed 's/^/  /'
  exit 1
fi
echo "Personal data scan passed (${#files[@]} files)."
