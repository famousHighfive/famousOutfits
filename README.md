# FamousOutfits

Vitrine mobile-first, assistant IA (**Agossi**) et outil d’atelier sur mesure pour **FASSINOU Mechide Georgine Agossa**, styliste modéliste en formation.

- Cahier des charges complet : [`cdc.md`](./cdc.md)
- Schéma unique Supabase (idempotent) : [`supabase/migrations.sql`](./supabase/migrations.sql)
- Edge Function IA (Qwen) : [`supabase/functions/agossi-chat/index.ts`](./supabase/functions/agossi-chat/index.ts)

## Fonctionnalités principales

- **3 thèmes** : **Clair** (ivoire & prune), **Sombre** (velours nuit), et **Mechide** (thème signature *Rose d’amour*).
- **Chat IA Agossi** (modèle **Qwen** via Edge Function sécurisée) : informée en temps réel par les vraies données publiées de l’atelier.
- **Collection** multi-tenues avec prix, tailles et variantes de tissu/motif.
- **Réalisations clients** stockées dans un bucket privé (`realisation-photos`) : upload et publication **bloqués en base** sans date d’accord client.
- **Vidéos externes** (YouTube, TikTok, Instagram) avec lecteur `/videos/:slug`, partage et QR code PNG permanent.
- **Prise de mesures** par ticket privé (jeton 128 bits, formats réutilisables, RPC `get_ticket` / `submit_measurements`, expiration 14 jours ou après envoi, PDF atelier « Déclaré » / « Réel »).
- **Administration** (`/admin`) sécurisée par **Supabase Auth** (compte admin unique via `admins`).

## Variables d’environnement

Copiez `.env.example` vers `.env.local` et renseignez :

```env
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre_cle_publique_anon
```

Les clés secrètes (`QWEN_API_KEY`, `service_role`) ne sont **jamais** placées dans le code React : elles sont stockées via `supabase secrets set`.

## Déploiement

1. Appliquer `supabase/migrations.sql` via `supabase db push` ou l’éditeur SQL.
2. Créer l’unique compte admin dans Supabase Auth (inscriptions désactivées) et l’insérer dans `public.admins`.
3. Déployer la fonction `agossi-chat` et définir les secrets `QWEN_API_KEY`, `QWEN_API_URL`, `QWEN_MODEL`.
4. Copier l’avatar d’Agossi vers `public/images/agossi-avatar.jpg` et optimiser les images en WebP.
5. Compiler avec `npm run build` et déployer sur Vercel (`vercel.json` inclut la réécriture SPA et les en-têtes HTTP de sécurité).
