# FamousOutfits

Vitrine mobile-first et outil d’atelier pour FASSINOU Mechide Georgine Agossa, styliste modéliste en formation. Interface en français, React + TypeScript + Vite + Tailwind CSS.

Direction artistique : prune et ivoire, typographies **Cormorant Garamond** et **Manrope**, icônes SVG et animations discrètes. Les emojis ne sont pas utilisés dans l’interface.

## Lancer la démo

```bash
npm install
npm run dev
```

Ouvrez l’adresse indiquée par Vite. Les données de démonstration sont enregistrées dans le `localStorage` du navigateur.

- Espace administratrice : `/admin`
- Identifiants de démonstration : `admin` / `famous2026`
- **Tickets** : créer un lien privé avec le nom, le contact, le sexe et le format de mesures du client.
- **Formats** : créer, modifier ou réutiliser une liste de mesures ; ajouter des mesures libres comme « Hanche » ou « Longueur du bras ».
- **Collection** : créer une tenue avec son nom, sa description, son prix, sa devise, ses tailles, sa couverture et ses variantes de tissu.
- **Clients** : ajouter une réalisation client avec photo et date d’accord. Sans accord, elle reste masquée.
- **Vidéos** : ajouter une vidéo de démonstration avec son lien direct YouTube, TikTok ou Instagram.
- Le PDF est généré dans le navigateur avec `jsPDF`.

> Les contenus, photos, liens sociaux et identifiants de cette démo sont provisoires. Remplacez-les par les informations validées par l’administratrice. En production, ne laissez jamais les identifiants de démo dans le code.

## Routes publiques

- `/` : accueil luxe et parcours de mesures expliqué.
- `/collection` et `/collection/:id` : tenues, prix, tailles et variantes de tissu.
- `/realisations` et `/realisations/:id` : réalisations clients avec accord.
- `/videos` : cartes de vidéos. **Regarder** ouvre directement la vidéo sur sa plateforme.
- `/videos/:slug` : lecteur immersif avec bouton plein écran, lien direct, partage et QR téléchargeable.
- `/a-propos` : présentation et contacts.
- `/mesure/:token` : formulaire privé, en `noindex`, avec le nom et le sexe associés au ticket.
- `/admin` : administration.

## Mesures réutilisables

Un format contient une liste de champs (`MeasureDef`) : identifiant, libellé, aide et zone du schéma. Lors de la création d’un ticket, l’admin choisit un format, coche les champs à demander et peut ajouter un champ libre. Le ticket conserve une copie des champs : modifier un format ensuite ne modifie pas les formulaires déjà envoyés.

Le client remplit les mesures en centimètres, vérifie le récapitulatif, envoie puis télécharge le PDF avec les colonnes « Déclaré » et « Réel ».

## Production Supabase

1. Créez un projet Supabase et exécutez [`supabase/migrations.sql`](./supabase/migrations.sql).
2. Copiez `.env.example` vers `.env.local` avec l’URL et la clé **anon publique**.
3. Créez un seul compte administrateur dans Supabase Auth, désactivez les inscriptions et insérez son identifiant dans `admins`.
4. Branchez les getters du store sur `outfits`, `outfit_variants`, `measurement_formats`, `creations`, `videos`, `measure_tickets`, `measurements` et `settings`. `product_colors` est l’ancien modèle conservé pour la migration.
5. Les images sont envoyées dans le bucket Supabase `outfits` lorsqu’il est configuré ; en démo, elles sont compressées en WebP dans le navigateur.
6. Le formulaire client doit passer par les RPC `security definer` `get_ticket(token)` et `submit_measurements(token, values)`. Aucun accès public direct aux tickets, mesures ou formats de l’atelier.
7. Activez RLS sur toutes les tables. Le public ne lit que le contenu publié et les réglages publics. Une réalisation n’est publiée qu’avec une date d’accord du client.

Le jeton du formulaire doit être aléatoire d’au moins 128 bits et la page `/mesure` reste en `noindex`. Les vidéos restent hébergées sur YouTube, TikTok ou Instagram.

## Déploiement Vercel

```bash
npm run build
```

Déployez le dossier sur Vercel. `vercel.json` réécrit les routes vers `index.html` afin que les liens partagés ne renvoient pas de 404. Configurez les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans Vercel.

**Hébergement :** l’offre Vercel Hobby est réservée à un usage non commercial. Si FamousOutfits sert à vendre des créations, choisissez une offre Pro ou un hébergeur autorisant cet usage. Le plan Supabase gratuit a des limites de stockage et de pause après inactivité.

## Fichiers de configuration

- `src/theme.ts` : couleurs, polices et identité de la marque.
- `src/index.css` : thème Tailwind, composants et animations.
- `src/config/measures.ts` : catalogue unique des mesures et formats par défaut.
- `src/lib/supabase.ts` : client Supabase public uniquement.
- `supabase/migrations.sql` : schéma, RLS, RPC et stockage de production.
