# Améliorations de logique à étudier

Points repérés pendant la refonte de la vue publique. Rien de ce qui suit n'a été modifié dans le code.

Point retiré de la liste : l'accueil téléchargeait toute la collection pour afficher deux cartes. Ces cartes ont disparu avec le nouveau haut de page, l'appel aussi.

## 1. `/super-admin` s'affiche dans la mise en page publique

- **Où :** `src/components/Layout.tsx`, constante `isAdminPage`
- **Constat :** le test est `loc.pathname.startsWith('/admin')`. L'adresse `/super-admin` ne commence pas par `/admin`, donc la page reçoit l'en-tête et le pied de page publics (vérifié dans le navigateur). Une fois connecté, son propre en-tête s'y ajoute.
- **Proposition :** tester aussi `startsWith('/super-admin')`, comme le fait déjà `trackVisit` dans `src/lib/store.ts`.
- **Priorité :** moyenne

## 2. Couleurs écrites en dur dans la fiche de mesures

- **Où :** `src/lib/pdf.ts` (`#0E1F33` et `#8A3B5C`)
- **Constat :** la fiche générée garde l'ancien bleu nuit et l'ancien prune, elle ne suit pas la nouvelle palette. C'est un point visuel plutôt que de logique.
- **Proposition :** passer à `#3D1024` et `#A11D55`.
- **Priorité :** faible

## 3. Les vidéos n'ont pas de catégorie en base

- **Où :** table `videos` (`supabase/migrations.sql`), `src/components/VideosAdmin.tsx`, `src/pages/Videos.tsx`
- **Constat :** la page Vidéos n'a pas de filtres. Les titres sont écrits librement, on ne peut donc pas en déduire une catégorie fiable.
- **Proposition :** ajouter une colonne `categorie` et un choix dans une liste courte et fixe dans l'admin, puis afficher les filtres à partir de ce champ.
- **Priorité :** faible, à faire quand il y aura beaucoup de vidéos

## 4. Pas de vraie couverture pour les vidéos

- **Où :** table `videos`, colonne `cover_url`
- **Constat :** la colonne existe en base, mais ni l'admin ni le site ne l'utilisent. Les pages Vidéos et Réalisations chargent donc le début de chaque fichier vidéo pour en montrer la première image, ce qui est plus lent qu'une photo en connexion mobile.
- **Proposition :** enregistrer une image de couverture à l'envoi de la vidéo depuis l'admin, et l'afficher dans les listes.
- **Priorité :** moyenne

## 5. Le retour sur une liste perd parfois la position

- **Où :** `src/App.tsx`, enregistrement et restauration du défilement
- **Constat :** en revenant d'une réalisation ouverte tout en bas d'une longue liste, sur mobile, la page revient parfois près du haut (2 fois sur 6 essais mobiles, avec 14 réalisations simulées et un PC de test très chargé). Le nombre de cartes affichées, lui, est bien conservé.
- **Cause probable, non confirmée :** la page de détail est plus courte, le navigateur remonte donc tout seul, et cette position est enregistrée à la place de celle de la liste.
- **Proposition :** figer la position de la liste au moment du clic, avant le changement de page.
- **Priorité :** moyenne

## 6. La plupart des vidéos sont dans un format que certains navigateurs n'affichent pas

- **Où :** fichiers envoyés depuis l'admin (réalisations et vidéos)
- **Constat :** 14 fichiers publiés sur 19 sont en HEVC (H.265) : 2 réalisations sur 5 et 12 vidéos sur 14. Un navigateur sans décodeur HEVC lit le son mais laisse l'image noire (vérifié avec Edge sous Windows). Les listes affichent alors un fond uni à la place de la couverture, mais la lecture reste noire.
- **Fichiers concernés, réalisations :** Jupe ovale et haut, Robe chauve souris.
- **Fichiers concernés, vidéos :** toutes sauf « Welcome » et « +4 tips pour porter ton haut made by famous ».
- **Proposition :** convertir ces fichiers en MP4 H.264 et les renvoyer, puis refuser ou signaler le HEVC à l'envoi dans l'admin.
- **Priorité :** haute
