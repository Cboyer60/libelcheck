<script setup lang="ts">
import { useHead } from '@unhead/vue'
import ListeAttente from '../components/ListeAttente.vue'

const description = 'Photographie l\'emballage de tes colis Vinted et Leboncoin, l\'acheteur photographie l\'ouverture : en cas de litige, ton dossier est déjà prêt. Sans appli à installer.'
useHead({
  title: 'LibelCheck · La preuve photo de tes colis Vinted et Leboncoin',
  meta: [
    { name: 'description', content: description },
    { property: 'og:title', content: 'LibelCheck · Face à un faux litige, tu as tes preuves' },
    { property: 'og:description', content: description },
    { property: 'og:type', content: 'website' },
    { property: 'og:url', content: 'https://libelcheck.app/' },
  ],
  link: [{ rel: 'canonical', href: 'https://libelcheck.app/' }],
})

// Tarifs du dossier projet (12/12/2026), TTC, à confirmer avant le lancement
const packs = [
  { prix: '0 €', unite: '2 dossiers', detail: 'offerts à l\'inscription', pour: 'Pour essayer' },
  { prix: '2,99 €', unite: '5 dossiers', detail: '0,60 € le dossier', pour: 'Vendeur occasionnel' },
  { prix: '7,99 €', unite: '20 dossiers', detail: '0,40 € le dossier', pour: 'Vendeur régulier', vedette: true },
  { prix: '14,99 €', unite: '50 dossiers', detail: '0,30 € le dossier', pour: 'Revendeur' },
]
const abonnements = [
  { prix: '4,99 €/mois', unite: '30 dossiers', detail: '0,17 € le dossier, sans engagement' },
  { prix: '9,99 €/mois', unite: '100 dossiers', detail: '0,10 € le dossier, vendeurs pros' },
]
const emballage = ['Article', 'Calage', 'Fermeture', 'QR scellé', 'Bordereau']
</script>

