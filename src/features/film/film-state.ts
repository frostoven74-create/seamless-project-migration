/** Shared clock handle: the film writes one number, every scene reads it inside useFrame. */
export type FilmRef = { current: { t: number } };
