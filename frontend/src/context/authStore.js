import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import api from '../lib/api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user:         null,
      accessToken:  null,
      refreshToken: null,
      isLoading:    false,
      error:        null,

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.post('/auth/login', { email, password });
          const { access_token, refresh_token, user } = data.data;

          // Write to localStorage synchronously BEFORE setting state
          // This ensures RequireAuth reads a valid token even during React re-renders
          localStorage.setItem('access_token',  access_token);
          localStorage.setItem('refresh_token', refresh_token);

          set({
            user,
            accessToken:  access_token,
            refreshToken: refresh_token,
            isLoading:    false,
            error:        null,
          });

          return { success: true, role: user.role, user };
        } catch (err) {
          const message = err.response?.data?.message || 'Login failed.';
          set({ error: message, isLoading: false });
          return { success: false, message };
        }
      },

      logout: () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        set({ user: null, accessToken: null, refreshToken: null, error: null });
      },

      setUser:          (user) => set({ user }),
      isAuthenticated:  () => !!(get().accessToken && get().user),
      hasRole:          (...roles) => roles.includes(get().user?.role),
    }),
    {
      name:    'airsp-auth',
      storage: createJSONStorage(() => localStorage),
      // Only persist auth data — never persist loading/error state
      partialize: (state) => ({
        user:         state.user,
        accessToken:  state.accessToken,
        refreshToken: state.refreshToken,
      }),
    },
  ),
);