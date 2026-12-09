#!/usr/bin/env bash
# Runs the server-vs-map suite (test/conformance/render-server.mjs) in a Linux container that copies the job `render` of
# CI: Ubuntu 26.04 (the image of `ubuntu-latest` on 2026-12-07), Node 22, pnpm of package.json, the Chromium of
# Playwright with the system packages of `playwright install-deps`, and Noto Sans Khmer. On macOS the scores of text
# fixtures differ from CI's, because Chromium on macOS draws text with Core Text and ignores the fonts.conf of the
# suite; in the container it reads that file as CI does.
#
#   scripts/agents/render-server-linux.sh [--ref=<commit>] [--arch=arm64|amd64] [--save=<dir>] [--write] <filter>
#
# <filter>     the regex of --filter (required), for example 'vertical|writing-mode|cjk'.
# --ref        the commit to score; without it, the working tree (tracked and untracked files that git does not ignore).
# --arch       the platform of the container: arm64 (the default, native on an Apple Mac) or amd64 (as CI, emulated and
#              slower). On 2026-12-07 arm64 gave CI's score of each of the 29 fixtures of 'vertical|writing-mode|cjk' to
#              0.1 points (queue run 47875330892).
# --save=<dir> writes server.png and map.png of each fixture into <dir> on the host.
# --write      runs with --write and copies the new test/conformance/render-server.json into the checkout.
#
# A network that re-signs HTTPS (the proxy of a cloud session) needs its CA in the build: set CA_BUNDLE=<file> to a PEM file,
# or leave it unset and the script takes /root/.ccr/ca-bundle.crt when that file exists. The build gets the file as a
# BuildKit secret, adds it to the trust store of the image, and sets NODE_EXTRA_CA_CERTS for Node. Without a CA nothing changes.
#
# Needs Docker (OrbStack: `open -a OrbStack`). The container gets 4 CPUs. The checkout is copied into the container with
# tar; the container writes only into its volumes (map-jr-render-cache-<arch> for .cache, map-jr-render-pnpm-<arch> for
# the store of pnpm) and the folder of --save. The first run builds the image map-jr-render-server:<arch> and seeds .cache
# from the .cache of the main checkout.
set -euo pipefail

arch=arm64 ref= save= write= filter=
for a in "$@"; do
    case "$a" in
        --ref=*) ref=${a#--ref=} ;;
        --arch=*) arch=${a#--arch=} ;;
        --save=*) save=${a#--save=} ;;
        --write) write=1 ;;
        -h|--help) sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
        -*) echo "render-server-linux.sh: unknown option $a (see --help)" >&2; exit 2 ;;
        *) filter=$a ;;
    esac
done
[ -n "$filter" ] || { echo "render-server-linux.sh: give a filter, for example 'vertical|writing-mode|cjk' (see --help)" >&2; exit 2; }
case "$arch" in arm64|amd64) ;; *) echo "render-server-linux.sh: --arch is arm64 or amd64" >&2; exit 2 ;; esac
docker info >/dev/null 2>&1 || { echo "render-server-linux.sh: Docker is not running (start OrbStack with: open -a OrbStack)" >&2; exit 1; }

repo=$(git rev-parse --show-toplevel)
main=$(cd "$(git rev-parse --git-common-dir)/.." && pwd)
image=map-jr-render-server:$arch
pnpm=$(node -p "require('$repo/package.json').packageManager.split('@')[1]")
playwright=$(node -p "require('$repo/package.json').devDependencies.playwright")

if ! docker image inspect "$image" >/dev/null 2>&1; then
    echo "render-server-linux.sh: building $image"
    ca=${CA_BUNDLE:-}
    [ -n "$ca" ] || { [ -f /root/.ccr/ca-bundle.crt ] && ca=/root/.ccr/ca-bundle.crt; } || true
    if [ -n "$ca" ]; then
        [ -f "$ca" ] || { echo "render-server-linux.sh: CA_BUNDLE=$ca is not a file" >&2; exit 2; }
        echo "render-server-linux.sh: the build trusts the CA bundle $ca"
    else
        ca=$(mktemp) # an empty secret: the build has the same steps with and without a CA
    fi
    DOCKER_BUILDKIT=1 docker build --platform "linux/$arch" -t "$image" --secret "id=ca,src=$ca" --build-arg PNPM="$pnpm" --build-arg PLAYWRIGHT="$playwright" - <<'EOF'
