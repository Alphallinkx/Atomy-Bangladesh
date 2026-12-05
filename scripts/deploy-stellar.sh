#!/usr/bin/env bash
set -euo pipefail

[[ "$1" =~ ^[A-Za-z0-9_][A-Za-z0-9_-]*$ ]]
[[ "$2" =~ ^[0-9]+-[0-9]+$ ]]
app="$HOME/$1"
deploy_id="$2"
origin="$3"
archive="$HOME/.atomy-$deploy_id.tar.gz"
test -d "$app"
mkdir -p "$app/releases" "$app/tmp"
stage=$(mktemp -d "$app/.deploy-XXXXXX")
trap 'rm -rf -- "$stage"; rm -f -- "$archive"' EXIT
tar -xzf "$archive" -C "$stage"
test -f "$stage/server.js"
test -f "$stage/package.json"
test -f "$stage/release/.next/BUILD_ID"
test -d "$stage/release/node_modules"

cd "$app"
previous=
if [ -L release ]; then
  previous=$(readlink release)
elif [ -d release ]; then
  previous="releases/before-$deploy_id"
fi
printf '%s\n' "$deploy_id" > "$stage/release/.release-id"
mv "$stage/release" "releases/$deploy_id"
for file in server.js package.json; do
  if [ -f "$file" ]; then cp "$file" "$stage/previous-$file"; fi
  mv -f "$stage/$file" "$file"
done
ln -s "releases/$deploy_id" "$stage/current"
if [ -d release ] && [ ! -L release ]; then mv release "$previous"; fi
mv -Tf "$stage/current" release
touch tmp/restart.txt

for attempt in $(seq 1 15); do
  if curl -fsS --max-time 10 -D "$stage/probe.headers" -o "$stage/probe.html" "$origin/en" &&
     grep -Eqi "^x-atomy-release: $deploy_id[[:space:]]*$" "$stage/probe.headers" &&
     grep -q "/_next/static/" "$stage/probe.html"; then
    echo "Stellar release $deploy_id is serving the Next.js page."
    exit 0
  fi
  sleep 4
done

for file in server.js package.json; do
  if [ -f "$stage/previous-$file" ]; then
    mv -f "$stage/previous-$file" "$file"
  else
    rm -f "$file"
  fi
done
if [ -n "$previous" ]; then
  ln -s "$previous" "$stage/current"
  mv -Tf "$stage/current" release
else
  rm -f release
fi
touch tmp/restart.txt
echo "The new release did not serve the expected page. Restored the previous app files." >&2
exit 1
