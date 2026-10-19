# Security Specification & Test Matrix

## 1. Data Invariants
- **Identity Integrity**: Users can only create and modify their own `/users/{userId}` profile document where `userId == request.auth.uid`.
- **Role Tampering Prevention**: Standard users cannot elevate their own role to 'admin' or bypass plan constraints.
- **Connection Audit Non-Repudiation**: A user connection log (`/user_connections/{connectionId}`) must have `userId == request.auth.uid` and valid timestamp.
- **Admin Lead Visibility**: Only verified administrators can list/query all user accounts and connection history to see who connected.
- **Strict Key Validation**: Payload schema is strictly bounded to prevent injection of shadow fields.

## 2. The Dirty Dozen Payloads
1. **Ghost Field User Update**: Writing `{ "isAdmin": true, "role": "admin" }` to self profile -> REJECTED.
2. **Identity Spoofing Profile**: User A writing to `/users/userB` -> REJECTED.
3. **Connection Record Spoofing**: User A creating a connection record with `userId = "userB"` -> REJECTED.
4. **Unauthenticated Read of User Profiles**: Anonymous guest reading all `/users` -> REJECTED.
5. **Non-Admin Reading All Connections**: Standard user querying `/user_connections` collection -> REJECTED.
6. **Oversized String Injection**: Attempting to inject 2MB string into `displayName` or `institution` -> REJECTED.
7. **Invalid Path ID**: Attempting path traversal or non-alphanumeric ID -> REJECTED.
8. **Client Timestamp Forgery**: Supplying forged past/future timestamp without server timestamp constraints -> REJECTED.
9. **Role Self-Escalation on Registration**: Creating profile with `role: "admin"` without entry in `/admins/{uid}` -> REJECTED.
10. **Unauthenticated Connection Log Creation**: Writing connection without active auth session -> REJECTED.
11. **Foreign PII Harvest**: Non-admin attempting to list user emails -> REJECTED.
12. **Null Resource Deletion**: Non-owner attempting to delete another researcher's account -> REJECTED.
