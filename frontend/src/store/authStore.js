import { create } from "zustand";
import { authAPI } from "../api/endpoints";

const useAuthStore = create((set) => ({
  user:    null,
  token:   localStorage.getItem("token") || null,
  loading: false,
  error:   null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await authAPI.login({ email, password });
      localStorage.setItem("token", data.access_token);
      const me = await authAPI.me();
      set({ token: data.access_token, user: me.data, loading: false });
      return true;
    } catch (err) {
      set({ error: err.response?.data?.detail || "Login failed", loading: false });
      return false;
    }
  },

  register: async (email, username, password) => {
    set({ loading: true, error: null });
    try {
      await authAPI.register({ email, username, password });
      set({ loading: false });
      return true;
    } catch (err) {
      set({ error: err.response?.data?.detail || "Registration failed", loading: false });
      return false;
    }
  },

  fetchMe: async () => {
    try {
      const { data } = await authAPI.me();
      set({ user: data });
    } catch {
      set({ user: null, token: null });
      localStorage.removeItem("token");
    }
  },

  logout: () => {
    localStorage.removeItem("token");
    set({ user: null, token: null });
  },
}));

export default useAuthStore;
