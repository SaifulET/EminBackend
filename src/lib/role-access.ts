import type { UserRole } from "@/store/auth-store";

/** Default landing after login — customer profile is the home for multi-role accounts. */
export const roleHome: Record<UserRole, string> = {
  customer: "/myprofile_customer",
  seller: "/myprofile_customer",
  provider: "/myprofile_customer",
};

/**
 * One Odaboo account can use customer, provider, and seller surfaces.
 * Route locks by signup role are disabled; verification still gates sell/publish actions.
 */
export const canAccessRoleRoute = (_role: UserRole, _pathname: string) => true;
