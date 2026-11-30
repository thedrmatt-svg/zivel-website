---
name: Preview security boundary
description: Replit iframe and Next.js development-origin behavior must stay separate from production protections.
---

Preserve the production anti-framing policy when making the Replit embedded
preview work. Preview framing allowances belong only to development.

**Why:** Replit embeds the application under a different origin. Applying
production `SAMEORIGIN` and self-only `frame-ancestors` there prevents the
workspace from displaying an otherwise healthy server.

**How to apply:** Verify both development and production response policies
after configuration changes. Next.js development-origin wildcards match one
hostname segment: `*.replit.dev` does not cover a host under
`kirk.replit.dev`. Check the actual preview origin rather than assuming a
parent-domain wildcard covers every cluster.
