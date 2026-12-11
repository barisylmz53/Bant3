#!/bin/sh
# node_modules Docker named volume içinde tutulur. package-lock.json değiştiğinde
# volume içindeki bağımlılıkları yeniden kurar; değişmediyse hiçbir şey yapmaz.
set -eu

cd /app
LOCK_HASH="$(sha256sum package-lock.json | cut -d' ' -f1)"
MARKER="node_modules/.bant3-lock-hash"

if [ ! -f "$MARKER" ] || [ "$(cat "$MARKER")" != "$LOCK_HASH" ]; then
  echo "[entrypoint] package-lock.json değişti veya bağımlılıklar yok: npm ci çalışıyor..."
  # npm ci node_modules klasörünü silmeye çalışır; klasör bir volume bağlama
  # noktası olduğu için yalnızca içeriğini temizliyoruz.
  find node_modules -mindepth 1 -maxdepth 1 -exec rm -rf {} +
  npm ci --no-audit --no-fund
  echo "$LOCK_HASH" > "$MARKER"
  echo "[entrypoint] bağımlılıklar güncel."
fi

exec "$@"
