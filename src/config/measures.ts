/**
 * Liste des mesures — fichier de configuration UNIQUE.
 * Issu directement du cahier de patronage de FamousOutfits.
 * NB : Les mesures se prennent sur le centimètre (cm) français
 * (sauf mention « numéro chinois » sur les longueurs femme).
 */
export type GarmentType = 'haut' | 'robe' | 'jupe' | 'pantalon' | 'accessoire' | 'autre'

export interface MeasureDef {
  id: string
  label: string
  hint: string
  zone: 'haut' | 'bas'
}

export interface MeasureGroup {
  id: string
  title: string
  subtitle: string
  items: MeasureDef[]
}

export const GARMENT_LABELS: Record<GarmentType, string> = {
  haut: 'Haut / Boumba',
  robe: 'Robe',
  jupe: 'Jupe',
  pantalon: 'Pantalon',
  accessoire: 'Accessoire',
  autre: 'Sur mesure',
}

export const MEASURE_GROUPS: MeasureGroup[] = [
  {
    id: 'femme-longueur',
    title: 'Femme — Mesures de longueur',
    subtitle: 'Numéro chinois',
    items: [
      { id: 'longueur_poitrine', label: 'Longueur poitrine', hint: 'Hauteur jusqu’à la pointe de la poitrine (numéro chinois).', zone: 'haut' },
      { id: 'longueur_sous_seins', label: 'Longueur taille sous-seins', hint: 'Hauteur jusqu’au dessous des seins (numéro chinois).', zone: 'haut' },
      { id: 'longueur_taille', label: 'Longueur taille', hint: 'Hauteur jusqu’au creux de la taille (numéro chinois).', zone: 'haut' },
      { id: 'longueur_corsage', label: 'Longueur corsage', hint: 'Hauteur du corsage (numéro chinois).', zone: 'haut' },
      { id: 'longueur_hanche', label: 'Longueur hanche', hint: 'Hauteur jusqu’aux hanches (numéro chinois).', zone: 'bas' },
      { id: 'longueur_genou', label: 'Longueur genou', hint: 'Hauteur jusqu’au genou (numéro chinois).', zone: 'bas' },
      { id: 'longueur_totale', label: 'Longueur totale', hint: 'Longueur totale voulue (numéro chinois).', zone: 'bas' },
      { id: 'longueur_manche', label: 'Longueur manche', hint: 'De l’épaule à la longueur de manche voulue (numéro chinois).', zone: 'haut' },
    ],
  },
  {
    id: 'femme-perimetre',
    title: 'Femme — Mesures de périmètre',
    subtitle: 'En cm français',
    items: [
      { id: 'tour_encolure', label: 'Tour d’encolure', hint: 'Tour du cou, à la base (numéro français).', zone: 'haut' },
      { id: 'tour_poitrine', label: 'Tour de poitrine', hint: 'Au plus fort de la poitrine, sans serrer.', zone: 'haut' },
      { id: 'tour_sous_seins', label: 'Tour sous-seins', hint: 'Juste sous la poitrine.', zone: 'haut' },
      { id: 'tour_taille', label: 'Tour de taille', hint: 'Au creux de la taille.', zone: 'haut' },
      { id: 'tour_corsage', label: 'Tour de corsage', hint: 'Tour au niveau du corsage.', zone: 'haut' },
      { id: 'tour_hanche', label: 'Tour de hanche', hint: 'Au plus fort des hanches.', zone: 'bas' },
      { id: 'tour_total', label: 'Tour total', hint: 'Tour total selon le modèle souhaité.', zone: 'bas' },
      { id: 'tour_manche', label: 'Tour manche', hint: 'Au plus fort du bras / de la manche.', zone: 'haut' },
    ],
  },
  {
    id: 'femme-largeur',
    title: 'Femme — Mesures de largeur',
    subtitle: 'En cm français',
    items: [
      { id: 'ecartement_seins', label: 'Écartement des seins', hint: 'Distance entre les deux pointes de poitrine.', zone: 'haut' },
      { id: 'epaules', label: 'Épaules', hint: 'D’une épaule à l’autre.', zone: 'haut' },
    ],
  },
  {
    id: 'homme-haut',
    title: 'Homme — Coupe locale (Haut / Boumba)',
    subtitle: 'Centimètre (cm) français',
    items: [
      { id: 'h_encolure', label: 'Encolure', hint: 'Tour du cou, à la base du cou (cm français).', zone: 'haut' },
      { id: 'h_longueur_boumba', label: 'Longueur boumba (LB)', hint: 'De l’épaule jusqu’au bas souhaité du boumba.', zone: 'haut' },
      { id: 'h_epaule', label: 'Épaule (EP)', hint: 'D’une épaule à l’autre.', zone: 'haut' },
      { id: 'h_longueur_manche', label: 'Longueur manche (LM)', hint: 'De l’épaule jusqu’au bout de la manche.', zone: 'haut' },
      { id: 'h_tour_manche', label: 'Tour manche (TM)', hint: 'Au plus fort du bras / de la manche.', zone: 'haut' },
      { id: 'h_tour_poitrine', label: 'Tour poitrine (TP)', hint: 'Au plus fort de la poitrine, sans serrer.', zone: 'haut' },
    ],
  },
  {
    id: 'homme-pantalon',
    title: 'Homme — Coupe locale (Pantalon)',
    subtitle: 'Centimètre (cm) français',
    items: [
      { id: 'h_longueur_pantalon', label: 'Longueur pantalon (LP)', hint: 'De la taille jusqu’au bas du pantalon.', zone: 'bas' },
      { id: 'h_longueur_genou', label: 'Longueur genou (LG)', hint: 'De la taille jusqu’au genou.', zone: 'bas' },
      { id: 'h_tour_ceinture', label: 'Tour ceinture (T ceinture)', hint: 'Tour au niveau de la ceinture.', zone: 'bas' },
      { id: 'h_tour_taille', label: 'Tour taille (TT)', hint: 'Tour de taille.', zone: 'bas' },
      { id: 'h_tour_cuisse', label: 'Tour cuisse (T cuis)', hint: 'Au plus fort de la cuisse.', zone: 'bas' },
      { id: 'h_tour_bas', label: 'Tour du bas (Tour b)', hint: 'Largeur / tour du bas du pantalon.', zone: 'bas' },
      { id: 'h_tour_hanche', label: 'Tour hanche (TH)', hint: 'Au plus fort des hanches.', zone: 'bas' },
    ],
  },
]

/** Catalogue complet issu du cahier de patronage (sans doublon). */
export const MEASURE_CATALOG: MeasureDef[] = Array.from(
  new Map(MEASURE_GROUPS.flatMap((g) => g.items).map((m) => [m.id, m])).values(),
)

/** Repli uniquement si un ancien ticket ne contient pas de champs. */
export const MEASURES_BY_GARMENT: Record<GarmentType, MeasureDef[]> = {
  haut: MEASURE_GROUPS.find((g) => g.id === 'homme-haut')!.items,
  robe: [
    ...MEASURE_GROUPS.find((g) => g.id === 'femme-longueur')!.items,
    ...MEASURE_GROUPS.find((g) => g.id === 'femme-perimetre')!.items,
    ...MEASURE_GROUPS.find((g) => g.id === 'femme-largeur')!.items,
  ],
  jupe: MEASURE_GROUPS.find((g) => g.id === 'femme-perimetre')!.items,
  pantalon: MEASURE_GROUPS.find((g) => g.id === 'homme-pantalon')!.items,
  accessoire: [],
  autre: [],
}

export const MEASURE_NOTE = 'NB : les mesures se prennent sur le centimètre (cm) français.'

export const EXPIRY_DAYS = 14
