import { dil } from '@/auth/hyrja';
import { useSesioni } from '@/auth/sesioni';
import { useProfileContext } from '@/context/profile-context';

export function useAuth() {
  const { session, user, loading } = useSesioni();
  const {
    profile,
    loading: profileLoading,
    refresh: refreshProfile,
  } = useProfileContext();

  const displayName = profile?.full_name?.trim() ?? null;

  return {
    isAuthenticated: session !== null,
    isGuest: false,
    user,
    userEmail: user?.email ?? null,
    profile,
    profileLoading,
    refreshProfile,
    displayName,
    signOut: dil,
    loading,
  };
}