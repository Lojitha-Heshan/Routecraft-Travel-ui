export type Role = 'CUSTOMER' | 'STAFF' | 'ADMIN';

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresInSeconds: number;
  email: string;
  role: Role;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface Session {
  token: string;
  email: string;
  role: Role;
  expiresAt: number; // epoch milliseconds
}
