#!/bin/sh
cd "$(dirname "$0")" || exit 1
node scripts/instalar.mjs
echo
printf "Pulsa Enter para cerrar..."; read _
