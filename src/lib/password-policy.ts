// Customers need 10 characters, staff 14, and everyone a lowercase letter, an uppercase letter and a number.
// The same rules apply at sign-up, staff invitation and password reset.
export type AccountType = "CUSTOMER" | "STAFF";

export const minimumPasswordLength = (type: AccountType) => (type === "STAFF" ? 14 : 10);

export function passwordProblem(password: string, type: AccountType): string | null {
  const minimum = minimumPasswordLength(type);
  if (password.length < minimum) return `Use at least ${minimum} characters.`;
  if (password.length > 200) return "Use 200 characters or fewer.";
  if (!/[a-z]/.test(password)) return "Include a lowercase letter.";
  if (!/[A-Z]/.test(password)) return "Include an uppercase letter.";
  if (!/\d/.test(password)) return "Include a number.";
  return null;
}

export const passwordHint = (type: AccountType) => `At least ${minimumPasswordLength(type)} characters, with an uppercase letter, a lowercase letter and a number.`;
