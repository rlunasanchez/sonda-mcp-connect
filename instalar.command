#!/bin/sh
cd "$(dirname "$0")" || exit 1
if command -v node >/dev/null 2>&1; then
  node scripts/instalar.mjs
else
  echo "Falta Node 22.13 o mas nuevo. Instalalo desde https://nodejs.org y vuelve a ejecutar este archivo."
fi
echo
printf "Pulsa Enter para cerrar..."; read _
