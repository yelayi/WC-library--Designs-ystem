#!/usr/bin/env bash
# safety_check.sh — runs pre-push checks, pushes only if all pass.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# ---------------------------------------------------------------------------
# Mirror all console output to a temp file.
#   - On failure: the temp file is renamed to out.txt so you can inspect it.
#   - On success: the temp file is removed, so no file is left behind.
# ---------------------------------------------------------------------------
LOG_FILE="$(mktemp)"
cleanup() {
  local rc=$?
  if (( rc != 0 )); then
    mv -f "$LOG_FILE" out.txt
  else
    rm -f "$LOG_FILE"
  fi
}
trap cleanup EXIT

exec > >(tee "$LOG_FILE") 2>&1

RED=$'\033[0;31m'; GREEN=$'\033[0;32m'; BLUE=$'\033[0;34m'
BOLD=$'\033[1m'; DIM=$'\033[2m'; RESET=$'\033[0m'

declare -a FAILED=()
declare -A OUTPUT=()

run_step() {
  local name="$1"; shift
  printf '\n%s▶ %s%s\n' "$BLUE" "$name" "$RESET"
  printf '  %s$ %s%s\n' "$DIM" "$*" "$RESET"

  local out
  out=$("$@" 2>&1)      # capture, don't redirect
  local rc=$?           # grab immediately, before anything can clobber it

  if (( rc == 0 )); then
    printf '  %s✔ %s passed%s\n' "$GREEN" "$name" "$RESET"
  else
    printf '  %s✘ %s failed (exit %d)%s\n' "$RED" "$name" "$rc" "$RESET"
    FAILED+=("$name")
    OUTPUT["$name"]="$out"
  fi
  return 0
}

printf '%s%s Running pre-push checks %s\n' "$BOLD" "$BLUE" "$RESET"

# If format/lint scripts are defined in package.json, run them, otherwise skip gracefully
if npm run | grep -q " format$"; then
  run_step "format"     npm run format
fi
if npm run | grep -q " lint$"; then
  run_step "lint"       npm run lint
fi
run_step "type-check" npm run type-check
run_step "tests"      npm run test:run
run_step "build"      npm run build

if (( ${#FAILED[@]} > 0 )); then
  printf '\n%s%s✘ %d step(s) failed — aborting push%s\n' \
    "$BOLD" "$RED" "${#FAILED[@]}" "$RESET"

  for name in "${FAILED[@]}"; do
    printf '\n%s%s── %s output ──%s\n' "$BOLD" "$RED" "$name" "$RESET"
    if [[ -n "${OUTPUT[$name]:-}" ]]; then
      printf '%s\n' "${OUTPUT[$name]}" | sed 's/^/  /'
    else
      printf '  (command produced no output)\n'
    fi
  done
  exit 1
fi

printf '\n%s%s✔ All checks passed%s\n\n' "$BOLD" "$GREEN" "$RESET"

# --- git push ---
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  printf '%s✘ Not inside a git repository.%s\n' "$RED" "$RESET"
  exit 1
fi

# Refuse to push when there are uncommitted changes to tracked files.
# (Untracked files — e.g. a stale out.txt — are ignored on purpose.)
if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  printf '%s✘ Uncommitted changes detected — commit or stash them before pushing.%s\n' \
    "$RED" "$RESET"
  git status --short --untracked-files=no | sed 's/^/   /'
  exit 1
fi

UPSTREAM="$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null || true)"
if [[ -z "$UPSTREAM" ]]; then
  branch="$(git rev-parse --abbrev-ref HEAD)"
  printf '%s✘ No upstream set for branch %s%s\n' "$RED" "$branch" "$RESET"
  printf '   Run: git push -u origin %s\n' "$branch"
  exit 1
fi

printf '%s▶ git push%s (%s)\n' "$BLUE" "$RESET" "$UPSTREAM"
if git push; then
  printf '\n%s%s✔ Push successful%s\n\n' "$BOLD" "$GREEN" "$RESET"
else
  printf '\n%s%s✘ git push failed%s\n\n' "$BOLD" "$RED" "$RESET"
  exit 1
fi
