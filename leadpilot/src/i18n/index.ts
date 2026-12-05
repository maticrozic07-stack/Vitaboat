import { sl } from "./sl";

// Trenutno je na voljo slovenščina. Za mednarodno širitev dodajte nove slovarje in
// izbiro jezika (npr. glede na business.language ali nastavitev uporabnika).
export const dictionaries = { sl } as const;
export type Locale = keyof typeof dictionaries;
export const t = dictionaries.sl;

/** Varno branje oznake iz slovarja (vrne ključ, če prevoda ni). */
export const label = (map: Record<string, string>, key: string | null | undefined) =>
  key ? (map[key] ?? key) : "—";
