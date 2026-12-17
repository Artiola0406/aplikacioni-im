import { useProfileContext } from '@/context/profile-context';

export type {
  ProfileSaveInput,
  ProfileSavePayload,
  ProfileValidationResult,
  UserProfile,
} from '@/context/profile-context';
export { validateProfileSave } from '@/context/profile-context';

export function useProfile() {
  const {
    profile,
    role,
    isAdmin,
    isCourier,
    loading,
    saving,
    error,
    refresh,
    saveProfile,
    patchProfile,
  } = useProfileContext();

  return {
    profile,
    role,
    isAdmin,
    isCourier,
    loading,
    saving,
    error,
    refresh,
    saveProfile,
    patchProfile,
  };
}