#!/bin/sh
# Installs Uncle Bob's crapper, dryer, and mutator code-quality tools if they are missing.
# Works on macOS and Linux, is safe to run repeatedly, and pins the exact versions we reviewed.
# Commands end up in ~/.local/share/code-quality-tools/bin.
set -eu

TOOLS_FOLDER="$HOME/.local/share/code-quality-tools"
COMMANDS_FOLDER="$TOOLS_FOLDER/bin"

find_python() {
  for candidate in python3.13 python3.12 python3.11 python3; do
    if command -v "$candidate" >/dev/null 2>&1 &&
      "$candidate" -c 'import sys, venv, ensurepip; raise SystemExit(not (3, 11) <= sys.version_info[:2] <= (3, 13))' 2>/dev/null; then
      command -v "$candidate"
      return 0
    fi
  done
  return 1
}

install_tool() {
  tool_name="$1"
  reviewed_commit="$2"
  tool_folder="$TOOLS_FOLDER/$tool_name"

  if [ ! -d "$tool_folder/.git" ]; then
    git clone --quiet "https://github.com/unclebob/$tool_name.git" "$tool_folder"
  fi
  if [ "$(git -C "$tool_folder" rev-parse HEAD)" != "$reviewed_commit" ]; then
    git -C "$tool_folder" fetch --quiet origin
    git -C "$tool_folder" checkout --quiet --detach "$reviewed_commit"
    rm -rf "$tool_folder/.venv"
  fi
  if ! "$tool_folder/.venv/bin/python" -c "import $tool_name" >/dev/null 2>&1; then
    rm -rf "$tool_folder/.venv"
    if command -v uv >/dev/null 2>&1; then
      uv venv --quiet --python 3.12 "$tool_folder/.venv"
      uv pip install --quiet --python "$tool_folder/.venv/bin/python" -e "$tool_folder"
    else
      "$PYTHON" -m venv "$tool_folder/.venv"
      "$tool_folder/.venv/bin/pip" install --quiet -e "$tool_folder"
    fi
  fi

  printf '#!/bin/sh\nexec "%s" "$@"\n' "$tool_folder/$tool_name" >"$COMMANDS_FOLDER/$tool_name"
  chmod +x "$COMMANDS_FOLDER/$tool_name"
  echo "ready: $COMMANDS_FOLDER/$tool_name"
}

command -v git >/dev/null 2>&1 || { echo "git is required" >&2; exit 1; }
if ! command -v uv >/dev/null 2>&1; then
  PYTHON="$(find_python)" || { echo "uv, or Python 3.11 to 3.13 with venv, is required" >&2; exit 1; }
fi
mkdir -p "$COMMANDS_FOLDER"

install_tool crapper c757ec79a6c15dc815238bbd9c2f4601eb54d3cc
install_tool dryer 66ff6d21a42c04afcad89c78a80066176d1294b0
install_tool mutator 29afb427129b6bf03699286966fc55ec8a4830d7
