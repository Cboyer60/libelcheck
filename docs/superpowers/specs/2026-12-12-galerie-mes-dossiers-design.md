# Galerie interne « Mes dossiers » (prototype pwa/)

**Pourquoi.** Les photos ne vivent qu'en mémoire entre la fin de la capture et la sortie de l'écran de résultat : onglet fermé, tout est perdu, et rien n'arrive dans la pellicule du téléphone. Le vendeur doit pouvoir retrouver son dossier des jours plus tard, au moment d'un litige.

**Objectif.**
- Chaque prise terminée est rangée automatiquement dans IndexedDB : certificat et photos JPEG intactes.
- Écran « Mes dossiers » (4ᵉ carte de l'accueil) : liste avec vignette, nom, côté, date, nombre de photos et conformité. Toucher un dossier rouvre l'écran de résultat, d'où l'on retélécharge le PDF et les photos. « Supprimer du téléphone » demande une confirmation.
- Page « Vérifier » : un certificat déposé va chercher dans la galerie les photos dont l'empreinte correspond. C'est utile pour les certificats JSON, qui ne contiennent pas les photos.

**Hors périmètre.** Synchronisation entre téléphones, compte, copie dans la pellicule (possible plus tard via le menu de partage), tri ou purge automatique.

**À éviter.**
- Une galerie présentée comme « non modifiable » : elle peut être effacée, mais toute retouche est détectée par les empreintes et la signature.
- Une sauvegarde qui réencode les photos.

**Approches envisagées.**
1. IndexedDB, avec les Blob stockés tels quels. **C'est le choix retenu** : c'est déjà utilisé pour la clé, il n'y a pas de quota bas et les octets restent identiques.
2. Cache Storage : il est fait pour des réponses HTTP, ce qui serait détourné ici.
3. OPFS (système de fichiers privé) : il est plus récent, sans gain pour quelques photos par dossier.

**Choix de réalisation.**
- La base `libelcheck` passe en version 2 avec un magasin `dossiers`, clé `{dossier}-{role}-{debut}`. Une reprise ajoute donc une entrée.
- Une sauvegarde ratée (navigation privée) ne bloque pas le résultat. L'écran le signale.
- Le stockage persistant est déjà demandé à la capture. L'écran rappelle que vider les données du navigateur efface la galerie.
