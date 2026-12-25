# FamousOutfits — Cahier des charges (`cdc.md`)

Dernière mise à jour : version cible de production (v2).

## 1. Vision & objectif

**FamousOutfits** est la vitrine mobile-first et l’outil d’atelier sur mesure de **FASSINOU Mechide Georgine Agossa**, styliste modéliste en formation.

La plateforme poursuit trois objectifs :
1. **Présenter** les créations, la collection (tenues + variantes de tissu/motif) et les vidéos de l’atelier.
2. **Accompagner** les visiteurs grâce à **Agossi**, l’assistante IA de Mechide (propulsée par un modèle **Qwen**).
3. **Simplifier la prise de mesures** via des tickets privés sécurisés, des formats réutilisables et un PDF atelier (« Déclaré » / « Réel »).

Deux rôles seulement :
- **Visiteur / client** (sans compte).
- **Administratrice unique** (authentifiée par Supabase Auth).

> Aucun paiement, panier ni compte client ne fait partie du périmètre. Les commandes passent par WhatsApp.

---

## 2. Identité visuelle & les 3 thèmes

La charte graphique est centralisée dans une source unique de tokens (`src/theme.ts` + variables CSS dans `src/index.css`) avec un sélecteur de thème persistant (`localStorage`) et anti-flash au chargement.

| Thème | Identifiant | Ambiance |
|---|---|---|
| **Clair** | `light` | Ivoire `#FFFBF8`, prune `#8A3B5C`, encre `#261C25`, or doux `#B98A5A` |
| **Sombre** | `dark` | Velours nuit `#120D12`, surface `#1D151D`, prune rosé `#D988A8`, texte ivoire |
| **Mechide** *(Rose d’amour)* | `mechide` | Innovation signature : pétale poudré `#FFF1F5`, framboise romantique `#C22B6B`, encre bordeaux `#3B1528`, or rosé `#D49A89`, halos nacrés subtils |

Typographies : **Cormorant Garamond** (titres éditoriaux) et **Manrope** (interface et lecture). Icônes SVG (`lucide-react`), aucun emoji dans l’interface.

---

## 3. Assistante IA : **Agossi**

- **Nom** : Agossi (l’assistante virtuelle de Mechide).
- **Avatar** : portrait de jeune femme au **teint café** et **cheveux touffus** (`/images/agossi-avatar.png`).
- **Moteur LLM** : modèle **Qwen** via une **Supabase Edge Function** (`agossi-chat`) compatible API OpenAI (`QWEN_API_URL`, `QWEN_API_KEY`, `QWEN_MODEL`). La clé API n’est jamais exposée côté client.
- **Comportement** :
  - Accessible via un bouton flottant discret sur les pages publiques (chargé paresseusement pour ne pas alourdir le chargement initial).
  - Répond en français avec un ton chaleureux, précis et élégant.
  - S’appuie dynamiquement sur les **données réelles publiées** de Supabase (`settings`, `outfits`, `outfit_variants`, `creations`, `videos`).
  - N’invente **jamais** de prix, de délai, de biographie ni d’information absente de la base.
  - Oriente vers WhatsApp pour commander ou demander un lien privé de mesures.
  - N’a **jamais** accès aux tickets privés, mesures clients, contacts ni données admin.
- **Protection** : validation stricte du payload côté Edge Function, longueur de message et historique plafonnés, limitation de débit (rate limiting) par empreinte IP hashée stockée en base (`assistant_rate_limits`), conversations non conservées côté serveur pour préserver la vie privée et le quota Supabase.
- **Désactivable** : l’administratrice peut activer/désactiver Agossi et personnaliser son message d’accueil depuis l’onglet **Réglages**.

---

## 4. Pages, routes & parcours

Navigation mobile en bas d’écran à **4 entrées** : Accueil, Collection, Réalisations, Vidéos. « À propos », sélecteur de thème, réseaux sociaux et accès admin sont dans le menu / en-tête.

