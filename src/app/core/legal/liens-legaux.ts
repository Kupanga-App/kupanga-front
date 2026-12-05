/**
 * Pages légales servies par l'application (routes publiques, sans compte).
 * En production, déclarer les mêmes adresses (https://<domaine du front>/confidentialite et /conditions)
 * dans Google Auth Platform (Branding).
 */
export const LIENS_LEGAUX = {
  confidentialite: '/confidentialite',
  conditions: '/conditions',
} as const;

/** Date affichée en tête des deux pages : à changer à chaque modification du texte. */
export const DATE_MISE_A_JOUR_LEGALE = '5 décembre 2026';

/**
 * Informations sur l'éditeur, reprises dans les deux pages : remplacer chaque valeur entre crochets.
 * Tant qu'une valeur commence par « [ », elle est surlignée dans la page.
 */
export const EDITEUR = {
  // Pilote sans structure ni adresse publiable : éditeur non professionnel (LCEN, art. 6, III, 2). À remplacer par la
  // raison sociale et l'adresse (ou une domiciliation) dès qu'une structure existe ou qu'une activité commerciale démarre.
  nom: 'projet personnel, édité à titre non professionnel',
  adresse: 'identité et adresse communiquées à l’hébergeur (loi pour la confiance dans l’économie numérique, art. 6, III, 2)',
  contact: 'contact@kupanga-immo.com',
  hebergeur: 'OVH SAS, 2 rue Kellermann, 59100 Roubaix, France ; serveur situé à Francfort (Allemagne)',
  droitApplicable: 'Droit français ; à défaut d’accord amiable, les tribunaux français compétents',
} as const;

export function aCompleter(valeur: string): boolean {
  return valeur.startsWith('[');
}
