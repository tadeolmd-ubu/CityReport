import type { LoginResponse, RegisterInput, Role } from "./types";

/**
 * Demo accounts used when the API is not reachable, so the whole flow can be
 * demonstrated during the hackathon without a running backend.
 */
export type DemoAccount = {
  email: string;
  password: string;
  fullName: string;
  role: Role;
};

export const DEMO_PASSWORD = "demo1234";

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: "citizen@demo.com",
    password: DEMO_PASSWORD,
    fullName: "Carlos Citizen",
    role: "CITIZEN",
  },
  {
    email: "worker@demo.com",
    password: DEMO_PASSWORD,
    fullName: "Ana Worker",
    role: "WORKER",
  },
  {
    email: "gov@demo.com",
    password: DEMO_PASSWORD,
    fullName: "Grace Government",
    role: "GOVERNMENT",
  },
];

export const ROLE_LABELS: Record<Role, string> = {
  CITIZEN: "Ciudadano",
  WORKER: "Trabajador",
  GOVERNMENT: "Gobierno",
};

function toSession(account: DemoAccount): LoginResponse {
  return {
    token: `demo-token-${account.role.toLowerCase()}`,
    user: {
      id: `demo-${account.role.toLowerCase()}`,
      fullName: account.fullName,
      email: account.email,
      role: account.role,
    },
  };
}

/** Matches an email/password against the demo accounts. */
export function demoLogin(email: string, password: string): LoginResponse | null {
  const account = DEMO_ACCOUNTS.find(
    (a) => a.email.toLowerCase() === email.trim().toLowerCase(),
  );
  if (!account) return null;
  if (account.password !== password) return null;
  return toSession(account);
}

/** Creates a local demo session for a newly registered user (always CITIZEN). */
export function demoRegister(input: RegisterInput): LoginResponse {
  return {
    token: "demo-token-citizen",
    user: {
      id: `demo-${Date.now()}`,
      fullName: input.fullName,
      email: input.email,
      role: "CITIZEN",
    },
  };
}
