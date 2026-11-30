// Private receipt access: account identity, not buyer/seller mode, determines ownership.
export const ORDER_PROOF_BUCKET = "bastah-order-proofs";
export function registeredProofUrl(orderId: string, key: string) {
  return "/api/orders/" + orderId + "/bank-transfer-proof?key=" + key;
}
export function canReadRegisteredProof(
  user: { id: string; role: string },
  order: { id: string; buyerId: string; store: { userId: string }; bankTransferProofUrl: string | null },
  key: string,
): boolean {
  return !order.id.startsWith("guest_") &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key) &&
    order.bankTransferProofUrl === registeredProofUrl(order.id, key) &&
    (user.id === order.buyerId || user.id === order.store.userId || user.role === "ADMIN" || user.role === "SUPER_ADMIN");
}
