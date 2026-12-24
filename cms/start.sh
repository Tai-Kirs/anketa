#!/bin/sh
set -e

cd "$(dirname "$0")"

if [ ! -f .env ]; then
  cp .env.example .env
fi

case "${1:-up}" in
  --down|down)
    docker compose down
    ;;
  --reset|reset)
    docker compose down -v
    docker compose up -d
    ;;
  --seed|seed)
    docker compose run --rm --entrypoint wp wp-init anketa seed --force
    ;;
  *)
    docker compose up -d
    echo ""
    echo "Ожидаем завершения инициализации WordPress..."
    docker compose wait wp-init 2>/dev/null || docker compose logs -f wp-init
    echo ""
    echo "Сайт:      http://localhost:${HTTP_PORT:-8083}/"
    echo "Админка:   http://localhost:${HTTP_PORT:-8083}/wp-admin/ (admin / anketa_admin_2026)"
    echo "Демо-вход: manager@anketa.local / anketa_demo_2026"
    ;;
esac
