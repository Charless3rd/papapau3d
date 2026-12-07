# Firestore Security Specification (Phase 0)

## 1. Data Invariants
- `/users/{userId}` documents contain user PII (`email`) and MUST ONLY be readable (`get`) by the owning verified user (`request.auth.uid == userId`) or an admin (`isAdmin()`). Listing `/users` is restricted strictly to `isAdmin()`.
- On `/users/{userId}` creation, `request.auth != null`, `request.auth.token.email_verified == true`, `request.auth.uid == userId`, `incoming().uid == request.auth.uid`, and `incoming().createdAt == request.time && incoming().updatedAt == request.time`.
- No client may self-assign admin privileges or inject unvalidated/ghost fields (`keys().hasOnly(...)` and `affectedKeys().hasOnly(...)` enforced via `isValidUserAccount`).
- `/admins/{adminId}` cannot be written from client SDKs (`allow write: if false;`).

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/users/user123` -> `PERMISSION_DENIED`
2. Authenticated user reading another user's `/users/otherUid` -> `PERMISSION_DENIED`
3. Authenticated user listing `/users` collection -> `PERMISSION_DENIED`
4. Unverified email user creating `/users/{uid}` (`email_verified == false`) -> `PERMISSION_DENIED`
5. Spoofed `uid` inside payload (`uid: "victimUid"`) -> `PERMISSION_DENIED`
6. Ghost field injection (`isAdmin: true` or `role: "owner"`) on create -> `PERMISSION_DENIED`
7. Oversized nick (`nick.size() == 50`) exceeding `maxLength: 18` -> `PERMISSION_DENIED`
8. Invalid path ID (`userId = "bad/id.."` or > 128 chars) -> `PERMISSION_DENIED`
9. Client-spoofed `createdAt` not matching `request.time` -> `PERMISSION_DENIED`
10. Update attempting to mutate immutable `uid` or `createdAt` -> `PERMISSION_DENIED`
11. Update injecting invalid type (`nick: 12345`) -> `PERMISSION_DENIED`
12. Client attempt to write `/admins/{uid}` -> `PERMISSION_DENIED`