<template>
  <section class="hero">
    <div class="wrap">
      <div>
        <span class="eyebrow">Pour les vendeurs Vinted et Leboncoin</span>
        <h1>Ton colis est photographié et certifié. <span class="cyan">Face à un faux litige, tu as tes preuves.</span></h1>
        <p class="lead">« Colis vide », « article cassé », « pas le bon produit » : tu prouves comment tu as emballé, l'acheteur photographie l'ouverture, et ton dossier de litige est déjà rédigé. Sans appli à installer.</p>
        <div class="ctas">
          <RouterLink to="/#liste" class="btn">Rejoindre la liste d'attente</RouterLink>
          <RouterLink to="/#comment" class="btn ghost">Comment ça marche</RouterLink>
        </div>
        <p class="small">Bêta gratuite, une cinquantaine de places. Ensuite, de 0,10 à 0,60 € par envoi, à glisser dans ton prix de vente.</p>
      </div>

      <!-- Illustration du produit, pas un vrai dossier -->
      <figure class="dossier" role="img" aria-label="Exemple de dossier LibelCheck : emballage et ouverture photographiés, intégrité vérifiée">
        <header>
          <img src="/qr-badge.svg" alt="" width="46" height="46">
          <div><b>Dossier</b><span>VIN-K7MX4P</span></div>
        </header>
        <h4>Emballage · vendeur</h4>
        <ul>
          <li v-for="e in emballage" :key="e">{{ e }} <i>✓</i></li>
        </ul>
        <h4>Ouverture · acheteur</h4>
        <ul><li>Colis reçu, ouvert, article <i>✓</i></li></ul>
        <p class="verdict">✓ Photos intactes, dossier de litige prêt</p>
        <figcaption class="small mute">Exemple illustratif</figcaption>
      </figure>
    </div>
  </section>

  <section class="slate">
    <div class="wrap">
      <span class="eyebrow">Le problème</span>
      <h2>Ta parole contre celle de l'acheteur</h2>
      <p class="mute">Quand un litige s'ouvre, tu as quelques jours pour répondre. Sans preuve de ce qu'il y avait dans le carton, tu perds souvent l'article et l'argent.</p>
      <div class="grid">
        <div class="card"><p class="quote">« Le colis était vide. »</p><p>Tes photos montrent l'article dans le carton, le carton fermé et le QR scellé dessus.</p></div>
        <div class="card"><p class="quote">« L'article est arrivé cassé. »</p><p>Tu montres le calage. Si le colis arrive abîmé, tu prouves qu'il était bien protégé au départ.</p></div>
        <div class="card"><p class="quote">« Ce n'est pas le bon article. »</p><p>L'article, sa référence et son état sont photographiés avant la fermeture, en direct, sans import depuis la galerie.</p></div>
      </div>
    </div>
  </section>

  <section id="comment">
    <div class="wrap">
      <span class="eyebrow">Comment ça marche</span>
      <h2>Quatre gestes, et ton envoi est couvert</h2>
      <ol class="steps">
        <li><img class="badge" src="/qr-badge.svg" alt="" width="56" height="56"><h3>Colle le QR</h3><p>Un QR LibelCheck sur la fermeture du colis. Rien dans l'annonce, rien dans la messagerie.</p></li>
        <li><h3>Photographie l'emballage</h3><p>L'article, le calage, la fermeture, le QR, le bordereau : la page te guide, photo par photo, en direct. Pas d'import depuis la galerie.</p></li>
        <li><h3>L'acheteur ouvre</h3><p>Il scanne le QR et photographie l'ouverture. Gratuit pour lui, sans compte ni appli.</p></li>
        <li><h3>Litige ? Le dossier est prêt</h3><p>Tu télécharges un PDF à joindre à ta réponse, en un clic.</p></li>
      </ol>
    </div>
  </section>

  <section class="dark">
    <div class="wrap split">
      <div>
        <span class="eyebrow">Le dossier de litige</span>
        <h2>Déjà rédigé, prêt à joindre</h2>
        <ul class="check">
          <li>La chronologie : emballage, puis ouverture, avec la date et l'heure de chaque photo.</li>
          <li>Les photos dans l'ordre demandé par la plateforme, avec le code du dossier incrusté.</li>
          <li>Un niveau de conformité (complet, partiel, faible) et ses raisons, dit honnêtement.</li>
          <li>Un texte de réponse factuel qui cite les règles datées de la plateforme, ou tes CGV si tu es pro.</li>
          <li>Un QR de vérification : n'importe qui peut contrôler que les photos n'ont pas été modifiées.</li>
        </ul>
        <p class="small">LibelCheck expose les faits. Ce n'est pas un conseil juridique.</p>
      </div>
      <div class="pdf" aria-hidden="true">
        <p><b>Dossier VIN-K7MX4P</b> · <span class="tag">Complet</span></p>
        <p>Emballé le 12/12 à 10:41 · Ouvert le 14/12 à 18:03</p>
        <div class="ligne" style="width:92%"></div>
        <div class="ligne" style="width:78%"></div>
        <div class="ligne" style="width:85%"></div>
        <p><b>Réponse proposée</b></p>
        <div class="ligne" style="width:95%"></div>
        <div class="ligne" style="width:70%"></div>
      </div>
    </div>
  </section>

  <section class="slate">
    <div class="wrap">
      <span class="eyebrow">Pourquoi LibelCheck</span>
      <h2>Pensé pour les vendeurs, pas pour les juristes</h2>
      <div class="grid">
        <div class="card"><h3>Un lien, pas une appli</h3><p>Ça s'ouvre dans le navigateur du téléphone, pour toi comme pour l'acheteur.</p></div>
        <div class="card"><h3>Les deux bouts du colis</h3><p>Ton emballage et l'ouverture par l'acheteur sont réunis dans le même dossier.</p></div>
        <div class="card"><h3>Une retouche se voit tout de suite</h3><p>Prises en direct, chacune liée à la précédente : on voit si une photo a été modifiée, retirée ou déplacée.</p></div>
        <div class="card"><h3>Hébergé en France</h3><p>Photos stockées chez OVHcloud, gardées 6 mois, plus longtemps seulement si un litige est en cours.</p></div>
      </div>
    </div>
  </section>

  <section id="tarifs">
    <div class="wrap">
      <span class="eyebrow">Tarifs</span>
      <h2>Moins cher qu'un article perdu</h2>
      <p class="mute">Un dossier = ton emballage + l'ouverture par l'acheteur + le PDF de litige. Les crédits n'expirent pas.</p>
      <div class="prix">
        <div v-for="p in packs" :key="p.prix" class="card" :class="{ vedette: p.vedette }">
          <span v-if="p.vedette" class="reco">Recommandé</span>
          <span class="mute small">{{ p.pour }}</span>
          <span class="montant">{{ p.prix }}</span>
          <span class="unite">{{ p.unite }}</span>
          <span class="mute small">{{ p.detail }}</span>
        </div>
      </div>
      <h3>Tu envoies beaucoup ?</h3>
      <div class="prix">
        <div v-for="a in abonnements" :key="a.prix" class="card">
          <span class="montant">{{ a.prix }}</span>
          <span class="unite">{{ a.unite }}</span>
          <span class="mute small">{{ a.detail }}</span>
        </div>
      </div>
      <p class="mute small">Option Or pour les articles de valeur : horodatage et cachet qualifiés eIDAS, 3 crédits par dossier. Prix TTC, susceptibles d'évoluer d'ici le lancement.</p>
    </div>
  </section>

  <section id="faq" class="slate">
    <div class="wrap narrow">
      <span class="eyebrow">Questions</span>
      <h2>Ce qu'on nous demande</h2>
      <details>
        <summary>Est-ce que je suis sûr de gagner le litige ?</summary>
        <p>Non, et personne ne peut te le promettre : c'est la plateforme qui décide. LibelCheck te donne des photos datées, impossibles à retoucher sans que ça se voie, et un dossier prêt à envoyer dans les délais.</p>
      </details>
      <details>
        <summary>Qu'est-ce que le certificat prouve exactement ?</summary>
        <p>Que les photos ont été prises en direct, dans cet ordre, et n'ont pas été modifiées depuis. Il ne prouve pas à lui seul ce qui s'est passé hors du champ de l'appareil. Avec l'option Or, un prestataire qualifié eIDAS horodate le dossier, ce qui lui donne une date certaine.</p>
      </details>
      <details>
        <summary>Je dois mettre un lien dans mon annonce ?</summary>
        <p>Non. Tout passe par le QR collé sur le colis. Rien dans l'annonce ni dans la messagerie, conformément aux règles des plateformes.</p>
      </details>
      <details>
        <summary>L'acheteur doit-il payer ou installer quelque chose ?</summary>
        <p>Non. Il scanne le QR avec l'appareil photo de son téléphone, et ses photos d'ouverture le protègent aussi.</p>
      </details>
      <details>
        <summary>Où vont mes photos ?</summary>
        <p>Sur des serveurs OVHcloud en France. Elles sont gardées 6 mois, puis supprimées, sauf si un litige est en cours : le dossier est alors archivé le temps de le régler. Elles ne sont ni revendues ni utilisées pour de la publicité.</p>
      </details>
      <details>
        <summary>Quand est-ce que ça ouvre ?</summary>
        <p>Une bêta gratuite ouvre bientôt pour une cinquantaine de vendeurs. Inscris-toi à la liste d'attente pour en faire partie.</p>
      </details>
    </div>
  </section>

  <section id="liste" class="dark">
    <div class="wrap split">
      <div>
        <span class="eyebrow">Bêta</span>
        <h2>Rejoins les premiers vendeurs protégés</h2>
        <p>Bêta gratuite, une cinquantaine de places. Les premiers inscrits testent sur leurs vrais envois et nous aident à régler le service.</p>
      </div>
      <div class="liste-box"><ListeAttente /></div>
    </div>
  </section>
</template>
