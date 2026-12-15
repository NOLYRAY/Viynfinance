# Security Specification — Wiyn Finance

## 1. Data Invariants
- A `UserProfile` at `/users/{userId}` can only be read, created, or updated by the authenticated user whose `request.auth.uid == userId`, with `email_verified == true`.
- Every `Transaction`, `SavingsGoal`, `MonthlyPayment`, and `SavingsContribution` belongs strictly to a single `userId` matching `request.auth.uid`.
- No user can query (`list`) or read (`get`) another user's records; `allow list` explicitly requires `resource.data.userId == request.auth.uid`.
- Every `SavingsContribution` under `/savingsGoals/{goalId}/contributions/{contribId}` enforces the Master Gate against `/savingsGoals/{goalId}` to verify parent ownership and `goalId` consistency.
- Document IDs must match `^[a-zA-Z0-9_-]+$` and stay within 128 characters.
- `createdAt` is immutable and must equal `request.time` on creation; `updatedAt` must equal `request.time` on writes.
- No shadow/unexpected fields are permitted (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update).

## 2. Adversarial Payload Scenarios ("Dirty Dozen")
1. **Unauthenticated read on `/transactions/tx1`** -> `PERMISSION_DENIED`
2. **Unverified email write on `/transactions/tx1`** (`email_verified: false`) -> `PERMISSION_DENIED`
3. **Cross-user `get` on `/users/otherUid`** -> `PERMISSION_DENIED`
4. **Blanket `list` on `/transactions` without `where('userId', '==', uid)`** -> `PERMISSION_DENIED`
5. **Identity spoofing on create** (`userId: 'victim_uid'`) -> `PERMISSION_DENIED`
6. **Shadow field injection on create** (`isAdmin: true`) -> `PERMISSION_DENIED`
7. **Shadow field injection on update** (`userId: 'other'` or `extraField: 1`) -> `PERMISSION_DENIED`
8. **Invalid ID poisoning** (`txId: '../../etc/passwd'` or > 128 chars) -> `PERMISSION_DENIED`
9. **Client-spoofed timestamp on create** (`createdAt` != `request.time`) -> `PERMISSION_DENIED`
10. **Mutation of immutable `createdAt` on update** -> `PERMISSION_DENIED`
11. **Negative or zero transaction amount** (`amount: -50`) -> `PERMISSION_DENIED`
12. **Orphaned savings contribution pointing to non-existent or foreign `goalId`** -> `PERMISSION_DENIED`
