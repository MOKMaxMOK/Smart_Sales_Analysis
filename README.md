
# SalesAI Analytics Platform

A local-first, full-stack e-commerce analytics platform designed for Hong Kong businesses. Sales analysis, data cleaning, RFM segmentation, Apriori market basket analysis, and inventory forecasting all run locally on your machine. Only the optional **AI Business Advisor** sends aggregate metrics to DeepSeek or Gemini when you actively request recommendations.

The interface is entirely in English and uses `en-HK` formatting and **HKD**. No sample or simulated data is loaded automatically—every new workspace starts completely empty.

---

## 1. Quick Start & Setup

### Prerequisites
- **Docker Engine** and **Docker Compose** (e.g., Docker Desktop on Windows/macOS, or Docker Engine + Compose plugin on Linux)

### Step 1: Configure Environment Variables (`.env`)
Copy the example environment file to create your own `.env` file in the project root:

```bash
cp .env.example .env

```

Open `.env` and update the settings:

1. **Required:** Set a strong secret value for `JWT_SECRET`.
2. **Optional (AI Business Advisor):** If you want to use the AI recommendation feature, set `AI_PROVIDER` and fill in your API key (`DEEPSEEK_API_KEY` or `GEMINI_API_KEY`). **If you do not need the AI Advisor, you can leave the API keys blank or ignore them**—all other analytics features will work normally without an API key.

```dotenv
JWT_SECRET=change-this-to-a-secure-random-string

# Optional: Only required if you want to use the AI Business Advisor
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=your-key-here

# Or switch to Gemini:
# AI_PROVIDER=gemini
# GEMINI_API_KEY=your-key-here

```

### Step 2: Build and Start Docker Services

From the project root directory, build and start all containers in detached mode:

```bash
docker compose up --build -d

```

*(Note: If you are using an older Docker Compose v1 installation, use `docker-compose up --build -d` instead.)*

Once running, the services are available at:

