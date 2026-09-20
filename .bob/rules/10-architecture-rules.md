# Architecture Rules

1. Preserve the documented architecture unless a change is explicitly approved.

2. Inspect existing implementation before creating new architecture.

3. Prefer modular monolith architecture during early development.

4. Avoid unnecessary microservices.

5. Keep frontend, backend, AI, storage and production responsibilities separated.

6. Do not put business logic inside UI components.

7. Do not couple domain models directly to third-party UI libraries.

8. The canonical design model belongs to the application.

9. AI providers must be abstracted.

10. Expensive operations should be asynchronous.

11. PostgreSQL is the authoritative relational datastore.

12. Redis is used for caching/queues/state where appropriate.

13. Object storage is used for large binary assets.

14. Backend APIs are authoritative for business-critical decisions.

15. Architectural changes must be documented in DECISIONS.md.

16. Do not introduce infrastructure merely because it is technologically interesting.

17. Optimize for maintainability before premature scalability.

18. New modules should have clear ownership and responsibilities.

19. Avoid circular dependencies.

20. Prefer explicit interfaces between major subsystems.