#!/usr/bin/env bash
# Sync NextDoc4j/nextdoc4j's nextdoc4j-ui directory into web/ by replacing the local directory.
# Only web/.env.development is preserved; all other local web/ files match upstream exactly.
#
# Usage:
#   bash ./scripts/pull-upstream-ui.sh
#   bash ./scripts/pull-upstream-ui.sh --source gitee
#   UPSTREAM_DIR=/tmp/nd4j-upstream bash ./scripts/pull-upstream-ui.sh
#
# Cross-platform: macOS / Linux / Windows Git Bash / MSYS2 / Cygwin.

set -euo pipefail

UPSTREAM_SOURCE="${UPSTREAM_SOURCE:-github}"
UPSTREAM_URL="${UPSTREAM_URL:-}"
UPSTREAM_BRANCH="${UPSTREAM_BRANCH:-master}"
UPSTREAM_DIR="${UPSTREAM_DIR:-}"
AUTO_CLEAN_CACHE=1

while [ "$#" -gt 0 ]; do
  case "$1" in
    --source) UPSTREAM_SOURCE="${2:-}"; shift ;;
    --source=*) UPSTREAM_SOURCE="${1#--source=}" ;;
    --github) UPSTREAM_SOURCE=github ;;
    --gitee) UPSTREAM_SOURCE=gitee ;;
    -h|--help)
      printf '%s\n' \
        "Sync NextDoc4j/nextdoc4j's nextdoc4j-ui directory into web/ by replacing the local directory (only web/.env.development is preserved)." \
        '' \
        'Usage:' \
        '  bash ./scripts/pull-upstream-ui.sh [--source github|gitee]' \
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
    repo_root="$(cd "$(git rev-parse --show-toplevel)" && pwd)"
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
tmp_web=""

cleanup() {
  if [ -f "$backup_file" ]; then
    rm -f "$backup_file"
  fi
  if [ -n "$tmp_web" ] && [ -d "$tmp_web" ]; then
    rm -rf "$tmp_web"
  fi
  if [ "$AUTO_CLEAN_CACHE" -eq 1 ] && [ -d "$UPSTREAM_DIR" ]; then
    rm -rf "$UPSTREAM_DIR"
  fi
}
trap cleanup EXIT

echo "[1/5] Preparing upstream cache: $UPSTREAM_DIR"
if [ ! -d "$UPSTREAM_DIR/.git" ]; then
  if [ -e "$UPSTREAM_DIR" ]; then
    rm -rf "$UPSTREAM_DIR"
  fi
  # 只取最新一次提交（subtree split 不需要上游完整历史），避免重放全部历史。
  if ! git clone --progress --no-checkout --depth=1 --single-branch --branch "$UPSTREAM_BRANCH" \
        "$UPSTREAM_URL" "$UPSTREAM_DIR"; then
    echo "Hint: if GitHub is unreachable, try --source gitee." >&2
    exit 1
  fi
fi

(
  cd "$UPSTREAM_DIR"
  echo "[2/5] Updating upstream $UPSTREAM_BRANCH"
  git fetch --quiet origin "$UPSTREAM_BRANCH"
  git checkout --quiet -B "$UPSTREAM_BRANCH" "origin/$UPSTREAM_BRANCH"
  git pull --quiet --ff-only origin "$UPSTREAM_BRANCH"

  echo "[3/5] Splitting nextdoc4j-ui -> ui-only"
  git checkout --quiet "$UPSTREAM_BRANCH"
  git branch -D ui-only >/dev/null 2>&1 || true
  git subtree split --prefix=nextdoc4j-ui -b ui-only
)
split_sha="$(git -C "$UPSTREAM_DIR" rev-parse ui-only)"
echo "      ui-only = $split_sha"

echo "[4/5] Backing up local web/.env.development"
if [ -f "$env_backup" ]; then
  cp -f "$env_backup" "$backup_file"
fi

echo "[5/5] Replacing web/ with upstream nextdoc4j-ui (preserving only .env.development)"
tmp_web="$(mktemp -d "$repo_root/.git/nd4j-web.XXXXXX")"
git -C "$UPSTREAM_DIR" archive "$split_sha" | tar -x -C "$tmp_web"
# 只保留本地备份的 .env.development；上游若带该文件也一并移除。
rm -f -- "$tmp_web/.env.development"
if [ -f "$backup_file" ]; then
  cp -f "$backup_file" "$tmp_web/.env.development"
fi
# 直接删除替换整个 web/ 目录（含 node_modules、残留文件与空目录）。
rm -rf web
mv "$tmp_web" web
tmp_web=""

cleanup
trap - EXIT

echo "*********************************"
echo "*********************************"
echo "同步上游 NextDoc4j UI 到 web/ 成功"
echo "*********************************"
echo "*********************************"
