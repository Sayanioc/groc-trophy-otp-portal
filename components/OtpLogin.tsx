"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function OtpLogin() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [debug, setDebug] = useState("");

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setInterval(() => setSeconds((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  async function request() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone, consent }),
      });

      const body = await response.json();

      if (!response.ok) {
        setError(body.error || "Unable to request OTP");
        return;
      }

      setMessage(body.message);
      setDebug(body.debugCode || "");
      setStep("code");
      setSeconds(60);
    } catch {
      setError("OTP service is temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }

  async function verify() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });

      const body = await response.json();

      if (!response.ok) {
        setError(body.error || "Verification failed");
        return;
      }

      router.push("/portal");
      router.refresh();
    } catch {
      setError("Verification service is temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card">
      <h2>Secure winner login</h2>

      <p className="muted">
        Use the registered mobile number supplied during event registration.
        An SMS OTP is sent only when that number belongs to an official winner.
      </p>

      {error && <p className="error">{error}</p>}

      {message && (
        <p className="success">
          {message}
          {debug && (
            <>
              {" "}
              Demo OTP: <strong>{debug}</strong>
            </>
          )}
        </p>
      )}

      {step === "phone" ? (
        <>
          <label>Registered mobile number</label>
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            inputMode="tel"
            placeholder="10-digit mobile number"
          />

          <label
            style={{
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
              fontWeight: 500,
            }}
          >
            <input
              style={{ width: 18, marginTop: 3 }}
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
            />
            <span>
              I consent to receiving a one-time SMS verification message for
              this trophy-photo submission.
            </span>
          </label>

          <button
            className="button primary full"
            disabled={loading || !consent}
            onClick={request}
          >
            {loading ? "Checking…" : "Send OTP by SMS"}
          </button>
        </>
      ) : (
        <>
          <label>Enter 6-digit OTP</label>
          <input
            className="otpBoxes"
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            inputMode="numeric"
            autoComplete="one-time-code"
          />

          <button
            className="button primary full"
            disabled={loading || code.length !== 6}
            onClick={verify}
          >
            {loading ? "Verifying…" : "Verify and continue"}
          </button>

          <button
            className="button secondary full"
            disabled={seconds > 0 || loading}
            onClick={request}
          >
            {seconds > 0 ? `Resend in ${seconds}s` : "Resend OTP"}
          </button>

          <button
            className="button secondary full"
            onClick={() => {
              setStep("phone");
              setMessage("");
              setCode("");
            }}
          >
            Change number
          </button>
        </>
      )}
    </section>
  );
}
