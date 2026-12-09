import { api } from "./api.service";
import type { AuthResponse } from "@/models/basic";

export const AuthService = {
  Login(data: { email: string; password: string }) {
    return api.post<AuthResponse>("/auth/login", data);
  },
  Register(data: { userName: string; email: string; password: string }) {
    return api.post<AuthResponse>("/auth/register", data);
  },
  Logout() {
    return api.post("/auth/logout");
  },
  ForgotPassword(email: string) {
    return api.post("/auth/forgot-password", { email });
  },
  RecoveryAccount(data: { token: string; password: string }) {
    return api.put("/auth/recovery-account", data);
  },
};
