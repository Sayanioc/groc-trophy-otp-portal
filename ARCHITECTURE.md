# Architecture and security decisions

```text
WhatsApp group common link
  → Next.js mobile UI
  → registered-number lookup (server only)
  → Twilio Verify WhatsApp OTP
  → signed HTTP-only session
  → result-scoped upload form
  → server image validation + duplicate detection
  → Supabase private Storage + PostgreSQL
  → admin review
  → Excel + full-resolution print ZIP
```

## Anti-spam controls

- unknown numbers never trigger an OTP;
- generic response prevents winner-number enumeration;
- per-number and per-IP request limits;
- OTP expires and is checked by Twilio Verify;
- result access is rechecked server-side for every upload;
- one current submission per official result, with revision increments;
- doubles require exactly two participant slots;
- exact SHA-256 and perceptual hash reject identical/near-identical doubles photos;
- private storage; only the admin photo proxy can view stored images;
- GitHub contains code only, never live phone numbers, secrets or photographs.
