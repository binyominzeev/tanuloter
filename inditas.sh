#!/bin/sh
set -eu
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
if [ ! -x "$DIR/node_modules/.bin/electron" ] || [ ! -f "$DIR/node_modules/markdown-it/dist/markdown-it.min.js" ]; then
  message="A Tanulótér indításához előbb telepíteni kell a függőségeket. Nyiss terminált a mappában, és futtasd: npm install"
  if command -v zenity >/dev/null 2>&1; then
    zenity --error --title="Tanulótér" --text="$message"
  elif command -v kdialog >/dev/null 2>&1; then
    kdialog --error "$message" --title "Tanulótér"
  else
    printf '%s\n' "$message" >&2
  fi
  exit 1
fi
cd "$DIR"
exec "$DIR/node_modules/.bin/electron" "$DIR"
