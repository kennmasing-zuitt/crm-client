/** Structural match for the GraphQL `PersonName` type. */
export interface PersonNameLike {
  given: string;
  middle?: string | null;
  family: string;
  suffix?: string | null;
  display?: string | null;
}

const join = (...pieces: (string | null | undefined)[]) =>
  pieces
    .map((piece) => piece?.trim())
    .filter(Boolean)
    .join(' ');

/** Given and middle names: "Maria Lourdes". */
export function givenNames(name: PersonNameLike): string {
  return join(name.given, name.middle);
}

/** Natural order: "Maria Lourdes Santos Jr." (the server's `display` when present). */
export function displayName(name: PersonNameLike | null | undefined): string {
  if (!name) return '';
  return name.display?.trim() || join(name.given, name.middle, name.family, name.suffix);
}

/** Registry order, family name first: "Santos, Maria Lourdes Jr." */
export function familyFirst(name: PersonNameLike | null | undefined): string {
  if (!name) return '';
  const rest = join(name.given, name.middle, name.suffix);
  return rest ? `${name.family.trim()}, ${rest}` : name.family.trim();
}

/** Two letters for the avatar: first given name + family name, "MS". */
export function initials(name: PersonNameLike | null | undefined): string {
  if (!name) return '';
  const first = name.given.trim().charAt(0);
  const last = name.family.trim().charAt(0);
  return `${first}${last}`.toLocaleUpperCase('en-PH');
}