| Route | Page | Contenu & comportement |
|---|---|---|
| `/` | Accueil | Accroche courte mobile-first, 3 cartes (Collection, Réalisations, Vidéos), parcours mesures résumé, bouton WhatsApp |
| `/collection` | Collection | Grille responsive des tenues publiées (nom, catégorie, prix ou « Prix à définir », tailles, aperçu des variantes) |
| `/collection/:id` | Détail tenue | Grande photo, choix de taille, choix de variante tissu/motif, bouton **« Je veux celle-ci »** (WhatsApp prérempli) |
| `/realisations` | Réalisations clients | Grille responsive des créations publiées **avec accord client** |
| `/realisations/:id` | Détail réalisation | Photo signée depuis le bucket privé, tissu, date, description, prénom si autorisé |
| `/videos` | Vidéos | Grille de démonstrations (couverture configurable, plateforme). Un clic ouvre la page `/videos/:slug` |
| `/videos/:slug` | Lecteur vidéo | Iframe intégrée (YouTube, TikTok, Instagram) sans masquer les contrôles, plein écran, lien direct, partage (Web Share → copie → WhatsApp), QR code vers `/videos/:slug` téléchargeable en PNG |
| `/a-propos` | À propos | Présentation réelle de la styliste, portrait, liens WhatsApp et réseaux sociaux |
| `/mesure/:token` | Formulaire privé | `noindex, nofollow` (HTML + en-tête HTTP), saisie guidée en cm (clavier numérique, validation `0 < n <= 400`), schéma indicatif, sauvegarde locale du brouillon, récapitulatif, envoi via RPC, téléchargement PDF |
| `/admin` | Administration | `noindex, nofollow`, authentification **Supabase Auth** uniquement (un seul compte autorisé via `admins`) |
| `*` | 404 | Page « Page introuvable » avec retour vers l’accueil |

---

## 5. Parcours de prise de mesures

1. L’administratrice crée un ticket : nom du client, contact, sexe, format de mesures réutilisable (avec possibilité de cocher/décocher les champs et d’ajouter des mesures libres).
2. Le ticket fige une **copie (`fields`)** des mesures demandées : modifier un format ensuite n’altère pas les tickets existants.
3. Le lien `/mesure/:token` (jeton aléatoire **128 bits** généré côté PostgreSQL) est copiable ou envoyable par WhatsApp (directement vers le contact du client si c’est un numéro) **avec les liens des réseaux sociaux inclus**.
4. Le client saisit ses mesures en centimètres (sauvegarde brouillon dans son navigateur), vérifie, puis envoie via la RPC `submit_measurements`.
5. Statuts : **`cree` → `rempli` → `verifie`**. Le lien expire après **14 jours** ou **dès l’envoi**.
6. L’administratrice saisit les mesures réelles (`reelles`) dans l’admin et télécharge le **PDF atelier** (colonnes « Déclaré » et « Réel », pagination propre).

Catalogue par défaut (`src/config/measures.ts`, à valider avec la styliste) :
- **Haut** : encolure, carrure devant, carrure dos, poitrine, sous-poitrine, taille, longueur d’épaule, longueur de manche, tour de bras, poignet, longueur du haut.
- **Bas** : hanches, taille-genou, taille-sol, tour de cuisse, entrejambe, longueur voulue.
- **Extras catalogue** : longueur du bras, largeur du dos, tour du cou, largeur du vêtement, hauteur souhaitée.

---

## 6. Espace administratrice (`/admin`)

- **Tickets** : créer, copier le lien (avec retour visuel par ticket), envoyer par WhatsApp au client (avec réseaux sociaux), voir le statut, saisir et enregistrer le réel, marquer vérifié, télécharger le PDF atelier, supprimer.
- **Formats** : créer, modifier, supprimer des formats réutilisables de mesures.
- **Collection** : créer/modifier/publier/masquer/réordonner/supprimer des tenues et leurs variantes tissu/motif (photo, nom, couleur hex optionnelle, visibilité).
- **Réalisations (Clients)** : saisie obligatoire de la **date d’accord client** avant **tout téléversement de photo** et avant publication ; suppression nettoyant le fichier Storage.
- **Vidéos** : ajouter, modifier, publier/masquer, supprimer (URL `http(s)` validée, slug unique, image de couverture optionnelle).
- **Réglages** : WhatsApp, Instagram, TikTok, YouTube (URLs validées), texte « À propos », activation et message d’accueil d’**Agossi**.

---

## 7. Architecture technique & Supabase

**Front-end** : React 19, TypeScript, Vite, React Router 7, Tailwind CSS v4, `lucide-react`, `qrcode.react`, `jsPDF`, `@supabase/supabase-js`.  
**Déploiement front** : Vercel (réécriture SPA + en-têtes HTTP de sécurité dans `vercel.json`).

### Base de données (`supabase/migrations.sql` unique et idempotente)

