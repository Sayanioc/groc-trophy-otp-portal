# Validation report

Validated locally on 13 July 2026 with Node.js 22 and Next.js 16.2.10.

- TypeScript strict type-check: passed.
- Production Next.js webpack build: passed.
- Registered-number lookup: passed; one primary number returned only its mapped results.
- Mock OTP request and verification: passed.
- Doubles with only one photo: blocked.
- Doubles using the same photo twice: blocked by exact/perceptual duplicate check.
- Doubles using two different photos: submitted successfully.
- Admin login and status approval: passed.
- Print-shop export: passed.
- Export ZIP contained the Excel workbook and two separate full-resolution doubles photographs.
- Excel workbook contained four sheets and two embedded images in the tested doubles row.

The local test submission was removed before packaging.
