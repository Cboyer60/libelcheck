# Galerie « Mes dossiers » Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ranger chaque prise (certificat et photos) dans IndexedDB, la retrouver dans un écran « Mes dossiers » et dans « Vérifier ».

**Architecture :**
- Un module `lib/galerie.ts` s'appuie sur la base `libelcheck` déjà ouverte pour la clé, passée en version 2 avec un magasin `dossiers`.
- `Dossier.vue` sauvegarde à la réception du résultat.
- La vue `MesDossiers.vue` réutilise `Resultat.vue` pour l'ouverture d'un dossier.

**Tech Stack:** Vue 3, vue-router, IndexedDB, vitest et fake-indexeddb (dépendance de test).

**Spec :** `docs/superpowers/specs/2026-12-12-galerie-mes-dossiers-design.md`

## Global Constraints
- Base `libelcheck`, version 2. Magasins `cles` (existant) et `dossiers`. Clé `{dossier}-{role}-{debut}`.
- Les photos sont stockées en Blob tel quel, sans réencodage.
- Une sauvegarde ratée ne bloque jamais l'affichage du résultat.
- Aucun commit sans demande de l'utilisateur.

## Review Focus
- Une base existante en version 1 (clé déjà créée) doit être mise à niveau sans perdre la clé. `onupgradeneeded` ne crée que les magasins absents.
- Sans IndexedDB (navigation privée), `enregistrer` rejette. L'écran affiche une note, sans erreur bloquante.
- Une suppression confirmée retire bien l'entrée, et la liste se met à jour.
- Un certificat JSON déposé dans « Vérifier » sur un autre téléphone ne trouve rien, sans erreur.
- Un dossier rouvert depuis la galerie, puis quitté, libère ses URL d'objets.

---

### Task 1 : module `galerie.ts`

**Files :** créer `pwa/src/lib/galerie.ts` et `pwa/src/lib/galerie.test.ts` ; modifier `pwa/src/lib/navigateur.ts`, qui exporte `ouvrirBase()` en version 2.

**Interfaces / Produit :**
- `interface DossierEnregistre { id: string; cert: Certificat; photos: Blob[] }`
- `enregistrer(cert: Certificat, photos: Blob[]): Promise<string>` renvoie l'identifiant.
- `lister(): Promise<DossierEnregistre[]>`, du plus récent au plus ancien.
- `supprimer(id: string): Promise<void>`
- `photosParEmpreinte(): Promise<Map<string, Blob>>`, qui associe une empreinte sha256 à sa photo et sert à « Vérifier ».

- [ ] Test (fake-indexeddb) :
  - enregistrer deux dossiers, puis `lister()` renvoie deux entrées, la plus récente d'abord ;
  - après `supprimer(id)`, il en reste une ;
  - `photosParEmpreinte()` contient le `sha256` de chaque photo.
- [ ] Le test échoue, puis passe après implémentation.

### Task 2 : sauvegarde automatique, écran et carte

**Files :** modifier `Dossier.vue`, `Resultat.vue`, `main.ts`, `Accueil.vue` ; créer `views/MesDossiers.vue`.
- `Dossier.vue` : sur `fin`, appelle `enregistrer()`. Le statut (`'ok' | 'echec'`) est passé à `Resultat` dans la prop facultative `sauvegarde`, qui affiche « Rangé dans Mes dossiers » ou « Non enregistré sur ce téléphone ».
- `Resultat.vue` : le bouton « Refaire les photos » est masqué quand aucun écouteur `recommencer` n'est branché. Il prend une prop facultative `retour`.
- Route `/dossiers`. Liste des dossiers ; au toucher, `Resultat` est affiché avec des URL créées depuis les Blob. « Supprimer du téléphone » passe par `confirm()`.
- Carte 4 « Mes dossiers » sur l'accueil.

### Task 3 : « Vérifier » cherche dans la galerie
- Après le chargement d'un certificat, `photosParEmpreinte()` complète la carte des images, pour les empreintes absentes du PDF ou pour un JSON. Une ligne précise qu'une photo vient de « la galerie de ce téléphone ».

### Task 4 : vérification
- `npx vue-tsc -b`, `npm test` et `npm run build` passent.
- Parcours navigateur avec caméra simulée :
  - capture ;
  - rechargement de la page ;
  - le dossier est listé ;
  - le PDF se télécharge ;
  - la suppression fonctionne ;
  - un JSON déposé dans « Vérifier » retrouve les photos.
