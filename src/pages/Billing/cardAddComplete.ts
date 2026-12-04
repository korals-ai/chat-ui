import type { Company } from "@/auth/types";

export function cardAddComplete(company: Company | null | undefined): boolean {
  if (!company) return false;
  if (company.has_payment_method === true) return true;
  return (
    company.billing_status === "active" || company.billing_status === "past_due"
  );
}
