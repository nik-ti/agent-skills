#!/usr/bin/env python3
"""Checks every Breaker action before it runs and blocks anything that could leave this computer.
Terminal use is limited to simple curl requests to localhost or a prepared breaker-entry.sh.
Browser pages are limited to localhost. Anything not understood is blocked."""

import json
import os
import shlex
import sys
from urllib.parse import urlsplit

LOCAL_HOSTS = {"localhost", "127.0.0.1"}
CURL_FLAGS_WITHOUT_VALUE = {"-s", "-S", "-i", "-sS", "-Ss", "-si", "-is", "-sSi", "--silent", "--show-error", "--include"}
CURL_FLAGS_WITH_VALUE = {"-X", "--request", "-H", "--header", "-d", "--data", "--data-raw", "-m", "--max-time"}
CURL_FLAGS_THAT_CAN_READ_FILES = {"-H", "--header", "-d", "--data"}
UNQUOTED_SHELL_CHARACTERS = set(";&|<>()$`\\\n*?~{}[]#!=")
DOUBLE_QUOTED_SHELL_CHARACTERS = set("$`\\!")


def block(reason):
    print(f"Blocked by the Breaker safety guard: {reason}", file=sys.stderr)
    raise SystemExit(2)


def has_shell_tricks(command):
    quote = None
    for character in command:
        if quote == "'":
            quote = None if character == "'" else quote
        elif quote == '"':
            if character in DOUBLE_QUOTED_SHELL_CHARACTERS:
                return True
            quote = None if character == '"' else quote
        elif character in "'\"":
            quote = character
        elif character in UNQUOTED_SHELL_CHARACTERS:
            return True
    return quote is not None


def is_local_url(url):
    if any(character in url for character in "\\{}[] \t\r\n"):
        return False
    try:
        parts = urlsplit(url)
        parts.port
    except ValueError:
        return False
    return parts.scheme == "http" and parts.hostname in LOCAL_HOSTS and not parts.username


def check_curl(arguments):
    urls = []
    index = 0
    while index < len(arguments):
        argument = arguments[index]
        if argument in CURL_FLAGS_WITHOUT_VALUE:
            index += 1
        elif argument in CURL_FLAGS_WITH_VALUE:
            if index + 1 >= len(arguments):
                block(f"{argument} needs a value")
            value = arguments[index + 1]
            if argument in CURL_FLAGS_THAT_CAN_READ_FILES and value.startswith("@"):
                block("curl may not read local files")
            index += 2
        elif argument.startswith("-"):
            block(f"curl option {argument} is not allowed")
        else:
            urls.append(argument)
            index += 1
    if len(urls) != 1 or not is_local_url(urls[0]):
        block("curl may only call one http://localhost or http://127.0.0.1 address")


def check_entry_script(path):
    real_path = os.path.realpath(path)
    temporary_roots = {"/tmp", "/private/tmp", "/var/folders", "/private/var/folders"}
    if os.environ.get("TMPDIR"):
        temporary_roots.add(os.path.realpath(os.environ["TMPDIR"]))
    is_temporary = any(real_path.startswith(root.rstrip("/") + "/") for root in temporary_roots)
    if os.path.basename(real_path) != "breaker-entry.sh" or not is_temporary or not os.path.isfile(real_path):
        block("only a prepared breaker-entry.sh in a temporary folder may be run")


def check_terminal(command):
    if has_shell_tricks(command):
        block("use one plain command, and put special characters inside single quotes")
    words = shlex.split(command)
    if words and words[0] == "curl":
        check_curl(words[1:])
    elif len(words) >= 2 and words[0] == "sh":
        check_entry_script(words[1])
    else:
        block("only curl to localhost or sh breaker-entry.sh is allowed")


def check_browser(tool_name, tool_input):
    if tool_input.get("filePath"):
        block("browser tools may not save files")
    url = tool_input.get("url")
    if url is None:
        return
    parts = urlsplit(str(url))
    if parts.scheme not in {"http", "https"} or parts.hostname not in LOCAL_HOSTS or parts.username:
        block(f"{tool_name} may only open localhost pages")


def main():
    try:
        event = json.load(sys.stdin)
        tool_name = event["tool_name"]
        tool_input = event.get("tool_input") or {}
        if tool_name == "Bash":
            check_terminal(tool_input["command"])
        elif tool_name.startswith("mcp__chrome-devtools__"):
            check_browser(tool_name, tool_input)
        else:
            block(f"{tool_name} is not available to the Breaker")
    except SystemExit:
        raise
    except Exception as error:
        block(f"could not check this action ({type(error).__name__})")


if __name__ == "__main__":
    main()
