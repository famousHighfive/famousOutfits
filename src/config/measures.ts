/**
 * Liste des mesures — fichier de configuration UNIQUE.
 * À valider par l'administratrice (point à confirmer du cahier des charges).
 * Toutes les mesures sont en centimètres (cm).
 */
export type GarmentType = 'haut' | 'robe' | 'jupe' | 'pantalon' | 'accessoire' | 'autre'

export interface MeasureDef {
  id: string
  label: string
  hint: string // aide courte affichée sous le champ
  zone: 'haut' | 'bas' // pour le schéma
}

export const GARMENT_LABELS: Record<GarmentType, string> = {
  haut: 'Haut / Top',
  robe: 'Robe',
  jupe: 'Jupe',
  pantalon: 'Pantalon',
  accessoire: 'Accessoire',
  autre: 'Autre création',
}

const HAUT: MeasureDef[] = [
  { id: 'encolure', label: 'Encolure', hint: 'Tour du cou, à la base du cou.', zone: 'haut' },
  { id: 'carrure_devant', label: 'Carrure devant', hint: 'D\'une épaule à l\'autre, devant.', zone: 'haut' },
  { id: 'carrure_dos', label: 'Carrure dos', hint: 'D\'une épaule à l\'autre, dans le dos.', zone: 'haut' },
  { id: 'poitrine', label: 'Poitrine', hint: 'Au plus fort, sans serrer.', zone: 'haut' },
  { id: 'sous_poitrine', label: 'Sous-poitrine', hint: 'Juste sous la poitrine.', zone: 'haut' },
  { id: 'taille', label: 'Tour de taille', hint: 'Au creux de la taille.', zone: 'haut' },
  { id: 'longueur_epaule', label: 'Longueur d\'épaule', hint: 'De l\'encolure à l\'épaule.', zone: 'haut' },
  { id: 'longueur_manche', label: 'Longueur de manche', hint: 'De l\'épaule au poignet.', zone: 'haut' },
  { id: 'tour_bras', label: 'Tour de bras', hint: 'Au plus fort du bras.', zone: 'haut' },
  { id: 'poignet', label: 'Poignet', hint: 'Tour du poignet.', zone: 'haut' },
  { id: 'longueur_haut', label: 'Longueur du haut', hint: 'De l\'épaule à la taille / au bas souhaité.', zone: 'haut' },
]

const BAS: MeasureDef[] = [
  { id: 'hanches', label: 'Hanches', hint: 'Au plus fort des hanches.', zone: 'bas' },
  { id: 'taille_genou', label: 'Taille-genou', hint: 'Hauteur de la taille au genou.', zone: 'bas' },
  { id: 'taille_sol', label: 'Taille-sol', hint: 'Hauteur de la taille au sol.', zone: 'bas' },
  { id: 'tour_cuisse', label: 'Tour de cuisse', hint: 'Au plus fort de la cuisse.', zone: 'bas' },
  { id: 'entrejambe', label: 'Entrejambe', hint: 'De l\'entrejambe à la cheville.', zone: 'bas' },
  { id: 'longueur_voulue', label: 'Longueur voulue', hint: 'Longueur finale souhaitée du vêtement.', zone: 'bas' },
]

export const MEASURES_BY_GARMENT: Record<GarmentType, MeasureDef[]> = {
  haut: HAUT,
  robe: [...HAUT, ...BAS],
  jupe: [HAUT.find((m) => m.id === 'taille')!, ...BAS],
  pantalon: [HAUT.find((m) => m.id === 'taille')!, ...BAS],
  accessoire: [],
  autre: [],
}

const EXTRA_MEASURES: MeasureDef[] = [
  { id: 'longueur_bras', label: 'Longueur du bras', hint: 'De l’épaule à la pointe du bras ou à la longueur souhaitée.', zone: 'haut' },
  { id: 'largeur_dos', label: 'Largeur du dos', hint: 'D’une aisselle à l’autre, dans le dos.', zone: 'haut' },
  { id: 'tour_cou', label: 'Tour du cou', hint: 'Tour du cou sans serrer.', zone: 'haut' },
  { id: 'largeur_vetement', label: 'Largeur du vêtement', hint: 'Largeur finale souhaitée, à plat.', zone: 'haut' },
  { id: 'hauteur_souhaitee', label: 'Hauteur souhaitée', hint: 'Hauteur finale du vêtement ou de l’accessoire.', zone: 'bas' },
]

/** Catalogue utilisé par l’admin pour composer un format réutilisable. */
export const MEASURE_CATALOG: MeasureDef[] = Array.from(
  new Map([...HAUT, ...BAS, ...EXTRA_MEASURES].map((measure) => [measure.id, measure])).values(),
)

export const EXPIRY_DAYS = 14
