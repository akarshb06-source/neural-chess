#!/bin/bash
cd "$(dirname "$0")" || exit 1
printf '\n  NEURAL CHESS\n  Starting your local game...\n\n'
if ! command -v npm >/dev/null 2>&1; then
  printf 'Node.js is required. Install it from https://nodejs.org/ and try again.\n'
  read -r -p 'Press Return to close.'
  exit 1
fi
if [ ! -d node_modules ]; then npm install || exit 1; fi
printf 'Open the Local address shown below in your browser.\nKeep this window open while you play. Press Ctrl-C to stop.\n\n'
npm run dev
