#!/usr/bin/env bash
# Sync NextDoc4j/nextdoc4j's nextdoc4j-ui directory into web/ via git subtree.
#
# Usage:
#   bash ./scripts/pull-upstream-ui.sh
#   bash ./scripts/pull-upstream-ui.sh --source gitee
#   bash ./scripts/pull-upstream-ui.sh --skip-check
#   UPSTREAM_DIR=/tmp/nd4j-upstream bash ./scripts/pull-upstream-ui.sh
#
# Cross-platform: macOS / Linux / Windows Git Bash / MSYS2 / Cygwin.

set -euo pipefail

UPSTREAM_SOURCE="${UPSTREAM_SOURCE:-github}"
UPSTREAM_URL="${UPSTREAM_URL:-}"
UPSTREAM_BRANCH="${UPSTREAM_BRANCH:-master}"
UPSTREAM_DIR="${UPSTREAM_DIR:-}"
AUTO_CLEAN_CACHE=1
SKIP_CHECK=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --skip-check) SKIP_CHECK=1 ;;
    --source) UPSTREAM_SOURCE="${2:-}"; shift ;;
    --source=*) UPSTREAM_SOURCE="${1#--source=}" ;;
    --github) UPSTREAM_SOURCE=github ;;
    --gitee) UPSTREAM_SOURCE=gitee ;;
    -h|--help)
      printf '%s\n' \
        "Sync NextDoc4j/nextdoc4j's nextdoc4j-ui directory into web/ via git subtree." \
        '' \
        'Usage:' \
        '  bash ./scripts/pull-upstream-ui.sh [--source github|gitee] [--skip-check]' \
        '  UPSTREAM_DIR=/tmp/nd4j-upstream bash ./scripts/pull-upstream-ui.sh' \
        '' \
        'Cross-platform: macOS / Linux / Windows Git Bash / MSYS2 / Cygwin.'
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      exit 1
      ;;
  esac
  shift
done

case "$UPSTREAM_SOURCE" in
  github) default_url="https://github.com/NextDoc4j/nextdoc4j.git" ;;
  gitee) default_url="https://gitee.com/nextdoc4j/nextdoc4j.git" ;;
  *)
    echo "Error: unknown upstream source '$UPSTREAM_SOURCE' (expected github or gitee)" >&2
    exit 1
    ;;
esac
UPSTREAM_URL="${UPSTREAM_URL:-$default_url}"

# Avoid hanging indefinitely on a stalled network connection.
export GIT_TERMINAL_PROMPT=0
export GIT_HTTP_LOW_SPEED_LIMIT=1000
export GIT_HTTP_LOW_SPEED_TIME=30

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
  cache_suffix=""
  if [ "$UPSTREAM_SOURCE" = "gitee" ]; then
    cache_suffix="-gitee"
  fi
  UPSTREAM_DIR="$repo_root/.git/nd4j-upstream$cache_suffix"
else
  AUTO_CLEAN_CACHE=0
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

cleanup() {
  if [ -f "$backup_file" ]; then
    if [ -f "$env_backup" ]; then
      cp -f "$backup_file" "$env_backup"
    fi
    rm -f "$backup_file"
  fi
  if [ "$AUTO_CLEAN_CACHE" -eq 1 ] && [ -d "$UPSTREAM_DIR" ]; then
    rm -rf "$UPSTREAM_DIR"
  fi
}
trap cleanup EXIT

echo "[1/6] Preparing upstream cache: $UPSTREAM_DIR"
if [ ! -d "$UPSTREAM_DIR/.git" ]; then
  if [ -e "$UPSTREAM_DIR" ]; then
    rm -rf "$UPSTREAM_DIR"
  fi
  # 只取最新一次提交（--squash 同步不需要上游完整历史），避免 subtree split 重放全部历史。
  if ! git clone --progress --depth=1 --single-branch --branch "$UPSTREAM_BRANCH" \
        --filter=blob:none "$UPSTREAM_URL" "$UPSTREAM_DIR" &&
     ! git clone --progress --depth=1 --single-branch --branch "$UPSTREAM_BRANCH" \
        "$UPSTREAM_URL" "$UPSTREAM_DIR"; then
    echo "Hint: if GitHub is unreachable, try --source gitee." >&2
    exit 1
  fi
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

echo "*********************************"
echo "同步上游 NextDoc4j UI 到 web/ 成功"
echo "*********************************"
