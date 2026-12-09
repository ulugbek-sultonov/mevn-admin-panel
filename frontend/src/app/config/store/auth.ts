import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { AuthService } from "@/services/auth.service";
import { TOKEN_KEY, refreshToken } from "@/services/api.service";
import type { AuthResponse, IUser } from "@/models/basic";

export const useAuth = defineStore("auth", () => {
  const user = ref<IUser | null>(null);
  const isAuth = computed(() => user.value !== null);
  /** The session was restored (or found missing) once; the router guard waits for it. */
  let restoring: Promise<void> | null = null;

  function apply(data: AuthResponse) {
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    user.value = data.user;
  }

  /** Restores the session from the refresh cookie once per page load. */
  function restore() {
    restoring ??= (async () => {
      if (!localStorage.getItem(TOKEN_KEY)) return;
      try {
        // ponytail: /auth/get-user returns every user (backend bug), so the user comes from refresh
        user.value = (await refreshToken()).user;
      } catch {
        localStorage.removeItem(TOKEN_KEY);
      }
    })();
    return restoring;
  }

  async function login(email: string, password: string) {
    apply((await AuthService.Login({ email, password })).data);
  }

  async function register(userName: string, email: string, password: string) {
    apply((await AuthService.Register({ userName, email, password })).data);
  }

  async function logout() {
    try {
      await AuthService.Logout();
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      user.value = null;
    }
  }

  return { user, isAuth, restore, login, register, logout };
});
