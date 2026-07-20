import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { env, assertSessionSecret } from "@/lib/env";
const encoder = new TextEncoder();
const participantCookie = "groc_participant_session";
const adminCookie = "groc_admin_session";

async function sign(payload: Record<string, unknown>, lifetime: string): Promise<string> {
  assertSessionSecret();
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(lifetime).sign(encoder.encode(env.sessionSecret));
}
async function verify(token?: string): Promise<Record<string, unknown> | null> {
  if (!token) return null;
  try {
    assertSessionSecret();
    const result = await jwtVerify(token, encoder.encode(env.sessionSecret));
    return result.payload as Record<string, unknown>;
  } catch { return null; }
}
export async function setParticipantSession(phone: string): Promise<void> {
  const jar = await cookies();
  jar.set(participantCookie, await sign({ role: "participant", phone }, "2h"), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 7200 });
}
export async function getParticipantSession(): Promise<{ phone: string } | null> {
  const jar = await cookies(); const payload = await verify(jar.get(participantCookie)?.value);
  return payload?.role === "participant" && typeof payload.phone === "string" ? { phone: payload.phone } : null;
}
export async function clearParticipantSession(): Promise<void> { (await cookies()).delete(participantCookie); }
export async function setAdminSession(): Promise<void> {
  const jar = await cookies();
  jar.set(adminCookie, await sign({ role: "admin" }, "8h"), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 28800 });
}
export async function isAdmin(): Promise<boolean> {
  const jar = await cookies(); const payload = await verify(jar.get(adminCookie)?.value); return payload?.role === "admin";
}
export async function clearAdminSession(): Promise<void> { (await cookies()).delete(adminCookie); }
