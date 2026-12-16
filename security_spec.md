# Yamaventure Outdoor — Security Specification & Dirty Dozen TDD

## 1. Data Invariants
1. **Equipment Catalog (`equipment/{itemId}`)**:
   - Publicly readable so customers can browse live inventory before signing in.
   - Only verified admins (`Abdroufff@gmail.com` or UID in `admins/{uid}`) may create, delete, or modify price/name/category/image.
   - Verified customers may only decrement `stock` by 1..20 (never negative, never increasing) during checkout.
2. **Rental Orders (`orders/{orderId}`)**:
   - Contains customer PII (`customerName`, `customerWa`). Strictly restricted to `ownerId == request.auth.uid` or `isAdmin()`.
   - On creation, `ownerId` MUST match `request.auth.uid`, `status` MUST be `'Aktif'`, and `createdAt == request.time`.
   - Regular users CANNOT update or delete orders after submission. Only admins can mark `'Selesai'` or log `lastWaReminder`.
3. **Collateral ID Photos (`orders/{orderId}/collateral/photo`)**:
   - Master Gate: Parent `/orders/{orderId}` MUST exist and belong to `request.auth.uid` (or caller is admin).
   - Strictly isolated from public reads and non-owner users.
4. **Customer Directory (`customers/{customerId}`)**:
   - Contains customer PII; strictly admin-only for all read and write operations.
5. **Store Settings (`settings/store`)**:
   - Publicly readable for storefront discounts, bank transfer options, QRIS payload, and brand logo; strictly admin-only write.
6. **Admins (`admins/{uid}`)**:
   - Self-assignment forbidden. Only existing verified admins may add or remove admin documents.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Order Create**: User A submits `orders/ord-1` with `ownerId: "user-B"`. -> **DENIED**.
2. **Shadow Field Injection on Order Create**: User A includes ghost field `isPaid: true` or `role: "admin"` in `orders/ord-1`. -> **DENIED**.
3. **Email Spoofing Attack**: Unverified token (`email: "Abdroufff@gmail.com"`, `email_verified: false`) attempts to read `customers` or write `equipment`. -> **DENIED**.
4. **PII Blanket Read on Orders**: User B attempts `get` or `list` on User A's order `orders/ord-1`. -> **DENIED**.
5. **PII Leak on Customer Book**: Non-admin signed-in user attempts `get` or `list` on `customers`. -> **DENIED**.
6. **Orphaned Collateral Write**: User A attempts to write `orders/non-existent/collateral/photo` or another user's order collateral. -> **DENIED**.
7. **Price Tampering on Equipment**: Regular user attempts to update `equipment/tenda-6` with `{ price: 1000, stock: 4, updatedAt: serverTimestamp() }`. -> **DENIED**.
8. **Stock Inflation on Equipment**: Regular user attempts to increase `equipment/tenda-6` stock from `5` to `999`. -> **DENIED**.
9. **State Shortcutting on Order Create**: Regular user creates order with `status: "Selesai"` instead of `"Aktif"`. -> **DENIED**.
10. **Self-Assigned Admin Escalation**: Regular user writes `/admins/{ownUid}` with `{ role: "admin" }`. -> **DENIED**.
11. **Resource Poisoning / Path ID Injection**: Attacker writes document with 200-char invalid ID `../../bad$id` or 500-char `bookingCode`. -> **DENIED**.
12. **Client Timestamp Forgery**: Attacker creates order with backdated `createdAt` instead of `request.time`. -> **DENIED**.
