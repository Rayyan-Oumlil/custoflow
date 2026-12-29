// The fictional customers created by scripts/seed_demo_data.py
export const DEMO_CUSTOMERS: Record<string, string> = {
  cust_001: "Maya Tremblay",
  cust_002: "Daniel Okafor",
  cust_003: "Sofia Marchetti",
  cust_004: "Liam Gagnon",
  cust_005: "Priya Raman",
  cust_006: "Thomas Bergeron",
  cust_007: "Amira Haddad",
  cust_008: "Noah Fischer",
  cust_009: "Chloé Lavoie",
  cust_010: "Marcus Bell",
  cust_011: "Yuki Tanaka",
  cust_012: "Isabelle Roy",
}

export const customerName = (id: string | null | undefined, guest: string): string => DEMO_CUSTOMERS[id ?? ""] ?? guest
