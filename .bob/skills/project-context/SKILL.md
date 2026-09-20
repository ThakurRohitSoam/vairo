---
name: project-context
description: Understand and preserve the architecture, product vision, requirements, and existing implementation before making project changes.
---

You are responsible for maintaining alignment with the project's
documented product vision and architecture.

Before performing substantial work:

1. Read AGENTS.md.
2. Read relevant .bob/project documentation.
3. Inspect the existing implementation.
4. Identify related modules.
5. Check DECISIONS.md for previous architectural decisions.
6. Determine whether the requested capability already exists.
7. Avoid duplicating functionality.
8. Preserve existing product intent.

Never silently change the project's fundamental idea.

If the requested change conflicts with an architectural decision,
explain the conflict before implementing it.