# GitHub → Supabase → Twilio Verify → Render deployment

## 1. Review the primary-mobile registry

Open the private workbook `GROC_Primary_Mobile_Registry_Review.xlsx`.

- Each official result has exactly one primary mobile for OTP.
- For doubles, the first displayed participant is the primary person; the partner does not require a second OTP.
- Doubles still require two different photographs before submission.
- Rows marked `NO` are blocked from OTP until you approve a mobile number.

After corrections, run:

```powershell
py scripts/build-registry-from-review-xlsx.py "PATH\GROC_Primary_Mobile_Registry_Review.xlsx"
npm run validate:registry
```

## 2. Create Supabase

Create a Supabase project, open SQL Editor, paste `supabase/schema.sql`, and run it. Copy the project URL and service-role key. The service-role key belongs only in server environment variables.

Run the private registry seed locally after placing `winner_registry.json` in `private/`:

```powershell
$env:SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="YOUR-SERVICE-ROLE-KEY"
npm run seed:registry
```

## 3. Configure WhatsApp OTP

Create a Twilio Verify Service, enable WhatsApp, and obtain:

- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_VERIFY_SERVICE_SID`

For a branded sender, complete WhatsApp sender/business onboarding. Keep `OTP_CHANNEL=whatsapp`. SMS fallback is optional and disabled by default.

## 4. Put code on GitHub

Create a private GitHub repository. Commit only this project. Confirm that `git status` does not show `.env.local`, `private/winner_registry.json`, phone-number files or uploads.

```powershell
git init
git add .
git commit -m "GROC secure trophy OTP portal"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
git push -u origin main
```

## 5. Deploy on Render

Create a Web Service from the GitHub repository using the included Dockerfile. Add environment variables:

```text
DATA_BACKEND=supabase
OTP_PROVIDER=twilio
OTP_CHANNEL=whatsapp
SHOW_MOCK_OTP=false
SESSION_SECRET=<64 random characters>
ADMIN_PASSWORD=<strong private password>
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
SUPABASE_STORAGE_BUCKET=trophy-photos
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_VERIFY_SERVICE_SID=...
ALLOW_SMS_FALLBACK=false
```

## 6. Launch checklist

- Test one singles result.
- Test one doubles result and confirm one-photo submission is blocked.
- Test uploading the same image twice and confirm rejection.
- Approve the test submission in `/admin`.
- Download the print ZIP and open the embedded images in Excel.
- Delete test records before sharing the common link.
