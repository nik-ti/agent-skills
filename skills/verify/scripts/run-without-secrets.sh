#!/bin/sh
# Runs any command on a throwaway copy of the current project, with no secrets or live data.
# This keeps test runs from reaching real customers or money by accident.
# Usage, from the project root: run-without-secrets.sh npm test
set -eu

[ "$#" -gt 0 ] || { echo "Usage: run-without-secrets.sh <command> [arguments]" >&2; exit 64; }
command -v rsync >/dev/null 2>&1 || { echo "rsync is required" >&2; exit 1; }

PROJECT_FOLDER="$(pwd -P)"
TEMPORARY_FOLDER="$(mktemp -d)"
trap 'rm -rf "$TEMPORARY_FOLDER"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
PROJECT_COPY="$TEMPORARY_FOLDER/project"
mkdir -p "$PROJECT_COPY" "$TEMPORARY_FOLDER/home"

rsync -a \
  --include='.env.example' \
  --exclude='.env*' --exclude='.dev.vars*' --exclude='.git' --exclude='.vercel' \
  --exclude='node_modules' --exclude='.venv' --exclude='venv' --exclude='.next' \
  --exclude='target' --exclude='dist' --exclude='build' --exclude='output' \
  --exclude='*.pem' --exclude='*.key' --exclude='*credentials*.json' --exclude='*token*.json' \
  --exclude='*.session' --exclude='*.session-journal' --exclude='*.db' --exclude='*.sqlite*' \
  "$PROJECT_FOLDER/" "$PROJECT_COPY/"

for dependency_folder in node_modules .venv venv; do
  if [ -d "$PROJECT_FOLDER/$dependency_folder" ]; then
    ln -s "$PROJECT_FOLDER/$dependency_folder" "$PROJECT_COPY/$dependency_folder"
  fi
done

cd "$PROJECT_COPY"
set +e
env -i HOME="$TEMPORARY_FOLDER/home" PATH="$PATH" LANG="${LANG:-C.UTF-8}" CI=1 NODE_ENV=test "$@"
exit_code=$?
set -e
exit "$exit_code"
