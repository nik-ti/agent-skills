#!/bin/sh
# Makes the locked-down Breaker agent available to Claude Code on this machine.
# Safe to run repeatedly. Claude Code needs a new session the first time it is installed.
set -eu

SCRIPTS_FOLDER="$(CDPATH= cd -- "$(dirname "$0")" && pwd -P)"
AGENT_FILE="$(CDPATH= cd -- "$SCRIPTS_FOLDER/../agents" && pwd -P)/verify-breaker.md"
INSTALLED_AGENT="$HOME/.claude/agents/verify-breaker.md"

mkdir -p "$HOME/.claude/agents"
if [ "$(readlink "$INSTALLED_AGENT" 2>/dev/null || true)" = "$AGENT_FILE" ]; then
  echo "already installed"
else
  ln -sfn "$AGENT_FILE" "$INSTALLED_AGENT"
  echo "installed: start a new Claude session before using the Breaker"
fi
