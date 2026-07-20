function read(name: string, fallback = ""): string {
  return process.env[name]?.trim() || fallback;
}
export const env = {
  dataBackend: read("DATA_BACKEND", "local"),
  otpProvider: read("OTP_PROVIDER", "mock"),
  showMockOtp: read("SHOW_MOCK_OTP", "false") === "true",
  localRegistryPath: read("LOCAL_REGISTRY_PATH", "private/winner_registry.json"),
  sessionSecret: read("SESSION_SECRET"),
  adminPassword: read("ADMIN_PASSWORD"),
  supabaseUrl: read("SUPABASE_URL"),
  supabaseServiceRoleKey: read("SUPABASE_SERVICE_ROLE_KEY"),
  supabaseBucket: read("SUPABASE_STORAGE_BUCKET", "trophy-photos"),
  twilioAccountSid: read("TWILIO_ACCOUNT_SID"),
  twilioAuthToken: read("TWILIO_AUTH_TOKEN"),
  twilioVerifyServiceSid: read("TWILIO_VERIFY_SERVICE_SID"),
  otpChannel: read("OTP_CHANNEL", "whatsapp"),
  allowSmsFallback: read("ALLOW_SMS_FALLBACK", "false") === "true",
  appName: read("APP_NAME", "GROC Trophy Portal"),
};
export function assertSessionSecret(): void {
  if (env.sessionSecret.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters.");
}
