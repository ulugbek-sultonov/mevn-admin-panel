export interface IUser {
  id: string;
  userName: string;
  email: string;
  isActivated: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: IUser;
}
