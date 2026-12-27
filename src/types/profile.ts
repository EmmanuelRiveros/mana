export const AVATAR_IDS = ['sun', 'sprout', 'bird', 'fish', 'mountain', 'wheat'] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

/** Letras que admite el nombre. */
export const MAX_NAME_LENGTH = 24;

/** Datos personales. Solo se guardan en el dispositivo. */
export interface Profile {
  /** Vacío mientras la persona no escriba uno. */
  name: string;
  avatarId: AvatarId;
}

export const INITIAL_PROFILE: Profile = { name: '', avatarId: 'sun' };
