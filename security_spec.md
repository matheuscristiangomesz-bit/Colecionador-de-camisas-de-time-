# Security Specification — Camisa Collection

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every document under `/users/{userId}/profile/{profileId}`, `/users/{userId}/camisas/{camisaId}`, and `/users/{userId}/fotos/{fotoId}` belongs exclusively to `userId` (`request.auth.uid == userId` and `data.ownerId == request.auth.uid`).
2. **No PII Stored in Firestore**: Collector profiles contain only display alias (`nome`) and collection description (`bio`). Email, phone, and address are never persisted.
3. **Verified Identity Required for Writes**: All create/update/delete operations mandate `request.auth.token.email_verified == true`.
4. **Immutable Ownership & Creation Timestamps**: `ownerId`, `criado`, and `createdAt` cannot be modified after creation. Server time (`request.time`) is strictly enforced on `createdAt` and `updatedAt`.
5. **Bounded Payload & Media Sizes**:
   - Every string field enforces strict `.size()` caps matching `firebase-blueprint.json`.
   - `fotoIds` is capped at 12 valid IDs; `hist` is capped at 50 `{ d, v }` entries.
   - `thumb` is capped at 60,000 bytes and must be a base64 image data URL (`jpeg`/`jpg`/`png`/`webp`).
   - Full photo documents (`CamisaFoto.d`) are capped at 220,000 bytes and stored separately in `/fotos`.
   - Photos are immutable (`allow update: if false`).
6. **Strict Key Allowlists**: Every `create` checks `hasAll` + `hasOnly`; every `update` uses action-based `affectedKeys().hasOnly(...)` combined with `isValid[Entity](incoming(), userId)`.
7. **ID Poisoning Guard**: Every single-document operation (`get`, `create`, `update`, `delete`) enforces `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
8. **Secure List Queries**: `allow list` on `camisas` and `fotos` explicitly verifies `isOwner(userId) && resource.data.ownerId == request.auth.uid`. `allow list` on `profile` is denied.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read**: User B attempts `get /users/userA/camisas/c1`. -> `PERMISSION_DENIED`
2. **Identity Spoofing on Create**: User A creates `/users/userA/camisas/c1` with `ownerId: "userB"`. -> `PERMISSION_DENIED`
3. **Shadow Field Injection**: User A creates a camisa with extra field `isAdmin: true`. -> `PERMISSION_DENIED`
4. **Unverified Email Write**: User A with `email_verified: false` creates or updates a camisa. -> `PERMISSION_DENIED`
5. **Immutable Field Tampering**: User A updates `ownerId`, `criado`, or `createdAt` on an existing camisa. -> `PERMISSION_DENIED`
6. **Forged Timestamp**: User A creates a camisa with client-provided `createdAt` not equal to `request.time`. -> `PERMISSION_DENIED`
7. **Value Poisoning on Update**: User A updates `valor` to `-500` or string `"1000"`. -> `PERMISSION_DENIED`
8. **ID Poisoning**: User A writes to `/users/userA/camisas/` + `'a'.repeat(200)` or ID with `$` / spaces. -> `PERMISSION_DENIED`
9. **Oversized Thumbnail / XSS URI**: User A sets `thumb: "javascript:alert(1)"` or > 60,000 byte string. -> `PERMISSION_DENIED`
10. **Unbounded Array Attack**: User A passes 13 items in `fotoIds` or 51 items in `hist`. -> `PERMISSION_DENIED`
11. **Profile Key Injection**: User A creates `/users/userA/profile/wrongId` or adds `email: "a@b.com"` to `info`. -> `PERMISSION_DENIED`
12. **Blanket List Query**: User B executes `list /users/userA/camisas` without matching `ownerId`. -> `PERMISSION_DENIED`

## 3. Red Team Audit Summary
- **Identity Spoofing**: Blocked by `isOwner(userId)` + `data.ownerId == userId && data.ownerId == request.auth.uid` + immutability check on update.
- **Email Spoofing**: No email-string admin checks exist; all writes enforce `request.auth.token.email_verified == true`.
- **PII Blanket Access**: Zero PII fields exist in schema; all reads restricted to `isOwner(userId)`.
- **Shadow Update / Value Poisoning**: Blocked by `isValidCamisa` / `isValidCollectorProfile` wrapping every `update` alongside explicit `affectedKeys().hasOnly(...)`.
- **Query Trust**: All `allow list` rules evaluate `isOwner(userId) && resource.data.ownerId == request.auth.uid`.
- **Resource Poisoning**: Every string, number, array, and ID enforces strict length/value bounds.
