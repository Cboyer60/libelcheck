#!/bin/sh
# Teste l'accès au dépôt GitHub avec les valeurs de .env (n'affiche jamais le jeton).
cd "$(dirname "$0")/.." || exit 1
set -a; . ./.env; set +a
[ -n "$MOT_DE_PASSE" ] || { echo "MOT_DE_PASSE vide dans .env"; exit 1; }
r=$(curl -s -H "Authorization: Bearer $MOT_DE_PASSE" https://api.github.com/user)
echo "$r" | grep -q '"login"' || { echo "Jeton refusé : $(echo "$r" | grep '"message"')"; exit 1; }
# Le dépôt est public : seule une tentative d'envoi (à blanc) prouve le droit d'écriture.
if GIT_TERMINAL_PROMPT=0 git push --dry-run origin HEAD:main >/dev/null 2>&1; then
  echo "OK : lecture et écriture sur $DEPOT"
else
  echo "Écriture refusée sur $DEPOT : dans le jeton, ajoute le dépôt et mets Contents sur Read and write"
fi
