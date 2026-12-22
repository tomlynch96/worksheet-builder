# Emails to teachers

HTML for emails sent to teachers who agreed to hear about new features (see the Admin page export).

- `2026-12-new-features.html`: December 2026 "Five new things" email. Paste into Brevo's "Code your own" editor.
  Images live in `public/email/2026-12/` and load from `https://theworksheetproject.com/email/2026-12/`,
  so they must be deployed before the email is sent and must never be removed afterwards (old emails still point at them).
- `{{ unsubscribe }}` and `{{ mirror }}` are Brevo placeholders for the unsubscribe and view-in-browser links.
