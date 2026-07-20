import crypto from "node:crypto";
import twilio from "twilio";
import { env } from "@/lib/env";
const mockCodes = new Map<string, { code: string; expiresAt: number }>();

export async function sendOtp(phone: string): Promise<{ debugCode?: string }> {
  if (env.otpProvider === "mock") {
    const code = String(crypto.randomInt(100000, 999999));
    mockCodes.set(phone, { code, expiresAt: Date.now() + 5 * 60_000 });
    console.log(`[MOCK OTP] ${phone}: ${code}`);
    return env.showMockOtp ? { debugCode: code } : {};
  }
  if (!env.twilioAccountSid || !env.twilioAuthToken || !env.twilioVerifyServiceSid) throw new Error("Twilio Verify credentials are incomplete.");
  const client = twilio(env.twilioAccountSid, env.twilioAuthToken);
  try {
    await client.verify.v2.services(env.twilioVerifyServiceSid).verifications.create({ to: phone, channel: env.otpChannel as "whatsapp" | "sms" });
  } catch (error) {
    if (!env.allowSmsFallback || env.otpChannel === "sms") throw error;
    await client.verify.v2.services(env.twilioVerifyServiceSid).verifications.create({ to: phone, channel: "sms" });
  }
  return {};
}

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  if (env.otpProvider === "mock") {
    const record = mockCodes.get(phone);
    const ok = Boolean(record && record.expiresAt > Date.now() && crypto.timingSafeEqual(Buffer.from(record.code), Buffer.from(code)));
    if (ok) mockCodes.delete(phone);
    return ok;
  }
  const client = twilio(env.twilioAccountSid, env.twilioAuthToken);
  const check = await client.verify.v2.services(env.twilioVerifyServiceSid).verificationChecks.create({ to: phone, code });
  return check.status === "approved";
}