| Table | Rôle | Accès |
|---|---|---|
| `admins` | Administratrice unique (`singleton = true`) | Lecture de sa propre ligne authentifiée |
| `outfits` | Tenues de la collection | Public (publiées), Admin (tout) |
| `outfit_variants` | Variantes tissu/motif liées à `outfits` | Public (si variante + tenue publiées), Admin (tout) |
| `creations` | Réalisations clients (`check (not publie or date_accord is not null)`) | Public (publiées avec accord), Admin (tout) |
| `videos` | Vidéos externes (`url_externe` http/https vérifiée) | Public (publiées), Admin (tout) |
| `measurement_formats` | Modèles réutilisables de mesures | Admin uniquement |
| `measure_tickets` | Tickets privés (jeton 128 bits, `format_id` FK `on delete set null`) | Admin uniquement ; public via RPC `get_ticket` |
| `measurements` | Valeurs `declarees` et `reelles` (JSONB) | Admin uniquement ; public via RPC `submit_measurements` |
| `settings` | Réglages publics + config Agossi (singleton) | Public (lecture), Admin (écriture) |
| `assistant_rate_limits` | Limitation de débit d’Agossi (IP hashée) | Edge Function (`service_role`) uniquement |

### Stockage Supabase (Storage)

- Bucket **`outfits`** (`public = true`) : photos de la collection, variantes et couvertures vidéo. Lecture publique, écriture/suppression réservées à l’admin.
- Bucket **`realisation-photos`** (`public = false`) : photos clients stockées sous `{creation_id}/{uuid}.webp`.
  - L’**insertion** exige en SQL que la création associée existe et possède une **`date_accord` non nulle**.
  - La **lecture** publique (via URLs signées) n’est autorisée que si la création est publiée et possède une `date_accord`.

### Fonctions SQL (`security definer`)

- `is_admin()` : vérifie `auth.uid()` dans `admins`.
- `get_ticket(p_token text)` : retourne uniquement les champs nécessaires au formulaire (`client`, `sexe`, `type_vetement`, `format_name`, `fields`, `expires_at`), jamais `contact`.
- `submit_measurements(p_token text, p_values jsonb)` : vérifie le jeton actif (`for update`), la taille JSON, que chaque clé appartient à `t.fields`, et que chaque valeur est un nombre valide entre `0` et `400`.

### Edge Functions

- `supabase/functions/agossi-chat` : chat IA Agossi propulsé par **Qwen**, alimenté par le catalogue public réel, rate-limité, sans exposition de clé secrète.

---

## 8. Exigences de sécurité & performance

### Sécurité
1. RLS activée sur **toutes** les tables et sur `storage.objects`.
2. Aucune clé secrète (`service_role`, `QWEN_API_KEY`) dans le code React.
3. Aucun identifiant ni donnée de démonstration en dur dans le dépôt.
4. En-têtes HTTP dans `vercel.json` : `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `X-Robots-Tag: noindex, nofollow` sur `/mesure/*` et `/admin`.
5. Validation stricte des URLs externes (`http:` / `https:`) et des IDs d’intégration vidéo.
6. Compression des images côté client avant upload (WebP, max 1600 px, qualité 0.80).

### Performance & légèreté
- Chargement paresseux (`lazy`) de toutes les routes secondaires et du tiroir **Agossi**.
- Cache mémoire léger sur les lectures publiques (aucune écriture `localStorage` à la lecture).
- `loading="lazy"` + `decoding="async"` sur les images secondaires, `fetchPriority="high"` sur l’image hero.
- Conversion recommandée des visuels statiques en WebP (~100–200 Ko max par image).
- Zéro dépendance lourde ajoutée (pas de SDK IA côté client, pas de lib de state externe).

---

## 9. Points à valider avec la styliste

- [ ] Liste définitive des mesures par défaut selon sa méthode de patronage.
- [ ] Nom, prix réels, tailles et photos définitives de la collection.
- [ ] Numéro WhatsApp professionnel et liens Instagram / TikTok / YouTube officiels.
- [ ] Biographie et portrait définitifs pour `/a-propos`.
- [ ] Validation du fournisseur et du nom exact du modèle **Qwen** à connecter sur `agossi-chat`.
- [ ] Choix de l’hébergement commercial (Vercel Pro ou alternative autorisant la vente ; limites Supabase gratuit : 500 Mo DB, 1 Go fichiers, pause après 7 jours sans activité).
