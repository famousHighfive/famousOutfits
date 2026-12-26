# FamousOutfits — Cahier des charges (`cdc.md`)

Version cible de production — **v3**.

## 1. Vision & objectif

**FamousOutfits** est la vitrine mobile-first, la boutique de sélection sur mesure et l’outil d’atelier de **FASSINOU Mechide Georgine Agossa**, styliste modéliste en formation à Cotonou.

La plateforme vise à :
1. **Mettre en valeur** la créatrice et ses tenues faites pour tout type de personne.
2. **Permettre de commander facilement** via un **panier récapitulatif PDF** contenant la **référence unique** de chaque modèle.
3. **Accompagner à distance** pour la prise de mesures (lien privé, **PDF** ou **image PNG** à remettre à un tailleur de proximité pour tout habit : bomba, agavo, chemise, robe, jupe…).
4. **Assister les visiteuses** avec **Agossi**, l’assistante IA de Mechide (modèle **Qwen** via Groq et Edge Function Supabase).

Aucun paiement en ligne ni compte client : la confirmation finale se fait en privé (WhatsApp ou autres contacts).

---

## 2. Expérience visuelle, ouverture & 3 thèmes

- **Écran d’ouverture à volets** (`OpeningSplash.tsx`) : animation de rideau split avec loader discret qui s’ouvre sur l’accueil à la première arrivée de la session (respecte `prefers-reduced-motion`).
- **Hero split façon VELORA** : moitié gauche claire, moitié droite teintée selon le thème, mot géant `FAM | OUS` enjambant la séparation, photo réelle de Mechide (`/images/mechide.jpg`) centrée au premier plan et cartes flottantes de vrais modèles publiés.
- **Footer éditorial façon Fix Web Sites (FWS)** : grand bandeau sombre, navigation haute, horloge en direct de **Cotonou**, mot géant **`Famous Outfits`** pleine largeur.
- **3 thèmes persistants** :
  - **Clair** (`light`) : ivoire, prune d’atelier & bleu nuit éditorial.
  - **Sombre** (`dark`) : velours nuit & prune rosé.
  - **Mechide** (`mechide`) : **Rose d’amour** (pétale poudré, framboise romantique, halos nacrés, pétales CSS légers).

---

## 3. Vocabulaire & parcours publics

- **Accueil (`/`)** : hero split, 3 cartes (*Collection*, *Réalisations*, *Vidéos*) au vocabulaire proche des clientes, et bloc pédagogique **« Sans qu’on se rencontre, je peux coudre à ta taille »**.
- **Collection (`/collection` & `/collection/:id`)** :
  - Filtres par catégories dynamiques (`categories`).
  - Bouton **Aperçu** sur chaque carte (modal rapide) + page détail complète.
  - **Pas de photo de couverture séparée** : jusqu’à **5 images libellées** affichées en miniatures sous la grande image, + **vidéo optionnelle** à la suite.
  - **Clic sur la grande image → Lightbox plein écran avec zoom**.
  - Chaque tenue possède une **référence unique** (`FO-XXXXXX`).
- **Panier (`CartDrawer.tsx`)** :
  - Ajout d’une tenue avec variante, taille et quantité.
  - **« Passer la commande (PDF) »** génère et télécharge un PDF récapitulatif avec références, tailles, quantités et prix.
  - Invite la cliente à **envoyer le PDF en privé à Mechide** avec lien direct WhatsApp et redirection vers la page de contacts.
- **Réalisations (`/realisations` & `/realisations/:id`)** :
  - **Carrousel glissable style Instagram** jusqu’à **5 photos** choisies librement par la styliste (avec zoom).
  - Vidéo optionnelle.
  - **Aucun champ de date d’accord client** dans le formulaire.
  - Champs optionnels pour **promouvoir l’activité de la cliente** et lui laisser **un petit mot**.
- **Vidéos (`/videos` & `/videos/:slug`)** :
  - Tutos & coulisses (lien YouTube/TikTok/Instagram **ou** fichier MP4/WebM/MOV uploadé).
  - Lecteur plein écran, partage et **QR code permanent** téléchargeable en PNG.
- **À propos (`/a-propos`)** :
  - Grande photo de Mechide en arrière-plan de haut de page.
  - Bio suivie de **2 blocs séparés par une ligne** : **Parcours professionnel** et **Expériences sociales** (participation à la danse du 1er août 2022 en tant qu’**Agodji** au défilé de l’Indépendance ; responsable des orphelins durant son cursus scolaire).
  - CTA **« Prendre rendez-vous avec moi »** ouvrant un modal proposant **Téléphone, WhatsApp, Facebook, Instagram, TikTok, Gmail**.
- **Mesures (`/mesure/:token`)** : saisie guidée en cm (clavier numérique, `noindex`), brouillon local, envoi RPC sécurisé, téléchargement PDF.

---

## 4. Assistante IA : **Agossi** (Qwen via Groq)

- Avatar portrait teint café / cheveux touffus (`/images/agossi-avatar.jpg`).
- Edge Function `supabase/functions/agossi-chat` (secrets `QWEN_API_KEY`, `QWEN_API_URL`, `QWEN_MODEL` — jamais côté client).
- Contexte réel lu en base (tenues + références, réalisations, vidéos, parcours, contacts).
- Paramétrable dans `/admin` → **Réglages** : activation, message d’accueil, **infos complémentaires** et **interdictions strictes**.

---

## 5. Espace administratrice (`/admin`)

1. **Mes formats** : bascule **Grille / Liste**, détail au clic avec toutes les mesures requises, boutons **Utiliser ce format**, **PDF vierge**, **Image PNG**, **Partager**, Modifier/Supprimer.
2. **Tickets** : explication claire pour les clients éloignés (tailleur de proximité, papier/bloc-notes, renvoi WhatsApp) ; création douce avec ajustement des mesures ; export **Lien + PDF + Image PNG + Partager + WhatsApp** ; saisie des mesures réelles.
3. **Références** : recherche instantanée par référence panier (`FO-...`), nom, catégorie ou mot de description pour reconnaître immédiatement un modèle.
4. **Collection** : gestion des **catégories**, création de tenues (max 5 photos via **upload ou lien** chacune avec son libellé + vidéo optionnelle via **upload ou lien**).
5. **Réalisations** : max 5 photos (**upload ou lien**) avec badge *Réalisation* / *Inspiration*, vidéo optionnelle, promo cliente et petit mot.
6. **Vidéos** : titre, description, **lien ou upload vidéo** (slug auto-généré masqué, pas de couverture).
7. **Réglages** : tous les contacts, contenus **À propos** (parcours pro + expériences sociales), et consignes **Agossi** (infos complémentaires + interdictions).

Placeholders clairs sur tous les champs pour guider l’utilisatrice.

---

## 6. Architecture Supabase (`supabase/migrations.sql` unique)

Tables : `admins`, `categories`, `outfits` (avec `reference` unique et `video_url`), `outfit_variants`, `creations` (`photos` JSONB, `video_url`, `client_promo`, `client_note`), `videos`, `measurement_formats`, `measure_tickets`, `measurements`, `settings` (contacts complets + parcours + Agossi), `assistant_rate_limits`.  
Buckets Storage : `outfits` et `realisation-photos` (images WebP + vidéos MP4/WebM/MOV max 20 Mo).  
RLS activée sur toutes les tables ; RPC `security definer` (`is_admin`, `get_ticket`, `submit_measurements`, `check_assistant_rate_limit`).
