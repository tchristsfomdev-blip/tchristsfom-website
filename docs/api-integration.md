# APIs required to integrate

This site talks to one backend. Locally the browser admin client uses `NEXT_PUBLIC_API_BASE_URL` (`http://localhost:4000`). The public verification proxy uses `VERIFICATION_API_URL` and `VERIFICATION_API_KEY`. See `.env.example`.

Production website host (Vercel):

| Variable                   | Value                                          |
| -------------------------- | ---------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`     | `https://www.tchrists.com`                     |
| `NEXT_PUBLIC_API_BASE_URL` | `https://api.tchristsfom.com`                  |
| `API_BASE_URL`             | `https://api.tchristsfom.com`                  |
| `VERIFICATION_API_URL`     | `https://api.tchristsfom.com/v1/verifications` |

`https://api.tchristsfom.com` is the API. `https://www.tchrists.com` is the site. The API host is not a CORS origin. Render `CORS_ORIGINS` is `https://www.tchrists.com,https://tchrists.com`. Production returns 403 for plain HTTP, so the API base must be `https://`. `GET https://api.tchristsfom.com/health` should return `{ "ok": true }`.

Admin requests send `Authorization: Bearer <accessToken>` and `Accept: application/json`. JSON bodies use `Content-Type: application/json`. A `401` retries once after `POST /v1/auth/refresh`. Errors are `{ error: string, details?: unknown }`.

The contact form emails enquiries over SMTP (see Email below). Marketing pages (courses, campus, blog) are static content.

## Auth

| Method | Path                       | Body                               | Response                              |
| ------ | -------------------------- | ---------------------------------- | ------------------------------------- |
| POST   | `/v1/auth/login`           | `{ email, password }`              | `{ accessToken, refreshToken, user }` |
| POST   | `/v1/auth/refresh`         | `{ refreshToken }`                 | Same shape as login                   |
| POST   | `/v1/auth/logout`          | `{ refreshToken? }`                | `{ ok: true }`                        |
| POST   | `/v1/auth/change-password` | `{ currentPassword, newPassword }` | `{ ok: true }`                        |
| POST   | `/v1/auth/accept-invite`   | `{ token, password }`              | Same shape as login                   |
| POST   | `/v1/auth/forgot-password` | `{ email }`                        | `{ ok: true }` (always)               |
| POST   | `/v1/auth/reset-password`  | `{ token, password }`              | `{ ok: true }`                        |

`user` is `{ id, name, email, role }` where `role` is `admin` or `staff`. Login and accept-invite do not send a bearer token.

## Admin — dashboard

| Method | Path                  | Response                                     |
| ------ | --------------------- | -------------------------------------------- |
| GET    | `/v1/admin/dashboard` | Totals plus recent students and certificates |

```json
{
  "totals": {
    "students": 0,
    "certificatesIssued": 0,
    "pendingDraft": 0,
    "issuedThisMonth": 0
  },
  "recentStudents": [],
  "recentCertificates": []
}
```

## Admin — students

| Method | Path                                           | Notes                                                                                                            |
| ------ | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| GET    | `/v1/admin/students`                           | Query: `page`, `pageSize`, `sort`, `dir`. Paginated. Each row includes the student and a `certifications` array. |
| GET    | `/v1/admin/students/:id`                       | Student object plus `certifications`.                                                                            |
| POST   | `/v1/admin/students`                           | Creates the student and the first certification record.                                                          |
| PATCH  | `/v1/admin/students/:id`                       | Partial student update.                                                                                          |
| DELETE | `/v1/admin/students/:id`                       | Deletes the student.                                                                                             |
| POST   | `/v1/admin/students/bulk-delete`               | `{ ids: string[] }`                                                                                              |
| POST   | `/v1/admin/students/import`                    | Excel `multipart/form-data` (`file`, `importValidOnly`) or JSON `{ rows, importValidOnly }`.                     |
| GET    | `/v1/admin/students/:studentId/certifications` | `{ data: StudentCertification[] }`                                                                               |
| POST   | `/v1/admin/students/:studentId/certifications` | Adds a certification record.                                                                                     |
| GET    | `/v1/admin/students/:studentId/activity`       | `{ data: ActivityEvent[] }`                                                                                      |

Create student body:

```json
{
  "name": "string",
  "email": "string",
  "phone": "string",
  "studentId": "string",
  "dateOfBirth": "YYYY-MM-DD",
  "certificationId": "string",
  "duration": "string",
  "startDate": "YYYY-MM-DD",
  "completionDate": "YYYY-MM-DD",
  "rNr": "R",
  "remarks": "string",
  "cpdRef": "string"
}
```

`rNr` is `R` or `NR`. Import returns `{ imported, failed, errors: [{ row, messages }] }`. Create returns `{ student, certification | record | studentCertification }`.

Student fields: `id`, `name`, `email`, `phone`, `studentId`, `dateOfBirth`, `status` (`active` | `inactive`), `createdAt`.

Certification record fields: `id`, `studentId`, `certificationId`, `cpdRef`, `rNr`, `srNo`, `duration`, `startDate`, `completionDate`, `certificateNo`, `remarks`, `status`. Record status is `pending`, `draft`, `issued`, `revoked`, or upstream `active` (mapped to issued).

Activity fields: `id`, `studentId`, `at` (or `createdAt`), `label`, `detail`.

## Admin — student certifications

| Method | Path                                          | Notes                                      |
| ------ | --------------------------------------------- | ------------------------------------------ |
| PATCH  | `/v1/admin/student-certifications/:id`        | Partial record update. `srNo` is not sent. |
| POST   | `/v1/admin/student-certifications/:id/issue`  | Issues the record.                         |
| POST   | `/v1/admin/student-certifications/:id/revoke` | Revokes the record.                        |

