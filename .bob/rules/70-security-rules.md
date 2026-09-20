# Security Rules

## Secrets

Never commit:

- API keys
- passwords
- tokens
- private credentials
- production secrets

Use environment variables or appropriate secret management.

---

## Authentication

Authentication must be handled through secure mechanisms.

Never implement authentication purely on the frontend.

---

## Authorization

Every protected backend operation must verify authorization.

Never trust:

- user IDs
- role values
- ownership claims
- product IDs
- pricing values

provided by the client.

---

## File Uploads

Validate:

- MIME type
- extension
- file size
- dimensions
- content where appropriate

Do not trust filenames.

---

## AI Inputs

Treat user prompts and uploaded images as untrusted input.

Implement appropriate moderation and abuse controls.

---

## API

Protect against:

- unauthorized access
- injection
- excessive requests
- malicious payloads
- insecure direct object references

---

## Frontend

Never expose server-side secrets in frontend environment variables.

Only expose variables intentionally designed to be public.

---

## Logging

Never log:

- passwords
- authentication tokens
- secrets
- sensitive personal information

unless explicitly required and safely redacted.