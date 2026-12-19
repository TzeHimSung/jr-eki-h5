#!/usr/bin/env sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd -- "$SCRIPT_DIR"

fail() {
  echo "Failed to start JR Station Walk." >&2
  exit 1
}

node_version_ok() {
  ver=$("$1" -p 'process.versions.node' 2>/dev/null || true)
  [ -n "$ver" ] || return 1
  major=${ver%%.*}
  minor=${ver#*.}
  minor=${minor%%.*}
  case "$major:$minor" in
    *[!0-9:]*) return 1 ;;
  esac
  if [ "$major" -gt 22 ]; then
    return 0
  fi
  if [ "$major" -eq 22 ] && [ "$minor" -ge 12 ]; then
    return 0
  fi
  if [ "$major" -eq 20 ] && [ "$minor" -ge 19 ]; then
    return 0
  fi
  return 1
}

ensure_compatible_node() {
  current=$(command -v node 2>/dev/null || true)
  if [ -n "$current" ] && node_version_ok "$current"; then
    return 0
  fi

  search_paths="${PATH:-}:/opt/homebrew/bin:/usr/local/bin:"
  while [ -n "$search_paths" ]; do
    dir=${search_paths%%:*}
    search_paths=${search_paths#*:}
    [ -n "$dir" ] || continue
    candidate="$dir/node"
    if [ -x "$candidate" ] && node_version_ok "$candidate"; then
      PATH="$dir:${PATH:-}"
      export PATH
      return 0
    fi
  done
  return 1
}

ensure_compatible_node || true

if ! command -v node >/dev/null 2>&1; then
  echo "Please install Node.js 24 LTS first." >&2
  exit 1
fi

if [ ! -f "dist/index.html" ]; then
  if ! node_version_ok "$(command -v node)"; then
    echo "Node.js $(node -v) is too old to build. Please install Node.js 24 LTS first." >&2
    fail
  fi
  if ! command -v npm >/dev/null 2>&1; then
    echo "Please install Node.js 24 LTS (including npm) first." >&2
    fail
  fi
  if [ ! -x "node_modules/.bin/vite" ]; then
    npm ci --no-audit --no-fund || fail
  fi
  npm run build || fail
fi

exec node tools/launch.mjs