* **Frontend Web App:** [http://localhost:3000](http://localhost:3000)
* **Backend API:** [http://localhost:8000](http://localhost:8000)
* **Swagger API Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
* **Databases & Cache:** PostgreSQL (`localhost:5432`), MongoDB (`localhost:27017`), Redis (`localhost:6379`)

### Step 3: Initialize Database Migrations

Run the database migration to create the required PostgreSQL tables:

```bash
docker compose exec backend alembic upgrade head

```

*(MongoDB collections and Redis queues are initialized automatically on first use.)*

### Stopping the Platform

To stop and remove the running containers when you are finished:

```bash
docker compose down

```

*(Add `-v`—i.e., `docker compose down -v`—only if you want to wipe all persisted database volumes and reset the workspace.)*

---

## 2. How to Use the Platform

### Workspace Access

* No account registration or manual sign-in is required to explore the platform.
* When you first open [http://localhost:3000](http://localhost:3000), the frontend automatically requests an anonymous local guest JWT from `/api/v1/auth/guest` and creates an empty workspace. (Standard registration and login endpoints are also supported.)

### Importing Data & Testing

Because a fresh workspace starts with zero records, you need to upload a dataset via the **Data Import** page before running analyses:

1. **Test with Included Hong Kong Demo Data:**
* Navigate to **Data Import** in the web interface and upload **`sample_data/hong_kong_sales_demo.csv`** (1,632 simulated Hong Kong order lines ready for end-to-end testing).
* Additional smaller files are also available in `sample_data/` for quick smoke tests (`sales_sample_1.csv` through `sales_sample_3.csv`) alongside `sales_import_template.csv`.


2. **Prepare Your Own Custom Dataset:**
* Read **[`sample_data/DATA_FORMAT.md`](https://www.google.com/search?q=sample_data/DATA_FORMAT.md)** for the full schema rules, column descriptions, and formatting guidelines.
* Upload your own `.csv` or `.xlsx` file following that specification. Required fields are `order_number`, `order_date`, `member_code`, `sku`, `quantity`, and `unit_price` (include `current_stock` to enable inventory stock warnings).


3. **Optional Large-Scale Database Seed (10,000 Orders):**
* If you prefer to populate the database directly via CLI with 500 members, 50 products, and 10,000 orders spanning two years, run:
```bash
docker compose exec backend python seed.py

```


* This script is never executed automatically and will safely skip seeding if orders already exist.



### Exploring Analytics Modules

Once data is imported:

* **Sales Analytics:** Filter revenue and order trends by date range, product category, region, or month.
* **Customer RFM Segmentation:** Run K-Means clustering on Recency, Frequency, and Monetary metrics to segment members and browse the paginated member directory.
* **Market Basket Analysis:** Discover frequent itemsets and association rules locally via the Apriori algorithm.
* **Inventory Forecasting:** Select a product and forecast horizon to predict future demand and review stock alerts.
* **AI Business Advisor (Optional):** Generate actionable recommendations for sales drops, member churn, or product bundling (`sales_drop`, `member_churn`, `basket`). Results are cached in MongoDB for 24 hours and can be refreshed with **Regenerate**. If no API key is configured in `.env`, the AI page clearly explains the setup requirement while all other modules remain unaffected.

---

## 3. Features & Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18.2, TypeScript 5.0, Vite 5, Tailwind CSS 3.4, Chart.js 4.4, `react-chartjs-2`, React Context + Hooks, Axios |
| **Backend** | Python 3.11, FastAPI 0.110, Uvicorn, SQLAlchemy 2.0, Pydantic v2 |
| **Databases & Async** | PostgreSQL 15, MongoDB 7.0, Redis 7, Celery 5.4 |
| **Data Science & ML** | `pandas` 2.2, `NumPy` 1.26, `scikit-learn` 1.4, `mlxtend` 0.23 |
| **Authentication** | JWT (`python-jose`), bcrypt password hashing (`passlib`) |
| **AI Integration** | Asynchronous HTTP requests via `httpx` to DeepSeek or Gemini APIs |

---

## 4. Main API Endpoints

All endpoints are prefixed with `/api/v1`. Guest, register, and login routes are public; all other endpoints require a valid Bearer JWT (interactive testing is available at [http://localhost:8000/docs](http://localhost:8000/docs)).

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/auth/guest` | Create an anonymous local workspace and retrieve a guest JWT |
| `POST` | `/auth/register` | Register a standard user account |
| `POST` | `/auth/login` | Sign in with an existing account |
| `POST` | `/upload` | Upload CSV/XLSX, clean data, and import into PostgreSQL (files > 5 MB run asynchronously via Celery) |
| `GET` | `/upload/tasks/{task_id}` | Check background import task status |
| `GET` | `/analysis/sales?start_date=&end_date=&group_by=month` | Query sales revenue grouped by `month`, `category`, or `region` |
| `POST` | `/analysis/rfm` | Compute and persist RFM K-Means customer segments |
| `GET` | `/members?group=&search=&limit=25&offset=0` | Retrieve paginated member list with filtering |
| `GET` | `/inventory/products?search=&limit=100` | Retrieve product catalog and stock levels |
| `POST` | `/inventory/predict` | Forecast inventory demand for `{product_id, forecast_days}` |
| `POST` | `/ai/recommend` | Generate AI recommendations for `{analysis_type: sales_drop|member_churn|basket, regenerate}` |

---

## 5. Project Structure

```text
SalesAI-Analytics-Platform/
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/   # auth, upload, analysis, members, inventory, ai
│   │   ├── core/               # Application settings and JWT/password security
│   │   ├── db/                 # SQLAlchemy (PostgreSQL) and Motor (MongoDB) clients
│   │   ├── models/             # ORM models: users, members, products, orders, order_items
│   │   ├── schemas/            # Pydantic request/response schemas
│   │   ├── services/           # Data cleaning, sales, RFM, forecast, Apriori, and AI logic
│   │   └── tasks/              # Celery worker configuration and async file imports
│   ├── alembic/                # Database migration scripts
│   ├── tests/                  # Pytest unit and integration tests
│   ├── seed.py                 # Optional 10,000-order dataset generator
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   └── src/
│       └── components/ pages/ hooks/ utils/ types/ context/
├── sample_data/
│   ├── hong_kong_sales_demo.csv    # 1,632 simulated Hong Kong order lines
│   ├── sales_import_template.csv   # Template file with example rows
│   ├── sales_sample_1.csv          # Smoke-test dataset 1
│   ├── sales_sample_2.csv          # Smoke-test dataset 2
│   ├── sales_sample_3.csv          # Smoke-test dataset 3
│   └── DATA_FORMAT.md              # Complete data format specification
├── .env.example
├── docker-compose.yml
└── README.md

```

---

## 6. Testing, Build & Logs

```bash
# Run backend unit tests
docker compose exec backend pytest -q

# Run frontend type-check and production build
docker compose exec frontend npm run build

# Stream container logs
docker compose logs -f backend worker frontend

```

---

## 7. Performance & Security Design

* **Database Indexing:** Indexes on `orders.order_date`, `orders.member_id`, `order_items.product_id`, and composite query paths optimize analytical aggregations.
* **Pagination:** Member and product listing endpoints enforce `limit/offset` pagination.
* **SQL Injection Prevention:** All relational queries are built through SQLAlchemy ORM and parameterized expressions without string interpolation.
* **Asynchronous Large File Processing:** File uploads are capped at 50 MB; files larger than 5 MB are automatically offloaded to Celery + Redis background workers.
* **API Key Isolation:** `DEEPSEEK_API_KEY` and `GEMINI_API_KEY` stay strictly on the backend `.env` and are never exposed in the frontend bundle.
* **CORS & Error Handling:** CORS defaults to `http://localhost:3000` (configurable via `CORS_ORIGINS`), and API errors follow a consistent `{detail, code}` structure displayed as frontend toast notifications.
* **Production Hardening:** Before deploying to a public production server, replace `JWT_SECRET` and database credentials, and serve the application over HTTPS.

```

```#   S m a r t _ S a l e s _ A n a l y s i s  
 