# syntax=docker/dockerfile:1
FROM ubuntu:26.04
ARG PNPM PLAYWRIGHT NODE=22.23.5
ENV DEBIAN_FRONTEND=noninteractive PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
# fonts-liberation and fonts-noto-color-emoji are on the runner image before the job starts.
# The secret "ca" is a PEM file, empty when the network needs no extra CA. It goes into the trust store (curl, apt) and,
# through NODE_EXTRA_CA_CERTS, to Node (npm, Playwright).
RUN --mount=type=secret,id=ca apt-get update && apt-get install -y --no-install-recommends ca-certificates \
 && cp /etc/ssl/certs/ca-certificates.crt /etc/ssl/extra-ca.pem \
 && if [ -s /run/secrets/ca ]; then cat /run/secrets/ca >> /etc/ssl/extra-ca.pem; fi
ENV NODE_EXTRA_CA_CERTS=/etc/ssl/extra-ca.pem CURL_CA_BUNDLE=/etc/ssl/extra-ca.pem SSL_CERT_FILE=/etc/ssl/extra-ca.pem GIT_SSL_CAINFO=/etc/ssl/extra-ca.pem
RUN apt-get install -y --no-install-recommends curl git xz-utils fontconfig \
      fonts-liberation fonts-noto-color-emoji \
 && a=$(dpkg --print-architecture | sed 's/amd64/x64/') \
 && curl -fsSL "https://nodejs.org/dist/v$NODE/node-v$NODE-linux-$a.tar.xz" | tar -xJ -C /usr/local --strip-components=1 \
 && corepack enable && corepack prepare "pnpm@$PNPM" --activate \
 && mkdir /pw && cd /pw && npm init -y >/dev/null && npm install --no-audit --no-fund "playwright@$PLAYWRIGHT" \
 && npx playwright install-deps chromium && npx playwright install chromium \
 && cd /tmp && apt-get download fonts-noto-core && dpkg-deb -x fonts-noto-core_*.deb noto \
 && mkdir -p /root/.local/share/fonts && cp noto/usr/share/fonts/truetype/noto/NotoSansKhmer-*.ttf /root/.local/share/fonts/ \
 && rm -rf noto fonts-noto-core_*.deb /var/lib/apt/lists/* && fc-cache -f
EOF
fi

mounts=(-v "map-jr-render-cache-$arch:/cache" -v "map-jr-render-pnpm-$arch:/pnpm-store")
[ -d "$main/.cache" ] && mounts+=(-v "$main/.cache:/host-cache:ro")
if [ -n "$save" ]; then mkdir -p "$save"; mounts+=(-v "$(cd "$save" && pwd):/out"); fi
out=$(mktemp -d)
mounts+=(-v "$out:/result")

# The files to score, as a tar on the standard input of the container.
send() {
    export COPYFILE_DISABLE=1
    if [ -n "$ref" ]; then git -C "$repo" archive "$ref"
    else
        (cd "$repo" && git ls-files -co --exclude-standard | while IFS= read -r f; do [ -e "$f" ] && printf '%s\0' "$f"; done \
            | tar --null -T - -cf -)
    fi
}

echo "render-server-linux.sh: scoring ${ref:-the working tree of $repo} on linux/$arch, filter '$filter'"
status=0
send | docker run --rm -i --platform "linux/$arch" --cpus 4 --memory 6g --shm-size 1g "${mounts[@]}" \
    -e FILTER="$filter" -e SAVE="${save:+1}" -e WRITE="$write" "$image" bash -euo pipefail -c '
mkdir /work && tar -x -C /work && cd /work
for d in maplibre-gl-js fonts mvt-fixtures-4.0.0; do
    if [ ! -e "/cache/$d" ] && [ -e "/host-cache/$d" ]; then cp -a "/host-cache/$d" /cache/; fi
done
git config --global --add safe.directory "*"
rm -rf .cache && ln -s /cache .cache
pnpm config set store-dir /pnpm-store >/dev/null
pnpm install --frozen-lockfile --reporter=silent
node build.mjs >/dev/null
args=(--list "--filter=$FILTER")
[ -n "$SAVE" ] && args+=(--save=/out)
[ -n "$WRITE" ] && args+=(--write)
status=0
node test/conformance/render-server.mjs "${args[@]}" || status=$?
if [ -n "$WRITE" ]; then cp test/conformance/render-server.json /result/; fi
exit $status
' || status=$?

if [ -n "$write" ] && [ -f "$out/render-server.json" ]; then
    cp "$out/render-server.json" "$repo/test/conformance/render-server.json"
    echo "render-server-linux.sh: wrote test/conformance/render-server.json"
fi
rm -rf "$out"
exit $status
