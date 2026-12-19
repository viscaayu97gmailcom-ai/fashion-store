
export type UserRole = "CUSTOMER" | "ADMIN";

export interface AuthPayload {
  sub: string;
  email: string;
  name?: string;
  role: UserRole;
}

export function decodeAccessToken(
  token: string
): AuthPayload | null {
  try {
    const parts = token.split(".");
    const payloadPart = parts[1];

    if (!payloadPart) return null;

    const normalized = payloadPart
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const padded = normalized.padEnd(
      Math.ceil(normalized.length / 4) * 4,
      "="
    );

    const decoded = atob(padded);
    const bytes = Uint8Array.from(
      decoded,
      (character) => character.charCodeAt(0)
    );

    const payload = JSON.parse(
      new TextDecoder().decode(bytes)
    );

    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      !["CUSTOMER", "ADMIN"].includes(payload.role)
    ) {
      return null;
    }

    return payload as AuthPayload;
  } catch {
    return null;
  }
}