Add-certification body: `certificationId`, `duration`, `startDate`, `completionDate`, `rNr`, optional `remarks`, `cpdRef`, `certificateNo`, and `status` (`pending` or `draft`).

## Admin — certification programmes

| Method | Path                           | Body                                         |
| ------ | ------------------------------ | -------------------------------------------- |
| GET    | `/v1/admin/certifications`     | — `{ data }`                                 |
| POST   | `/v1/admin/certifications`     | `{ title, defaultDuration, active }`         |
| PATCH  | `/v1/admin/certifications/:id` | Partial `{ title, defaultDuration, active }` |

Programme fields: `id`, `title`, `defaultDuration`, `active`.

## Admin — CPD register and certificates

| Method | Path                                   | Notes                                                                            |
| ------ | -------------------------------------- | -------------------------------------------------------------------------------- |
| GET    | `/v1/admin/register`                   | Paginated register rows.                                                         |
| GET    | `/v1/admin/register/export.xlsx`       | Excel file download.                                                             |
| GET    | `/v1/admin/certificates/preview-data`  | Query: `studentId`, `recordId`.                                                  |
| GET    | `/v1/admin/certificates/:recordId/pdf` | Official certificate PDF (server-rendered; DRAFT/REVOKED stamp when not issued). |
| POST   | `/v1/admin/certificates/issue`         | `{ recordId }`                                                                   |
| POST   | `/v1/admin/certificates/bulk-issue`    | `{ recordIds }` → `{ issued, failed: [{ recordId, error }] }`                    |

Register row fields: `cpdRef`, `rNr`, `srNo`, `certification`, `name`, `duration`, `startDate`, `completionDate`, `certificateNo`, `remarks`, `status`. Optional `id`, `studentId`, `certificationId`.

Preview data: `studentName`, `certification`, `duration`, `completionDate`, `certificateNo`, `cpdRef`, `signatories` (`authorised`, `academic`, `accreditation`).

Paginated lists use `{ data, page, pageSize, total }`.

## Admin — terms

| Method | Path                          | Notes                                                  |
| ------ | ----------------------------- | ------------------------------------------------------ |
| GET    | `/v1/admin/terms`             | `{ data }`                                             |
| POST   | `/v1/admin/terms/draft`       | `{ content, showOnCertificate?, showOnVerification? }` |
| PATCH  | `/v1/admin/terms/:id`         | Same fields, all optional.                             |
| POST   | `/v1/admin/terms/:id/publish` | Publishes that draft.                                  |

Terms fields: `id`, `version`, `content`, `status` (`draft` | `published`), `editor` (string or `{ name }`), `updatedAt`, `publishedAt`, `showOnCertificate`, `showOnVerification`. Admin role only.

## Admin — settings

| Method | Path                 | Notes                  |
| ------ | -------------------- | ---------------------- |
| GET    | `/v1/admin/settings` | Organisation settings. |
| PATCH  | `/v1/admin/settings` | Partial update.        |

PATCH fields: `name`, `logoUrl`, `defaultCpdRef`, `certificateNumberHint`, `signatoryAuthorised`, `signatoryAcademic`, `signatoryAccreditation`.

GET may return those signatory fields flat, or nested as `signatories.authorised`, `signatories.academic`, `signatories.accreditation`.

## Admin — users

| Method | Path                     | Notes                                             |
| ------ | ------------------------ | ------------------------------------------------- |
| GET    | `/v1/admin/users`        | `{ data }`. Admin role only.                      |
| POST   | `/v1/admin/users/invite` | `{ name, email, role }` → `{ user, inviteToken }` |
| PATCH  | `/v1/admin/users/:id`    | `{ name?, role?, status? }`                       |

User fields: `id`, `name`, `email`, `role` (`admin` | `staff`), `status` (`active` | `invited` | `deactivated`).

## Public verification

The browser calls `POST /api/verify` on this Next.js app. The server forwards the body to `VERIFICATION_API_URL` (default `http://localhost:4000/v1/verifications`) with `Authorization: Bearer <VERIFICATION_API_KEY>`.

Request:

```json
{
  "requester": {
    "name": "string",
    "organisation": "string",
    "email": "string",
    "purpose": "employment"
  },
  "student": {
    "fullName": "string",
    "studentId": "string",
    "dateOfBirth": "YYYY-MM-DD"
  },
  "consent": true
}
```

`purpose` is `employment`, `admission`, or `other`.

Success:

```json
{
  "reference": "string",
  "status": "verified",
  "checkedAt": "ISO-8601"
}
```

`status` is `verified`, `not_verified`, or `unable_to_process`.

## Email

Server-only variables on the website host: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `ADMIN_NOTIFY_EMAIL`. Without `SMTP_HOST`, development logs emails to the console; production fails the contact form with a message pointing to the contact email.

| Surface             | Behaviour                                                                                                                                                                                                                                                                                 |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/contact` | Emails the enquiry to `info@` (cc `johnsond@`), Reply-To the sender. Honeypot field and 5 enquiries / 10 min per IP.                                                                                                                                                                      |
| `POST /api/verify`  | If the verification API cannot be reached (network error, 5xx, bad response, missing config), emails `ADMIN_NOTIFY_EMAIL` (default johnsond@ and info@tchrists.com) with the requester and student details. `not_verified` / `unable_to_process` results are escalated by the API itself. |

## Not integrated

| Surface                      | Current behaviour                        |
| ---------------------------- | ---------------------------------------- |
| Courses, campus, blog, about | Static content in `src/content`. No API. |
