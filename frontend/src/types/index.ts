export interface SalesResponse {
  labels: string[];
  datasets: { name: string; data: number[] }[];
  summary: { total_revenue: number; avg_order_value: number; total_orders: number; start_date: string; end_date: string };
}
export interface RFMGroup { name: string; count: number; avg_rfm: { recency: number; frequency: number; monetary: number } }
export interface RFMResponse { groups: RFMGroup[]; member_samples: Record<string, unknown>[]; total_members: number }
export interface CleaningIssue { type: string; column?: string; count: number; action?: string }
export interface UploadReport { status: string; task_id?: string; rows_before?: number; rows_after?: number; orders_imported?: number; columns_fixed?: string[]; issues?: CleaningIssue[]; message?: string }
export interface Member { id: number; member_code: string; name: string; email: string; region: string; rfm_recency: number | null; rfm_frequency: number | null; rfm_monetary: number; rfm_group: string | null }
export interface Product { id: number; name: string; sku: string; category: string; current_stock: number }
export interface InventoryPrediction { product_id: number; product_name: string; current_stock: number; predicted_30d: number; projected_stock: number; safety_stock: number; warning: boolean; suggested_restock: number; model: string }
export interface AIResponse { recommendation_text: string; confidence: number; generated_at: string; cached?: boolean }
