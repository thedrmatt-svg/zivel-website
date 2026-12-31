---
name: Lint gate before pushing
description: Lint errors fail the Vercel production build even when the dev preview and typecheck pass.
---
Run `npm run lint` (errors only matter) or an isolated production build before pushing to main, and confirm the change on the live site before calling it done.

**Why:** A plain anchor to an internal route passed the preview and typecheck but failed the Vercel build, so an approved change silently never went live.

**How to apply:** Any push to main. Use an isolated copy for the build so the dev server's cache is untouched.
