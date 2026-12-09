/** Mirrors backend/src/common/permissions.js. The API enforces them; the UI only hides what a role can't do. */
export type Role = "admin" | "editor" | "viewer";
export type Permission = "products.write" | "categories.write" | "images.write";

export interface IUser {
  id: string;
  userName: string;
  email: string;
  role: Role;
  permissions: Permission[];
}

export interface AuthResponse {
  accessToken: string;
  user: IUser;
}
