#!/usr/bin/env bash
set -euo pipefail
IFS=$'\n\t'

script_file="$(readlink --canonicalize "$0")"
devcontainer_dir="$(dirname "$script_file")"

# Run user script if it exists
user_script_file="$devcontainer_dir/post-create-user.sh"
if [ -f "$user_script_file" ]; then
	# shellcheck disable=SC1090
	. "$user_script_file"
fi

# Install pnpm dependencies
pnpm install \
	--frozen-lockfile
