export type UserRole = "admin" | "member";

export type BillingStatus = "active" | "past_due" | "suspended" | "cancelled";

export interface Company {
  id: string;
  name: string | null;
  slug: string | null;
  phone: string | null;
  terms_accepted: boolean;
  billing_status: BillingStatus;
  has_payment_method?: boolean;
  connectors?: Record<string, ConnectorState>;
}

interface ConnectorState {
  enabled: boolean;
  url?: string;
  write_enabled?: boolean;
  portals?: PortalState[];
}

export interface PortalState {
  portal_id: string;
  login_url: string;
  username: string;
}

interface Membership {
  company_id: string;
  name: string | null;
  slug: string | null;
  role: UserRole;
}

export interface MeResponse {
  id: string;
  email: string;
  name: string | null;
  /** The public name the provider pins to this account; the UI shows it in
   *  place of the e-mail and writes the e-mail nowhere. */
  pinned_name?: string | null;
  /** Banner links the provider shows to this account alone. */
  nav_links?: { label: string; href: string }[];
  role: UserRole;
  company: Company | null;
  memberships?: Membership[];
  is_provider_admin?: boolean;
  avatar_kind?: string;
  avatar_color?: string | null;
  avatar_preset?: string | null;
  /** Whether the active tenant may open the log (the switch's wire name). */
  computer_panel?: boolean;
}

export interface AvatarStyle {
  kind: string;
  color: string | null;
  preset: string | null;
}
