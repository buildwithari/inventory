// The single email allowed in. Set ALLOWED_EMAIL in the environment, never in code.
export function isAllowedEmail(email: string | undefined | null): boolean {
  const allowed = process.env.ALLOWED_EMAIL?.trim().toLowerCase();
  return !!allowed && !!email && email.trim().toLowerCase() === allowed;
}
