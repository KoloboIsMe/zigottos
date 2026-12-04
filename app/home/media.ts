/** Téléphone : écran étroit, ou écran tactile bas (téléphone en paysage). Les tablettes n'en font pas partie. */
export const PHONE_QUERY = "(max-width: 639px), (pointer: coarse) and (max-height: 500px)";
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
/** La réfraction réelle est réservée aux écrans pilotés à la souris (coût GPU). */
export const LENS_QUERY = "(pointer: fine) and (min-width: 640px)";
