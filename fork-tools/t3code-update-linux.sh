#!/usr/bin/env bash
# Fork-only helper: rebuild the custom T3 Code AppImage on Linux and swap it in.
# Usage: bash ~/t3code/fork-tools/t3code-update-linux.sh [repo-path] [appimage-path]
#   defaults: ~/t3code and ~/AppImages/t3_code_beta.appimage
#
# 1. Resets the checkout to origin/<current branch> (the Mac pushes it after t3code-sync).
# 2. vp i, then builds with the glibc ceiling raised to this host's glibc (never committed).
# 3. Waits for T3 Code to quit, backs up ~/.t3/userdata, swaps the AppImage in place.
set -uo pipefail

say() { printf '\n==> %s\n' "$*"; }
fail() { printf '\nt3code-update-linux: %s\n' "$*" >&2; exit 1; }

# Everything runs from main, which bash parses in full before running, because
# the git reset below may rewrite this very file.
main() {
  local repo="${1:-$HOME/t3code}"
  local target="${2:-$HOME/AppImages/t3_code_beta.appimage}"
  cd "$repo" || fail "repo not found: $repo"

  [ -f "$HOME/.config/vite-plus/env" ] && . "$HOME/.config/vite-plus/env"
  [ -f "$HOME/.cargo/env" ] && . "$HOME/.cargo/env"
  command -v vp >/dev/null 2>&1 || fail "vp not found; install Vite+ first."
  command -v cargo >/dev/null 2>&1 || fail "cargo not found; install Rust first."

  local branch
  branch="$(git branch --show-current)"
  [ -n "$branch" ] || fail "detached HEAD."
  say "Updating $branch from origin"
  git fetch origin || fail "git fetch failed."
  git reset --hard "origin/$branch" || fail "git reset failed."
  say "At $(git log --oneline -1)"

  vp i || fail "vp i failed."

  local glibc ceiling_file="scripts/linux-glibc.ts"
  glibc="$(ldd --version | head -1 | grep -oE '[0-9]+\.[0-9]+$')"
  # Expanded now: the EXIT trap runs after this function's locals are gone.
  # shellcheck disable=SC2064
  trap "git checkout -- '$ceiling_file' 2>/dev/null" EXIT
  if [ -n "$glibc" ]; then
    sed -i "s/GLIBC_BUILD_CEILING = \"[0-9.]*\"/GLIBC_BUILD_CEILING = \"$glibc\"/" "$ceiling_file"
  fi
  say "Building AppImage (glibc ceiling $glibc)"
  vp run dist:desktop:linux || fail "build failed; nothing was installed."
  git checkout -- "$ceiling_file"

  local built
  built="$(ls -t release/*.AppImage 2>/dev/null | head -1)"
  [ -n "$built" ] || fail "no AppImage in release/."

  if pgrep -f "$target" >/dev/null; then
    say "Quit T3 Code now (menu or tray -> Quit). Waiting up to 10 minutes..."
    local i
    for i in $(seq 1 600); do
      pgrep -f "$target" >/dev/null || break
      sleep 1
    done
    pgrep -f "$target" >/dev/null && fail "T3 Code is still running; quit it and rerun."
  fi

  local backup
  backup="$HOME/.t3/userdata.bak-$(date +%Y%m%d-%H%M%S)"
  say "Backing up ~/.t3/userdata to $backup"
  cp -a "$HOME/.t3/userdata" "$backup" || fail "backup failed; nothing was installed."

  [ -e "$target.oficial" ] || cp -a "$target" "$target.oficial" 2>/dev/null
  cp "$built" "$target.new" && chmod +x "$target.new" && mv -f "$target.new" "$target" ||
    fail "could not replace $target."

  say "Done. Open T3 Code from the menu."
  echo "    Installed: $built"
  echo "    Backup:    $backup"
}

main "$@"
exit
