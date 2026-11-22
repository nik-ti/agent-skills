#!/bin/sh
# Runs mutator on a throwaway copy of the current project, with no secrets or live data.
# Mutator can flip safety checks while re-running tests, so real credentials must be out of reach.
# Usage, from the project root: run-mutator-safely.sh --test-command "npm test" src/file.ts
set -eu

PROJECT_FOLDER="$(pwd -P)"
MUTATOR="$HOME/.local/share/code-quality-tools/bin/mutator"
[ -x "$MUTATOR" ] || sh "$(dirname "$0")/install-quality-tools.sh"
command -v rsync >/dev/null 2>&1 || { echo "rsync is required" >&2; exit 1; }

TEMPORARY_FOLDER="$(mktemp -d)"
trap 'rm -rf "$TEMPORARY_FOLDER"' EXIT INT TERM
PROJECT_COPY="$TEMPORARY_FOLDER/project"
mkdir -p "$PROJECT_COPY" "$TEMPORARY_FOLDER/home"

rsync -a \
  --include='.env.example' \
  --exclude='.env*' --exclude='.dev.vars*' --exclude='.git' --exclude='.vercel' \
  --exclude='node_modules' --exclude='.venv' --exclude='venv' --exclude='.next' \
  --exclude='target' --exclude='dist' --exclude='build' --exclude='output' \
  --exclude='*.pem' --exclude='*.key' --exclude='*credentials*.json' --exclude='*token*.json' \
  --exclude='*.session' --exclude='*.db' --exclude='*.sqlite*' \
  "$PROJECT_FOLDER/" "$PROJECT_COPY/"

for dependency_folder in node_modules .venv venv; do
  if [ -d "$PROJECT_FOLDER/$dependency_folder" ]; then
    ln -s "$PROJECT_FOLDER/$dependency_folder" "$PROJECT_COPY/$dependency_folder"
  fi
done

cd "$PROJECT_COPY"
env -i HOME="$TEMPORARY_FOLDER/home" PATH="$PATH" LANG="${LANG:-C.UTF-8}" CI=1 NODE_ENV=test \
  "$MUTATOR" "$@"
