#!/bin/sh

set -eu

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ]; then
  echo "Usage: $0 <packet-markdown> [output-html]" >&2
  exit 64
fi

input_path=$1
output_path=${2:-}

if [ ! -f "$input_path" ]; then
  echo "Input packet not found: $input_path" >&2
  exit 66
fi

script_dir=$(CDPATH= cd -- "$(dirname "$0")" && pwd)
repo_root=$(CDPATH= cd -- "$script_dir/.." && pwd)
input_abs=$(CDPATH= cd -- "$(dirname "$input_path")" && pwd)/$(basename "$input_path")
input_rel=${input_abs#"$repo_root"/}

player_dir=$(basename "$(dirname "$input_abs")")
packet_base=$(basename "$input_abs" .md)

if [ -z "$output_path" ]; then
  output_path="$repo_root/exports/player-packets/$player_dir/$packet_base.html"
fi

output_dir=$(dirname "$output_path")
mkdir -p "$output_dir"

title=$(awk '
  /^# / {
    sub(/^# /, "", $0)
    print
    exit
  }
' "$input_abs")

if [ -z "$title" ]; then
  title="$packet_base"
fi

style_file="$repo_root/templates/player-packet-print.css"
template_file="$repo_root/templates/player-packet-html-template.html"
temp_header=$(mktemp)
trap 'rm -f "$temp_header"' EXIT INT TERM HUP

{
  echo "<style>"
  cat "$style_file"
  echo "</style>"
} > "$temp_header"

pandoc \
  "$input_abs" \
  --from=gfm \
  --to=html5 \
  --standalone \
  --embed-resources \
  --resource-path="$repo_root" \
  --template="$template_file" \
  --include-in-header="$temp_header" \
  --metadata title="$title" \
  --metadata packet_source="$input_rel" \
  --output="$output_path"

echo "Exported $input_rel -> ${output_path#$repo_root/}"
