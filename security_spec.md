# Security Specification - Neobrutalist Q&A

## Data Invariants
1. A post must have a title and content.
2. A comment must reference a valid post ID.
3. Users are identified by their username (custom logic).
4. `createdAt` must be a server timestamp.
5. `creatorId` and `creatorName` must match the "logged in" user (enforced by application logic as there is no request.auth).

## The Dirty Dozen (Payloads to Reject)

1. **The Ghost Field Attack**: Create a post with an extra `isVerified: true` field.
2. **The ID Poisoning**: Long junk document ID.
3. **The Identity Spoof (Application Level)**: Update a post's `creatorId` to someone else.
4. **The Temporal Fraud**: Providing a fake `createdAt` in the past.
5. **The Empty Post**: Creating a post with empty title or content.
6. **The Giant Content**: Posting a 1MB string in a field (if not caught).
7. **The Recursive Comment**: A comment that references itself or a non-existent post.
8. **The Immutable Break**: Changing the `creatorId` of an existing post.
9. **The Shadow User**: Creating a user with an extra `admin: true` field.
10. **The Password Leak**: Reading another user's password (should be restricted).
11. **The Status Jump**: Changing a post's metadata that should be fixed.
12. **The Orphan Comment**: Creating a comment without a `postId`.

## Hardening Strategy
Since the user requested "Name and Password" without encryption and did not specify Firebase Auth, we are operating in a "Custom Auth" mode. 
**Note**: This is highly insecure as `request.auth` will be null, and security rules cannot verify the caller's identity via token. 
We will focus on **Schema Integrity**, **Type Safety**, and **Locking Immutable Fields**.

## Tests (Draft)
A `firestore.rules.test.ts` will be implemented to verify these constraints.
