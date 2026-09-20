# Database Rules

1. PostgreSQL is the primary relational database.

2. Use normalized relational structures for core entities.

3. Use JSONB for genuinely flexible structures.

4. Do not store everything as JSONB.

5. Foreign keys should represent important relationships.

6. Use appropriate constraints.

7. Add indexes based on actual query patterns.

8. Database migrations are required for schema changes.

9. Never destroy historical order information.

10. Order items must preserve immutable design snapshots.

11. Prices stored on historical orders must remain historically accurate.

12. Avoid duplicated sources of truth.

13. Design JSON may represent current editable state.

14. Order snapshots represent historical purchased state.

15. Database schema changes should be backward-conscious.

16. Never expose database credentials in source code.

17. Sensitive data should be handled according to security requirements.