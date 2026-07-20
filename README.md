# GROC Trophy OTP Portal — Next.js production build

A mobile-first trophy photograph collection platform with:

- one common public link;
- registered mobile lookup before OTP;
- WhatsApp OTP through Twilio Verify, with optional SMS fallback;
- signed HTTP-only participant sessions;
- only the verified number's official results displayed;
- singles = one mandatory photo;
- doubles = two different mandatory photos, one for each named partner;
- server-side exact-hash and perceptual-hash duplicate detection;
- private Supabase database and photo storage;
- admin review and approval dashboard;
- print-shop ZIP containing an Excel workbook with embedded photographs plus full-resolution JPG files.

## Local demonstration

1. Extract this project and the separate PRIVATE starter kit.
2. Copy `.env.local` from the private kit into this project's root.
3. Copy `winner_registry.json` into this project's `private` folder.
4. Double-click `run_local.bat`.
5. Use any active number from the private review workbook. Mock mode displays the OTP on screen and in the terminal.
6. Admin page: `http://localhost:3000/admin`; use the password from `PRIVATE_CREDENTIALS.txt`.

## Production

See `DEPLOYMENT.md`. Never commit `.env.local`, the private registry, phone numbers or photographs to GitHub.

## Current private registry status

The private starter kit contains 94 official result rows: 68 are OTP-active from strong matches, 26 remain deliberately blocked for primary-mobile confirmation, and 17 are doubles requiring two different photographs.

See `TEST_REPORT.md` for the completed end-to-end validation.
