#!/usr/bin/env bash
# ==============================================================
#  provision-mysql-database.sh
#  Base y usuario propios del demo en el MySQL del VPS
#  --------------------------------------------------------------
#  Se ejecuta en el VPS como root, después de que deploy.sh haya
#  subido el .env del web root:
#
#      bash /tmp/provision-mysql-database.sh \
#        /var/www/mis-frameworks-spa.antonydev.tech/framework-spa-with-jquery-and-vanilla/.env \
#        /tmp/01-stacks.sql
#
#  - Crea la base y el usuario si no existen.
#  - Ajusta la contraseña del usuario para que coincida con .env.
#  - Otorga solo SELECT sobre la base del demo.
#  - Aplica el seed de stacks de forma idempotente.
#  - No imprime contraseñas.
#
#  Requiere MySQL 5.7.6 o superior y acceso root por socket
#  (el caso habitual en Ubuntu: mysql -uroot como root).
#  No toca jquery_mis_plugins_spa ni jquery_user.
# ==============================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="${1:-/var/www/mis-frameworks-spa.antonydev.tech/framework-spa-with-jquery-and-vanilla/.env}"
SEED_FILE="${2:-$SCRIPT_DIR/01-stacks.sql}"

#  -----  permitir ejecutar desde un checkout del repo  -----
if [ ! -f "$SEED_FILE" ]; then
  SEED_FILE="$SCRIPT_DIR/../../docker/mysql/init/01-stacks.sql"
fi

echo "==> Comprobando archivos de entrada..."

if [ ! -r "$ENV_FILE" ]; then
  echo "Error: no se puede leer $ENV_FILE" >&2
  exit 1
fi

if [ ! -r "$SEED_FILE" ]; then
  echo "Error: no se encuentra el seed de stacks ($SEED_FILE)" >&2
  exit 1
fi

if ! command -v mysql >/dev/null 2>&1; then
  echo "Error: el cliente mysql no está instalado." >&2
  exit 1
fi

#  -----  leer una clave simple del .env sin imprimir el valor  -----
read_env() {
  local key="$1"
  local value

  value="$(grep -m1 "^${key}=" "$ENV_FILE" || true)"
  value="${value#*=}"
  value="${value%$'\r'}"

  if [[ "$value" == \"*\" ]]; then
    value="${value:1:${#value}-2}"
  fi

  if [[ "$value" == \'*\' ]]; then
    value="${value:1:${#value}-2}"
  fi

  printf '%s' "$value"
}

DB_NAME="$(read_env MYSQL_DATABASE)"
DB_USER="$(read_env MYSQL_USER)"
DB_PASS="$(read_env MYSQL_PASSWORD)"

if [ -z "$DB_NAME" ] || [ -z "$DB_USER" ] || [ -z "$DB_PASS" ]; then
  echo "Error: faltan MYSQL_DATABASE, MYSQL_USER o MYSQL_PASSWORD en $ENV_FILE" >&2
  exit 1
fi

if [[ ! "$DB_NAME" =~ ^[A-Za-z0-9_]+$ ]]; then
  echo "Error: MYSQL_DATABASE solo admite letras, números y guion bajo." >&2
  exit 1
fi

if [[ ! "$DB_USER" =~ ^[A-Za-z0-9_]+$ ]]; then
  echo "Error: MYSQL_USER solo admite letras, números y guion bajo." >&2
  exit 1
fi

#  -----  escapar la contraseña para el literal SQL  -----
SQL_PASS="${DB_PASS//\\/\\\\}"
SQL_PASS="${SQL_PASS//\'/\'\'}"

echo "==> Comprobando acceso a MySQL como root por socket..."

if ! MYSQL_VERSION="$(mysql -uroot -N -e 'SELECT VERSION()' 2>/dev/null)"; then
  echo "Error: no se pudo conectar como root por socket." >&2
  echo "Probá ejecutar el script con sudo mysql o adaptá el acceso de administrador." >&2
  exit 1
fi

echo "==> MySQL $MYSQL_VERSION"
echo "==> Creando base y usuario..."

{
  printf 'CREATE DATABASE IF NOT EXISTS `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n' "$DB_NAME"
  printf "CREATE USER IF NOT EXISTS '%s'@'localhost' IDENTIFIED BY '%s';\n" "$DB_USER" "$SQL_PASS"
  printf "CREATE USER IF NOT EXISTS '%s'@'127.0.0.1' IDENTIFIED BY '%s';\n" "$DB_USER" "$SQL_PASS"
  printf "ALTER USER '%s'@'localhost' IDENTIFIED BY '%s';\n" "$DB_USER" "$SQL_PASS"
  printf "ALTER USER '%s'@'127.0.0.1' IDENTIFIED BY '%s';\n" "$DB_USER" "$SQL_PASS"
  printf "GRANT SELECT ON \`%s\`.* TO '%s'@'localhost';\n" "$DB_NAME" "$DB_USER"
  printf "GRANT SELECT ON \`%s\`.* TO '%s'@'127.0.0.1';\n" "$DB_NAME" "$DB_USER"
  printf 'USE `%s`;\n' "$DB_NAME"
  cat "$SEED_FILE"
} | mysql --default-character-set=utf8mb4 -uroot

echo "==> Verificando..."

ROWS="$(mysql -uroot -N -e "SELECT COUNT(*) FROM \`$DB_NAME\`.stacks;")"

echo "==> Base: $DB_NAME"
echo "==> Usuario: $DB_USER (localhost y 127.0.0.1, SELECT)"
echo "==> Filas en stacks: $ROWS"
echo "==> Provisión completada. No se modificó jquery_mis_plugins_spa."
