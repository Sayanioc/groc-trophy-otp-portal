export const dynamic = "force-dynamic";

import OtpLogin from "@/components/OtpLogin";
import { getParticipantSession } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function Home() {
  if (await getParticipantSession()) {
    redirect("/portal");
  }

  return (
    <main className="shell">
      <section className="hero">
        <h1>
          <span className="gold">🏆</span> Trophy Photo Portal
        </h1>
        <p>
          GROC Indoor Games 2026 · Registered-winner verification through SMS
          OTP.
        </p>
        <div className="steps">
          <span>1 Verify number</span>
          <span>2 View your results</span>
          <span>3 Upload required photos</span>
          <span>4 Admin-approved print package</span>
        </div>
      </section>

      <OtpLogin />
    </main>
  );
}
