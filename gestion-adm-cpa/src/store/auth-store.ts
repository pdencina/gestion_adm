import { create } from 'zustand';
import { Profile, UserRole } from '@/types/database';

interface AuthState {
  profile: Profile | null;
  isLoading: boolean;
  setProfile: (profile: Profile | null) => void;
  setLoading: (loading: boolean) => void;
  hasRole: (roles: UserRole[]) => boolean;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  profile: null,
  isLoading: true,
  setProfile: (profile) => set({ profile }),
  setLoading: (isLoading) => set({ isLoading }),
  hasRole: (roles) => {
    const { profile } = get();
    return profile ? roles.includes(profile.role) : false;
  },
  isAdmin: () => {
    const { profile } = get();
    return profile?.role === 'admin' || profile?.role === 'pastor';
  },
}));
