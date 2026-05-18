#!/bin/bash

# Update Speckit CLI + Installed AI Agents
set -e

# See Github release page for latest version: https://github.com/github/spec-kit/releases
uv tool install specify-cli --force --from git+https://github.com/github/spec-kit.git

specify init --here --force  --script sh --ai-skills --ai claude
