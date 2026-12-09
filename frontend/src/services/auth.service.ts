import { api } from "./api.service";
import type { AuthResponse } from "@/models/basic";

export const AuthService = {
  Login(data: { email: string; password: string }) {
    return api.post<AuthResponse>("/auth/login", data);
  },
  /** Public demo credentials; 404 when the server runs without a demo. */
  DemoAccount() {
    return api.get<{ email: string; password: string }>("/demo/account");
  },
  Logout() {
    return api.post("/auth/logout");
  },
  ForgotPassword(email: string) {
    return api.post("/auth/forgot-password", { email });
  },
  ResetPassword(data: { token: string; password: string }) {
    return api.post("/auth/reset-password", data);
  },
};
