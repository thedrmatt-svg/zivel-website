---
name: Indexing release boundary
description: Deployment coordination needed when releasing host-scoped indexing safeguards.
---

Release indexing-policy changes through a fresh Production build after setting
the production-only opt-in; do not promote an existing Preview artifact or
assume a runtime variable change repairs its compiled indexing headers.

**Why:** Next.js builds response-header rules into the artifact. A preview
artifact can retain blanket noindex even after its environment is relabeled.

**How to apply:** Follow the Vercel prerequisites and live-host verification in
`docs/final-indexing-safeguards.md`. Host-based exceptions rely on Vercel's
verified-domain ingress, not authentication by a request header. Review this
trust boundary separately before moving the public deployment to another host.
