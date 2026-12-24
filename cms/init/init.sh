#!/bin/sh
set -e

cd /var/www/html

WP_URL="${WP_URL:-http://localhost:8083}"
WP_TITLE="${WP_TITLE:-Анкета — Конструктор и аналитика опросов}"
WP_ADMIN_USER="${WP_ADMIN_USER:-admin}"
WP_ADMIN_EMAIL="${WP_ADMIN_EMAIL:-admin@anketa.local}"
WP_ADMIN_PASSWORD="${WP_ADMIN_PASSWORD:-anketa_admin_2026}"

echo "[WP-Init] Waiting for database connection..."
until wp db check --quiet 2>/dev/null; do
  sleep 2
done

if ! wp core is-installed 2>/dev/null; then
  echo "[WP-Init] Installing WordPress..."
  wp core install \
    --url="$WP_URL" \
    --title="$WP_TITLE" \
    --admin_user="$WP_ADMIN_USER" \
    --admin_password="$WP_ADMIN_PASSWORD" \
    --admin_email="$WP_ADMIN_EMAIL" \
    --skip-email
else
  echo "[WP-Init] WordPress is already installed."
fi

echo "[WP-Init] Activating plugins and theme..."
wp plugin activate anketa-cms anketa-charts
wp theme activate anketa-theme

echo "[WP-Init] Configuring site settings..."
wp option update blogname "Анкета"
wp option update blogdescription "Конструктор анкет и аналитика результатов на WordPress CMS"
wp option update timezone_string "Europe/Moscow"
wp option update date_format "d.m.Y"
wp option update time_format "H:i"
wp option update users_can_register 1

echo "[WP-Init] Creating pages..."
create_page() {
  slug="$1"
  title="$2"
  content="${3:-}"
  parent_id="${4:-0}"
  existing_id=$(wp post list --post_type=page --name="$slug" --post_parent="$parent_id" --field=ID --format=ids)
  if [ -z "$existing_id" ]; then
    wp post create \
      --post_type=page \
      --post_status=publish \
      --post_name="$slug" \
      --post_title="$title" \
      --post_content="$content" \
      --post_parent="$parent_id" \
      --porcelain
  else
    echo "$existing_id"
  fi
}

ANKETS_ID=$(create_page "ankets" "Список анкет")
ANKET_PARENT_ID=$(create_page "anket" "Анкета")
create_page "create" "Создание анкеты" "" "$ANKET_PARENT_ID" >/dev/null
create_page "anket-results" "Результаты анкеты" "[anketa_stats]" >/dev/null
create_page "anket-fill" "Прохождение анкеты" >/dev/null
create_page "account" "Профиль" >/dev/null

wp option update show_on_front page
wp option update page_on_front "$ANKETS_ID"

echo "[WP-Init] Configuring permalinks and .htaccess..."
wp rewrite structure '/%postname%/' --hard
if [ ! -f /var/www/html/.htaccess ]; then
  cat << 'EOF' > /var/www/html/.htaccess
# BEGIN WordPress
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]
RewriteBase /
RewriteRule ^index\.php$ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.php [L]
</IfModule>
# END WordPress
EOF
fi
wp rewrite flush --hard

echo "[WP-Init] Seeding Anketa demo data..."
wp anketa seed

echo "[WP-Init] Initialization complete!"
