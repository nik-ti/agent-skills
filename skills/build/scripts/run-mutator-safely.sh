#!/bin/sh
# Runs mutator through the verify skill's no-secrets runner, on a throwaway project copy.
# Mutator can flip safety checks while re-running tests, so real credentials must be out of reach.
# Usage, from the project root: run-mutator-safely.sh --test-command "npm test" src/file.ts
set -eu

SCRIPTS_FOLDER="$(CDPATH= cd -- "$(dirname "$0")" && pwd)"
MUTATOR="$HOME/.local/share/code-quality-tools/bin/mutator"
[ -x "$MUTATOR" ] || sh "$SCRIPTS_FOLDER/install-quality-tools.sh"
exec sh "$SCRIPTS_FOLDER/../../verify/scripts/run-without-secrets.sh" "$MUTATOR" "$@"
