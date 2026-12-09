export interface IUser {
  id: string;
  userName: string;
  email: string;
}

export interface AuthResponse {
  accessToken: string;
  user: IUser;
}
