# Sales Data Import Format

SalesAI accepts **CSV** and **XLSX** files up to **50 MB**. The application starts empty: sample files are never imported automatically. Choose a file on **Data Import** only when you want to load it.

## Files in this folder

| File | Purpose |
|---|---|
| `hong_kong_sales_demo.csv` | Simulated Hong Kong sales data for end-to-end testing: 1,632 order lines across 180 days, 200 members, 24 products and HKD prices. |
| `sales_import_template.csv` | Minimal template with three illustrative rows, including one multi-item order. Replace the examples with your own data. |
| `sales_sample_1.csv` | Small 20-row smoke-test file. |
| `sales_sample_2.csv` | Small 30-row test file. |
| `sales_sample_3.csv` | Small 40-row test file. |

The demo data is synthetic and is provided for software testing only. It is not a benchmark or a claim about any real business.

## Required columns

| Column | Type | Example | Rules |
|---|---|---|---|
| `order_number` | Text | `HK-2026-0001` | Unique order identifier. Re-importing the same order number is skipped. |
| `order_date` | Date | `2026-01-15` | Use `YYYY-MM-DD`. |
| `member_code` | Text | `HKM0001` | Stable customer identifier. A member record is created automatically. |
| `sku` | Text | `HK-HOME-001` | Stable product identifier. A product record is created automatically. |
| `quantity` | Integer | `2` | Must be at least 1 after cleaning. |
| `unit_price` | Decimal | `129.00` | Unit selling price in **HKD**, without a currency symbol or thousands separator. |

## Recommended columns

| Column | Type | Example | Purpose |
|---|---|---|---|
| `member_name` | Text | `Chan Tai Man` | Display name in the member directory. |
| `email` | Text | `customer@example.com` | Contact field; not required for analysis. |
| `region` | Text | `Hong Kong Island` | Regional sales analysis. Hong Kong examples: `Hong Kong Island`, `Kowloon`, `New Territories`. |
| `product_name` | Text | `Ceramic Coffee Mug` | Product display name. |
| `category` | Text | `Home & Living` | Category-level sales analysis. |
| `total_amount` | Decimal | `258.00` | Optional. Order revenue is calculated from `quantity × unit_price` per line. |
| `channel` | Text | `Online Store` | Sales channel, such as `Online Store`, `Marketplace` or `Retail Store`. |
| `status` | Text | `completed` | Order status. |
| `current_stock` | Integer | `80` | Optional on-hand stock. Enables meaningful inventory forecast tests. |

## Example

```csv
order_number,order_date,member_code,member_name,region,sku,product_name,category,quantity,unit_price,channel,status,current_stock
HK-2026-0001,2026-01-15,HKM0001,Chan Tai Man,Hong Kong Island,HK-HOME-001,Ceramic Coffee Mug,Home & Living,2,129.00,Online Store,completed,80
HK-2026-0001,2026-01-15,HKM0001,Chan Tai Man,Hong Kong Island,HK-HOME-002,Scented Soy Candle,Home & Living,1,189.00,Online Store,completed,45
HK-2026-0002,2026-01-16,HKM0002,Wong Mei Ling,Kowloon,HK-FOOD-001,Hong Kong Blend Coffee 250g,Groceries,1,148.00,Retail Store,completed,65
```

The first two rows belong to the same order. SalesAI imports one order with two items and an order total of **HK$447.00**.

## Hong Kong conventions

- Currency values are numeric HKD amounts. Do not enter `HK$`, `RMB` or `NT$`.
- Dates use ISO format: `YYYY-MM-DD`.
- UTF-8 with BOM is recommended for Excel compatibility.
- Use consistent English region, category and channel names so records group correctly.
- `en-HK` number and date formatting is used throughout the interface.

## Automatic cleaning

1. Exact duplicate rows are removed.
2. Missing numeric values are filled with the column median.
3. Missing text values are filled with the column mode or a safe default.
4. Invalid dates are removed and reported.
5. Quantity and price are converted to numeric types.
6. IQR is used to detect outliers; the cleaning report explains any action taken.
7. Orders, members, products and order items are written transactionally to PostgreSQL.

After import, open **Sales Analysis** and **Member Segments** to view results. For inventory testing, import a file containing `current_stock`, then open **Inventory Forecast**.

## Accepted aliases

Common aliases include `order_id` for `order_number`, `date` for `order_date`, `customer_id` for `member_code`, `product_id` for `sku`, `qty` for `quantity` and `price` for `unit_price`. A complete mapping is maintained in `backend/app/services/cleaning.py`.
