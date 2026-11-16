#!/usr/bin/env sh
set -eu

VPS_HOST="${VPS_HOST:-root@187.77.158.181}"
REMOTE_DIR="${REMOTE_DIR:-/opt/clearsite}"
DOMAIN_ASCII="${DOMAIN_ASCII:-xn--n3cgb9ab4db1a0duk.site}"
HOST_PORT="${CLEARSITE_HOST_PORT:-18080}"
CODEX_NODE_DIR="/Users/macbookpro/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin"

if [ -d "${CODEX_NODE_DIR}" ]; then
  PATH="${CODEX_NODE_DIR}:${PATH}"
  export PATH
fi

echo "Deploy target: ${VPS_HOST}:${REMOTE_DIR}"
echo "Domain: ${DOMAIN_ASCII}"
echo "Node: $(node -v)"

echo "Running local checks..."
npm run check
npm run test
npm run build

echo "Checking remote namespace..."
ssh "${VPS_HOST}" "
  set -eu
  if ss -ltnp | grep -q ':${HOST_PORT}'; then
    if ! ss -ltnp | grep ':${HOST_PORT}' | grep -q '127.0.0.1:${HOST_PORT}'; then
      echo 'Port ${HOST_PORT} is already used in a non-localhost binding.' >&2
      exit 1
    fi
  fi
  mkdir -p '${REMOTE_DIR}'
"

echo "Syncing source..."
rsync -az \
  --exclude node_modules \
  --exclude dist \
  --exclude .git \
  --exclude .astro \
  --exclude .env \
  ./ "${VPS_HOST}:${REMOTE_DIR}/"

echo "Building and restarting clearsite only..."
ssh "${VPS_HOST}" "
  set -eu
  cd '${REMOTE_DIR}'
  docker compose up -d --build
  sleep 4
  docker compose ps
  curl -fsSI http://127.0.0.1:${HOST_PORT}/ >/dev/null
"

echo "Installing nginx route if needed..."
ssh "${VPS_HOST}" "
  set -eu
  install -m 0644 '${REMOTE_DIR}/deploy/nginx-clearsite.conf' /etc/nginx/sites-available/clearsite
  ln -sfn /etc/nginx/sites-available/clearsite /etc/nginx/sites-enabled/clearsite
  nginx -t
  systemctl reload nginx
  curl -fsSI -H 'Host: ${DOMAIN_ASCII}' http://127.0.0.1/ >/dev/null || true
"

echo "Done. To issue or renew SSL manually without rewriting nginx configs:"
echo "  certbot certonly --webroot -w /var/www/letsencrypt -d ${DOMAIN_ASCII}"
