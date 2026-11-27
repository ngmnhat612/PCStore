export type Role = 'CUSTOMER' | 'ADMIN';

export interface JwtPayload {
    sub: string;
    email: string;
    role: Role;
    iat?: number;
    exp?: number;
}