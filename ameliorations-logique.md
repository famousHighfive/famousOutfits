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
