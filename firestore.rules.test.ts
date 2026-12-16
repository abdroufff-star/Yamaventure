/**
 * Dirty Dozen Security Specification Verification Matrix for Yamaventure Outdoor.
 * Each payload verifies that firestore.rules rejects unauthorized, malformed,
 * spoofed, or shadow-field writes with PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Order Create',
    collectionPath: 'orders/ord-spoof-1',
    operation: 'create',
    auth: { uid: 'user-A', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-B', bookingCode: 'YMV-1001', status: 'Aktif' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Order Create',
    collectionPath: 'orders/ord-shadow-2',
    operation: 'create',
    auth: { uid: 'user-A', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-A', bookingCode: 'YMV-1002', isPaid: true, role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Email Spoofing Attack (unverified admin email)',
    collectionPath: 'customers/cust-1',
    operation: 'get',
    auth: { uid: 'attacker', email: 'Abdroufff@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'PII Blanket Read on Orders by Non-Owner',
    collectionPath: 'orders/ord-user-A',
    operation: 'get',
    auth: { uid: 'user-B', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'PII Leak on Customer Book by Non-Admin',
    collectionPath: 'customers',
    operation: 'list',
    auth: { uid: 'user-A', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Orphaned Collateral Photo Write',
    collectionPath: 'orders/nonexistent-order/collateral/photo',
    operation: 'create',
    auth: { uid: 'user-A', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-A', photoData: 'data:image/jpeg;base64,abc' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Price Tampering on Equipment by Regular User',
    collectionPath: 'equipment/tenda-6',
    operation: 'update',
    auth: { uid: 'user-A', email: 'a@example.com', email_verified: true },
    payload: { price: 1000, stock: 4 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Stock Inflation on Equipment by Regular User',
    collectionPath: 'equipment/tenda-6',
    operation: 'update',
    auth: { uid: 'user-A', email: 'a@example.com', email_verified: true },
    payload: { stock: 999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'State Shortcutting on Order Create (status Selesai)',
    collectionPath: 'orders/ord-shortcut-9',
    operation: 'create',
    auth: { uid: 'user-A', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-A', bookingCode: 'YMV-1009', status: 'Selesai' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Self-Assigned Admin Escalation',
    collectionPath: 'admins/user-A',
    operation: 'create',
    auth: { uid: 'user-A', email: 'a@example.com', email_verified: true },
    payload: { email: 'a@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Resource Poisoning / Invalid ID Injection',
    collectionPath: 'orders/bad$id..with..invalid..chars',
    operation: 'create',
    auth: { uid: 'user-A', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-A', bookingCode: 'YMV-1011' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client Timestamp Forgery on Order Create',
    collectionPath: 'orders/ord-time-12',
    operation: 'create',
    auth: { uid: 'user-A', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-A', bookingCode: 'YMV-1012', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
];
