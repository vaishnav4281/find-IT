export type ItemType = "lost" | "found";
export type ItemStatus = "pending" | "returned";
export type ItemCategory = "electronics" | "documents" | "accessories" | "clothing" | "keys" | "bags" | "other";

export interface DbItem {
  id: string;
  user_id: string;
  type: ItemType;
  status: ItemStatus;
  name: string;
  category: ItemCategory;
  description: string;
  date_lost_found: string;
  location: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbProfile {
  id: string;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  trust_score: number;
  created_at: string;
  updated_at: string;
}

export interface DbMessage {
  id: string;
  item_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
}

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  electronics: "Electronics",
  documents: "Documents",
  accessories: "Accessories",
  clothing: "Clothing",
  keys: "Keys",
  bags: "Bags & Wallets",
  other: "Other",
};

export const SYSTEM_UUID = "00000000-0000-0000-0000-000000000000";
