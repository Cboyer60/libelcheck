<template>
  <h1>Preuve photo de vos colis</h1>
  <p>Photographiez l'emballage et l'ouverture d'un colis. Chaque photo reçoit une empreinte, enchaînée à la précédente et signée par ce téléphone : on peut ensuite prouver qu'aucune n'a été modifiée, retirée ou déplacée.</p>
  <nav class="cards">
    <RouterLink to="/planche"><b>1. Imprimer une planche de QR</b><span>12 codes à coller sur la fermeture de vos colis</span></RouterLink>
    <RouterLink to="/d"><b>2. Photographier un colis</b><span>Scannez le QR du colis avec l'appareil photo, ou tapez son code ici</span></RouterLink>
    <RouterLink to="/verifier"><b>3. Vérifier un dossier</b><span>Pour l'acheteur ou la plateforme : prouver que les photos n'ont pas été retouchées</span></RouterLink>
    <RouterLink to="/dossiers"><b>Mes dossiers</b><span>Retrouver les photos et certificats déjà pris sur ce téléphone</span></RouterLink>
  </nav>
  <p class="note">Prototype de test. Rien n'est envoyé sur un serveur : les photos et certificats restent sur votre téléphone. Le certificat n'est ni signé ni horodaté par un tiers, il ne vaut pas encore preuve.</p>
</template>
