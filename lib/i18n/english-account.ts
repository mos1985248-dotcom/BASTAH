export const englishAccountPath = "/en/account";

export function englishSignInHref(returnTo = englishAccountPath) {
  return "/en/login?redirect=" + encodeURIComponent(returnTo);
}

export function englishAccountHref({ user, loading, error }: {
  user: unknown;
  loading: boolean;
  error: string | null;
}) {
  // Let the account page finish checking the session if it isn't settled yet.
  return user || loading || error ? englishAccountPath : englishSignInHref();
}
