import type { Bornes, Etape, Role } from './preuve'

// Ordre calé sur ce que Vinted demande en litige ; Leboncoin demande les mêmes éléments.
export const ETAPES: Record<Role, Etape[]> = {
  vendeur: [
    { texte: "L'article, bien éclairé" },
    { texte: "L'intérieur du colis avec le calage" },
    { texte: 'Le colis fermé, QR LibelCheck collé sur la fermeture', qr: true },
    { texte: "Le bordereau d'envoi" },
    { texte: 'Le colis sur la balance, poids lisible', facultatif: true },
  ],
  acheteur: [
    { texte: 'Le colis fermé, QR LibelCheck intact', qr: true },
    { texte: 'Le colis ouvert, calage visible' },
    { texte: "L'article sorti du colis" },
  ],
}

// shortcut: bornes provisoires, à calibrer en chronométrant de vrais emballages (tâche t15 du dossier).
export const BORNES: Bornes = { min: 3, max: 90 }
