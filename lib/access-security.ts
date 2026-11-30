// Pure authorization predicates. Never grant roles from client metadata.
export function canBootstrapAdmin(configuredEmail: string | undefined, storedEmail: string | null, identity: { email?: string | null; email_confirmed_at?: string | null }): boolean {
  const expected = configuredEmail?.trim().toLowerCase();
  return Boolean(expected && identity.email_confirmed_at && identity.email?.trim().toLowerCase() === expected && storedEmail?.trim().toLowerCase() === expected);
}

export function canReadProduct(productStatus: string, storeStatus: string, subscriptionOk: boolean, isOwnerOrAdmin: boolean): boolean {
  if (productStatus === "ARCHIVED") return false;
  return isOwnerOrAdmin || (productStatus === "ACTIVE" && storeStatus === "ACTIVE" && subscriptionOk);
}
