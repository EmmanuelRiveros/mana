import { useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { AVATAR_IDS, type Profile } from '../../types/profile';
import { Button } from '../layout/Button';
import { Modal } from '../layout/Modal';
import { Avatar } from './Avatar';

const MAX_NAME_LENGTH = 24;

interface EditProfileDialogProps {
  profile: Profile;
  onSave: (profile: Profile) => void;
  onClose: () => void;
}

export function EditProfileDialog({ profile, onSave, onClose }: EditProfileDialogProps) {
  const t = useMessages();
  const [name, setName] = useState(profile.name);
  const [avatarId, setAvatarId] = useState(profile.avatarId);

  return (
    <Modal title={t.profile.edit} onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({ name: name.trim(), avatarId });
        }}
      >
        <label className="block font-bold">
          {t.profile.name}
          <input
            type="text"
            value={name}
            maxLength={MAX_NAME_LENGTH}
            autoComplete="given-name"
            enterKeyHint="done"
            onChange={(event) => setName(event.target.value)}
            className="mt-2 block w-full border-2 border-stone-300 bg-white px-4 py-3 text-lg font-normal"
          />
        </label>
        <fieldset>
          <legend className="font-bold">{t.profile.avatar}</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {AVATAR_IDS.map((id) => (
              <label
                key={id}
                className="relative grid cursor-pointer place-items-center rounded-2xl border-2 border-stone-200 bg-white p-2 has-checked:border-amber-500 has-checked:bg-amber-50 has-focus-visible:ring-2 has-focus-visible:ring-amber-500"
              >
                <input
                  type="radio"
                  name="avatar"
                  value={id}
                  checked={id === avatarId}
                  onChange={() => setAvatarId(id)}
                  className="sr-only"
                />
                <Avatar id={id} size="medium" />
                <span className="sr-only">{t.profile.avatars[id]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Button type="submit">{t.profile.save}</Button>
      </form>
    </Modal>
  );
}
