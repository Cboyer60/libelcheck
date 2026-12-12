# Certificat PDF (prototype pwa/)

**Pourquoi.** Le certificat `.json` n'est lisible ni par l'acheteur, ni par le vendeur, ni par le service client de la plateforme. Il faut un document à joindre tel quel à un litige, qui se comprend sans explication et que la page « Vérifier » sait contrôler.

**Objectif.** À la fin des photos, un bouton « Télécharger le certificat (PDF) ». Ce PDF unique est lisible : dossier, côté, dates, conformité et raisons, photos dans l'ordre avec étape et heure, et comment le vérifier. Il est aussi vérifiable : les photos y sont intégrées sans réencodage, et le certificat technique y est joint en pièce jointe.

**Hors périmètre.**
- Texte de réponse prérédigé avec les CGU : il vient avec le serveur.
- QR vers une page de vérification en ligne : il faut un serveur.
- Filigrane sur les photos : en attente de savoir quels formats Vinted accepte en litige.

**À éviter.** Un PDF qui modifie les photos : leurs empreintes ne correspondraient plus. Un PDF qui affirme une valeur juridique.

**Approches envisagées.**
1. Garder le JSON et ajouter un PDF lisible à côté : deux fichiers à garder ensemble, l'erreur la plus probable.
2. PDF unique avec les photos intactes et le JSON en pièce jointe, que la page « Vérifier » lit directement. **C'est le choix retenu** : un seul fichier, lisible et contrôlable.
3. Page HTML autonome : mal reçue par les formulaires et les téléphones.

**Choix de réalisation.**
- PDF généré sur le téléphone avec pdf-lib, déjà prévu au dossier projet.
- Polices standard Helvetica : seulement les caractères WinAnsi, donc pas de ✓ ni de →.
- Page « Vérifier » : elle accepte le PDF (ou l'ancien JSON). Elle recalcule l'empreinte de chaque photo du PDF et la compare au certificat.
- Les photos restent téléchargeables une à une, pour les formulaires qui n'acceptent que des photos.
