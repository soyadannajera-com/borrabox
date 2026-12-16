# Borrabox Firestore Security Specification

## 1. Data Invariants

1. **Identity Integrity**: Every story, comment, user profile, bookmark, and applause record MUST carry an `authorId` or `userId` matching `request.auth.uid` on creation, and that ownership field is strictly immutable thereafter.
2. **Format Length Enforcement**: A story's `body` length MUST strictly adhere to its declared `format`: `chispa` (1–280 chars), `microrrelato` (1–1,000 chars), `relato_breve` (1–3,500 chars).
3. **Counter & Relational Atomicity**:
   - Incrementing `stories/{storyId}.applauseCount` by `+1` MUST occur atomically with creating or incrementing `users/{uid}/applauses/{storyId}` (capped at 50 applauses per user per story).
   - Creating a comment in `stories/{storyId}/comments/{commentId}` MUST verify the parent story exists (`visibility == 'public'`) and atomically increment `stories/{storyId}.commentsCount` by `+1`.
   - Bookmarking a story in `users/{uid}/bookmarks/{storyId}` MUST verify the referenced story exists.
4. **PII Isolation & Private Shelves**: `users/{userId}` stores only pen names and bio (zero PII like email/phone) and is strictly readable only by `userId == request.auth.uid`. Bookmarks and applauses under `users/{userId}` enforce `resource.data.userId == request.auth.uid` on `list`.
5. **Temporal Integrity & Anti-Shadow Fields**: All timestamps (`createdAt`, `updatedAt`, `savedAt`, `seededAt`) MUST equal `request.time`. All documents enforce strict `hasAll` + `hasOnly` key allowlists and `affectedKeys().hasOnly(...)` on every update action.
6. **Path Variable Hardening**: Every single-document operation validates document IDs against `^[a-zA-Z0-9_\-]+$` with max length 128.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Identity Spoofing on Story Create**: Creating a story with `authorId: "victim_uid"` while authenticated as `"attacker_uid"`.
2. **Shadow Field Injection (Story)**: Creating a story with an extra ghost field `isFeatured: true` or `role: "admin"`.
3. **Format Boundary Bypass**: Creating a `chispa` story with a 320-character `body`.
4. **Initial Counter Forgery**: Creating a story with `applauseCount: 999` instead of `0`.
5. **Client Timestamp Forgery**: Creating a story with a backdated `createdAt` instead of `serverTimestamp()`.
6. **Unauthorized Story Edit**: Updating another author's story `title` or `body`.
7. **Non-Atomic Applause Inflation**: Updating `stories/{id}.applauseCount` by `+1` without atomically writing `users/{uid}/applauses/{id}`, or incrementing by `+10` in a single write.
8. **Applause Cap Bypass**: Incrementing `users/{uid}/applauses/{id}.count` beyond `50`.
9. **Orphaned Comment Write**: Creating a comment under `/stories/nonexistent_story/comments/c1`.
10. **PII / Profile Cross-User Read**: Reading `/users/other_user_uid` or listing `/users/other_user_uid/bookmarks`.
11. **Path ID Poisoning**: Creating a document with an oversized (>128 char) or special-character document ID.
12. **Seed Overwrite Attack**: Overwriting or re-creating `/meta/seed` after it already exists, or deleting `/meta/seed`.
