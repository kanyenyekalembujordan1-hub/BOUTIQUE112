# Security Specification for Maison La Grâce

## Data Invariants
1. **Product Integrity**: Products can only be created, updated, or deleted by authorized administrators (`kanyenyekalembujordan1@gmail.com`). Normal users have read-only access.
2. **Order Integrity**: Clients can create orders. Clients can read their own orders if they are authenticated and have a matching `userId`. Any user can search for a single order by its ID to track it in real-time. Only administrators can update order status and clear orders.
3. **Immutability**: Once created, an order's `createdAt`, `id`, and `userId` fields cannot be changed.
4. **Id Safety**: All product and order document IDs must be alphanumeric strings bounded to prevent resource exhaustion attacks.

## The "Dirty Dozen" Malicious Payloads
Here are the 12 malicious payloads designed to test and breach our security rules, which our rules must block:
1. **Malicious Admin Promotion**: A user tries to create an admin entry or set a role.
2. **Unauthorized Product Insertion**: An unauthenticated user tries to add a product.
3. **Unauthorized Product Price Modification**: A non-admin user tries to edit a product's price.
4. **Unauthorized Product Deletion**: A non-admin user tries to delete a product.
5. **PII Data Leak**: An unauthenticated user tries to query all customer orders to scrap client phone numbers and names.
6. **Order Identity Spoofing**: A logged-in user tries to create an order with another user's `userId`.
7. **Order Status Skip (Terminal Lockout bypass)**: A customer tries to mark their pending order as `recupere` without paying.
8. **Malicious ID injection**: A user tries to write a product with a 2MB ID string.
9. **Timestamp Spoofing**: A user submits an order with a hardcoded future `createdAt` timestamp.
10. **Order Field Modification (Price hacking)**: A user tries to update the `total` or `discount` of an already submitted order.
11. **Shadow Field Injection**: A user tries to save an order with a ghost property `isVipCustomer: true`.
12. **Denial of Wallet Query**: A user tries to run list queries without query filters matching their user identity.

## Testing Verification
We will enforce verification using a robust and secure `firestore.rules` configuration that is automatically checked by ESLint security rules, preventing any unauthorized reading or writing of sensitive collections.
