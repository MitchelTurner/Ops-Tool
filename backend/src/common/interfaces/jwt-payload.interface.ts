export interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
  orgId: string;
}

export interface AuthenticatedUser extends JwtPayload {}
