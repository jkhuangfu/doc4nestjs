#!/usr/bin/env bash
# Sync NextDoc4j/nextdoc4j's nextdoc4j-ui directory into web/ via git subtree.
#
# Usage:
#   ./scripts/pull-upstream-ui.sh
#   ./scripts/pull-upstream-ui.sh --skip-check
#   UPSTREAM_DIR=/tmp/nd4j-upstream ./scripts/pull-upstream-ui.sh
#
# Cross-platform: macOS / Linux / Windows Git Bash / MSYS2 / Cygwin.

set -euo pipefail

UPSTREAM_URL="${UPSTREAM_URL:-https://github.com/NextDoc4j/nextdoc4j.git}"
UPSTREAM_BRANCH="${UPSTREAM_BRANCH:-master}"
UPSTREAM_DIR="${UPSTREAM_DIR:-}"
SKIP_CHECK=0

for arg in "$@"; do
  case "$arg" in
    --skip-check) SKIP_CHECK=1 ;;
    -h|--help)
      printf '%s\n' \
        "Sync NextDoc4j/nextdoc4j's nextdoc4j-ui directory into web/ via git subtree." \
        '' \
        'Usage:' \
        '  ./scripts/pull-upstream-ui.sh' \
        '  ./scripts/pull-upstream-ui.sh --skip-check' \
        '  UPSTREAM_DIR=/tmp/nd4j-upstream ./scripts/pull-upstream-ui.sh' \
        '' \
        'Cross-platform: macOS / Linux / Windows Git Bash / MSYS2 / Cygwin.'
      exit 0
      ;;
    *)
      echo "Unknown argument: $arg" >&2
      exit 1
      ;;
  esac
done

case "$(uname -s 2>/dev/null || echo unknown)" in
  MINGW*|MSYS*|CYGWIN*)
    if command -v cygpath >/dev/null 2>&1; then
      repo_root="$(cd "$(cygpath -u "$(git rev-parse --show-toplevel)")" && pwd)"
    else
      repo_root="$(cd "$(git rev-parse --show-toplevel)" && pwd)"
    fi
    ;;
  *)
    script_dir="${BASH_SOURCE[0]%/*}"
    if [ "$script_dir" = "${BASH_SOURCE[0]}" ]; then
      script_dir="."
    fi
    repo_root="$(cd "$script_dir/.." && pwd)"
    ;;
esac
cd "$repo_root"

if [ -z "$UPSTREAM_DIR" ]; then
  UPSTREAM_DIR="$repo_root/.git/nd4j-upstream"
fi

if [ ! -d .git ]; then
  echo "Error: not inside a git repository: $repo_root" >&2
  exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "Error: working tree is not clean. Commit or stash changes before syncing." >&2
  git status --short >&2
  exit 1
fi

env_backup="web/.env.development"
backup_file="$repo_root/.git/doc4nestjs-env-development.bak"
if [ -z "${UPSTREAM_DIR:-}" ] || [ "$UPSTREAM_DIR" = "${TMPDIR:-/tmp}/nd4j-upstream" ]; then
  UPSTREAM_DIR="$repo_root/.git/nd4j-upstream"
fi

cleanup() {
  if [ -f "$backup_file" ]; then
    if [ -f "$env_backup" ]; then
      cp -f "$backup_file" "$env_backup"
    fi
    rm -f "$backup_file"
  fi
}
trap cleanup EXIT

echo "[1/6] Preparing upstream cache: $UPSTREAM_DIR"
if [ ! -d "$UPSTREAM_DIR/.git" ]; then
  if [ -e "$UPSTREAM_DIR" ]; then
    rm -rf "$UPSTREAM_DIR"
  fi
  git clone --quiet "$UPSTREAM_URL" "$UPSTREAM_DIR"
fi

(
  cd "$UPSTREAM_DIR"
  echo "[2/6] Updating upstream $UPSTREAM_BRANCH"
  git fetch --quiet origin "$UPSTREAM_BRANCH"
  git checkout --quiet -B "$UPSTREAM_BRANCH" "origin/$UPSTREAM_BRANCH"
  git pull --quiet --ff-only origin "$UPSTREAM_BRANCH"

  echo "[3/6] Splitting nextdoc4j-ui -> ui-only"
  git checkout --quiet "$UPSTREAM_BRANCH"
  git branch -D ui-only >/dev/null 2>&1 || true
  git subtree split --prefix=nextdoc4j-ui -b ui-only
  split_sha="$(git rev-parse ui-only)"
  echo "      ui-only = $split_sha"
)

echo "[4/6] Backing up local web/.env.development"
if [ -f "$env_backup" ]; then
  cp -f "$env_backup" "$backup_file"
fi

echo "[5/6] git subtree pull --prefix=web --squash"
git subtree pull --prefix=web "$UPSTREAM_DIR" ui-only --squash

cleanup
trap - EXIT

if [ "$SKIP_CHECK" -eq 0 ]; then
  echo "[6/6] pnpm install + pnpm check"
  pnpm install
  pnpm check
else
  echo "[6/6] Skipped pnpm check"
fi

echo ""
echo "Sync finished. Review changes and commit:"
echo "  git status --short"
echo "  git add -A"
echo '  git commit -m "chore: 同步上游 NextDoc4j UI"'
