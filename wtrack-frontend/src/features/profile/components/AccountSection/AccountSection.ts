export function getAccountDisplayName(name?: string | null, email?: string | null): string {
  return name?.trim() || email?.trim() || '';
}
