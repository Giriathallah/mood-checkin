## Mood Check-In API

Backend service untuk menyimpan dan menganalisis laporan mood harian pengguna.

## Tech Stack

- **Runtime**: Node.js LTS
- **Framework**: Express 5 + TypeScript (strict mode)
- **Database**: PostgreSQL (Supabase) + Prisma ORM
- **Validation**: Zod
- **Security**: Helmet, CORS, Rate Limiting
- **Logging**: Pino
- **Testing**: API dog + K6

---

## Arsitektur & Request Flow

```mermaid
flowchart TD
  A[Client] --> B{HTTP request}
  B --> C[Security middlewares<br/>helmet, cors, rate-limit]
  C --> D{API key valid?}
  D -- no --> E[401 Unauthorized]
  D -- yes --> F[Request logging<br/>pino-http, reqId]
  F --> G[Validate with Zod<br/>body, query, params]
  G -- invalid --> H[400 Bad Request]
  G -- valid --> I[Router /v1]
  I --> J[Controller]
  J --> K[Service]
  K --> L[Prisma ORM]
  L --> M[(PostgreSQL / Supabase)]
  K --> N[[Event bus<br/>mood.created]]
  M --> O[Map response]
  O --> P[Error handler<br/>Zod=400, Unique=409]
  P --> Q[JSON response]

```

## Database Schema

**Tabel: `Mood`**

| Field        | Type          | Constraint  |
| ------------ | ------------- | ----------- |
| `id`         | UUID          | Primary Key |
| `user_id`    | UUID          | Not Null    |
| `date`       | DATE          | Not Null    |
| `mood_score` | Integer (1-5) | Not Null    |
| `mood_label` | String        | Optional    |
| `notes`      | Text          | Optional    |
| `created_at` | Timestamp     | Auto        |
| `updated_at` | Timestamp     | Auto        |

**Constraints:**

- **UNIQUE**: `(user_id, date)` — Satu mood per hari per user
- **INDEX**: `(user_id, date DESC)` — Query cepat untuk timeline
- **INDEX**: `(created_at DESC)` — Recent entries lookup

---

## API Endpoints

> **Authentication**: Semua endpoint memerlukan header `x-api-key: <YOUR_API_KEY>`

### 1. Create/Update Mood Entry

**POST** `/v1/mood`

**Query Parameters:**

- `upsert` (optional): `true` untuk update jika sudah ada

**Request Body:**

```json
{
  "user_id": "2f1d7c5c-9b7a-4a06-9c6e-4b8f3d8b7a10",
  "date": "2025-10-27",
  "mood_score": 4,
  "mood_label": "calm",
  "notes": "Did breathing exercises in the morning"
}
```

**Response:**

- `201 Created` — Entry baru berhasil dibuat
- `200 OK` — Entry berhasil diupdate (dengan `upsert=true`)
- `409 Conflict` — Duplikat tanpa flag `upsert`

```json
{
  "data": {
    "id": "a3b2c1d4-e5f6-7890-abcd-ef1234567890",
    "user_id": "2f1d7c5c-9b7a-4a06-9c6e-4b8f3d8b7a10",
    "date": "2025-10-27",
    "mood_score": 4,
    "mood_label": "calm",
    "notes": "Did breathing exercises in the morning",
    "created_at": "2025-10-27T08:30:00.000Z",
    "updated_at": "2025-10-27T08:30:00.000Z"
  }
}
```

**cURL Example:**

```bash
# Create new entry
curl -X POST http://localhost:4000/v1/mood \
  -H "x-api-key: your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "2f1d7c5c-9b7a-4a06-9c6e-4b8f3d8b7a10",
    "date": "2025-10-27",
    "mood_score": 4,
    "mood_label": "calm"
  }'

# Update existing entry (upsert)
curl -X POST "http://localhost:4000/v1/mood?upsert=true" \
  -H "x-api-key: your_api_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "2f1d7c5c-9b7a-4a06-9c6e-4b8f3d8b7a10",
    "date": "2025-10-27",
    "mood_score": 5
  }'
```

---

### 2. Get Mood History

**GET** `/v1/mood/:user_id`

**Query Parameters:**

- `from` (optional): `YYYY-MM-DD` — Start date
- `to` (optional): `YYYY-MM-DD` — End date
- `limit` (optional, default: 50): Max records per page
- `offset` (optional, default: 0): Pagination offset
- `order` (optional, default: desc): `asc` | `desc`

**Response:**

```json
{
  "data": [
    {
      "id": "a3b2c1d4-e5f6-7890-abcd-ef1234567890",
      "user_id": "2f1d7c5c-9b7a-4a06-9c6e-4b8f3d8b7a10",
      "date": "2025-10-27",
      "mood_score": 4,
      "mood_label": "calm",
      "notes": "Did breathing exercises",
      "created_at": "2025-10-27T08:30:00.000Z",
      "updated_at": "2025-10-27T08:30:00.000Z"
    }
  ],
  "page": {
    "limit": 50,
    "offset": 0,
    "total": 123
  }
}
```

**cURL Example:**

```bash
curl "http://localhost:4000/v1/mood/2f1d7c5c-9b7a-4a06-9c6e-4b8f3d8b7a10?from=2025-10-01&to=2025-10-31&limit=10&offset=0" \
  -H "x-api-key: your_api_key_here"
```

---

### 3. Get Mood Summary (Optional)

**GET** `/v1/summary/:user_id`

**Query Parameters:**

- `range` (optional): `week` | `month` — Bucket aggregation
- `from` (optional): `YYYY-MM-DD`
- `to` (optional): `YYYY-MM-DD`

**Response:**

```json
{
  "summary": {
    "avg_score": 3.9,
    "min_score": 1,
    "max_score": 5,
    "total_entries": 48
  },
  "buckets": [
    {
      "period": "2025-10-01",
      "avg_score": 4.2,
      "entries": 12
    },
    {
      "period": "2025-10-08",
      "avg_score": 3.6,
      "entries": 11
    }
  ]
}
```

**cURL Example:**

```bash
curl "http://localhost:4000/v1/summary/2f1d7c5c-9b7a-4a06-9c6e-4b8f3d8b7a10?range=month&from=2025-10-01&to=2025-10-31" \
  -H "x-api-key: your_api_key_here"
```

---

### 4. Health Checks

**GET** `/healthz` — Liveness probe (server running)

**GET** `/readyz` — Readiness probe (database connected)

---

## Cara Jalankan & Uji Manual (Apidog/Thunder Client)

### Persiapan

1. Buat .env sesuai contoh di bawah.

2. Jalankan migrasi: npm run prisma:migrate

3. Start dev server: npm run dev (default port 4000)

4. Set header di client

5. Tambah header x-api-key: <API_KEY>.

6. Tambah Content-Type: application/json untuk POST.

### Uji tiap endpoint

1. POST /v1/mood (create/upsert)

2. GET /v1/mood/:user_id (history + pagination)

3. GET /v1/summary/:user_id (ringkasan)

## Keamanan

### Authentication

- **API Key**: Header `x-api-key` untuk autentikasi
- Cocok untuk private/internal clients
- Mudah diupgrade ke JWT/OAuth2 tanpa perubahan arsitektur besar

### HTTP Security

- **Helmet**: CSP, HSTS, X-Frame-Options, X-Content-Type-Options
- **CORS**: Whitelist origins via `CORS_ORIGINS` environment variable
- **Rate Limiting**: 100 requests per 15 menit per IP (configurable)

### Data Protection

- **Prisma Prepared Statements**: Mitigasi SQL injection by default
- **Error Masking**: Stacktrace & database details hidden di production
- **Sensitive Data Redaction**: Pino logger redacts authorization headers

### Input Validation

- **Zod Schema Validation**: Semua input divalidasi sebelum processing
- Type-safe parsing untuk body, query, dan params
- Descriptive error messages untuk debugging (development only)

---

## Skalabilitas & Performance

### Database Optimization

- **Composite Index** `(user_id, date DESC)`: Query timeline O(log n)
- **Unique Constraint** `(user_id, date)`: Prevent duplicates at DB level
- **Connection Pooling**: Supabase Pooler untuk manage koneksi efisien
- **Prepared Statements**: Query plan caching via Prisma

### Application Layer

- **Pagination**: Limit/offset untuk large datasets (roadmap: keyset pagination)
- **Event Bus**: In-memory events, siap migrasi ke Kafka/NATS/SQS
- **Structured Logging**: JSON format untuk aggregation & monitoring

### Load Testing

- Teruji untuk ≥50,000 inserts/day
- Target: p95 latency <300ms
- k6 scripts tersedia untuk load testing

---

## Alasan Teknis (Design Rationale)

### Express 5 + TypeScript

- **Produktivitas**: Ekosistem mature, middleware ecosystem kaya
- **Type Safety**: Strict mode TypeScript mencegah runtime errors
- **Maintainability**: Typed contracts untuk semua layer (router → service → DB)

### PostgreSQL + Prisma

- **Schema-First**: Migration system yang solid & reproducible
- **Type Generation**: Auto-generated TypeScript types dari schema
- **Query Power**: Native support untuk date ranges & aggregations
- **Security**: Prepared statements by default, no raw SQL exposure

### Zod Validation

- **Composability**: Schema reusable untuk body/query/params
- **Type Inference**: Single source of truth untuk runtime & compile-time types
- **Error Messages**: Structured validation errors untuk better DX
- **Performance**: Fast, deterministic validation

### API Key Authentication

- **Simplicity**: Quick to implement, suitable untuk bounded clients
- **Security**: Sufficient untuk private integrations
- **Evolution Path**: Clean upgrade path ke JWT/OAuth2 tanpa breaking changes

### Layered Architecture

```
Router → Controller → Service → Repository (Prisma)
```

- **Separation of Concerns**: Setiap layer punya tanggung jawab jelas
- **Testability**: Easy to mock dependencies untuk unit tests
- **Maintainability**: Business logic changes terlokalisasi di service layer
- **Scalability**: Mudah tambah caching layer atau message queue

### Pino Logging

- **Performance**: JSON logging dengan minimal overhead
- **Structured Data**: Query-friendly format untuk log aggregation
- **Integration**: Ready untuk ELK Stack, Grafana Loki, CloudWatch
- **Request Tracing**: Built-in request ID untuk distributed tracing

---

## Environment Variables

```bash
# Server
NODE_ENV=development
PORT=4000

# Database
DATABASE_URL=postgresql://user:pass@host:5432/dbname

# Security
API_KEY=your-secret-api-key-here
CORS_ORIGINS=http://localhost:3000,https://app.example.com

# Rate Limiting (optional)
RATE_LIMIT_WINDOW_MS=900000  # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100
```

---

## Getting Started

### Prerequisites

- Node.js 20+ (LTS)
- PostgreSQL 14+
- npm atau yarn

### Installation

```bash
# Clone repository
git clone <repository-url>
cd mood-checkin-api

# Install dependencies
npm install

# Setup database
npx prisma migrate dev

# Generate Prisma Client
npx prisma generate

# Start development server
npm run dev
```

### Load Testing (k6)

File k6-post-mood.js sudah ada. Contoh menjalankan 50k insert (100 rps × 500s):

```bash
k6 run \
  -e API_BASE=http://localhost:4000/v1 \
  -e API_KEY=change-me \
  -e RATE=100 \
  -e DURATION=500s \
  -e DAY=2025-10-27 \
  k6-post-mood.js

```

---

## Project Structure

```
mood-check-in/
├── prisma/
│ ├── migrations/ # Prisma migration history
│ └── schema.prisma # Prisma schema (DB models)
├── scripts/ # One-off scripts (seed, util, dsb.)
├── src/
│ ├── config/
│ │ └── env.ts # Load & expose ENV vars (PORT, API keys, dll.)
│ ├── db/
│ │ └── prisma.ts # Prisma client instance
│ ├── events/ # (Opsional) event bus / domain events
│ ├── generated/ # Kode hasil generate (jangan di-edit manual)
│ ├── middleware/
│ │ ├── auth.ts # API-key auth / auth middleware
│ │ ├── error.ts # Global error handler
│ │ └── rateLimit.ts # Rate limiter
│ ├── modules/
│ │ └── mood/
│ │ ├── mood.controller.ts # HTTP handlers (POST /mood, GET /mood/:user_id, ...)
│ │ ├── mood.router.ts # Route definition untuk modul mood
│ │ ├── mood.schemas.ts # Zod schemas (validasi body/query/params)
│ │ └── mood.service.ts # Business logic (akses DB via Prisma)
│ ├── routes/
│ │ └── index.ts # Root router: mount semua modules (app.use('/v1', api))
│ ├── utils/
│ │ ├── logger.ts # Pino logger config
│ │ └── ... # Helper lain (formatter, constants, etc.)
│ ├── app.ts # Express app (middleware umum, healthz/readyz, dll.)
│ └── server.ts # HTTP server bootstrap (app.listen)
├── .env # Runtime env (lokal) – JANGAN commit ke git
├── .env.example # Contoh ENV (boleh commit)
├── .env.test # ENV untuk test
├── k6-post-mood.js # Skrip k6 untuk load test (50k+ entri/hari)
├── tsconfig.json # TS config (NodeNext ESM)
├── package.json
└── README.md
```

---

## Roadmap

- [ ] JWT/OAuth2 authentication
- [ ] Keyset pagination untuk feed besar
- [ ] Redis caching layer
- [ ] Message queue integration (Kafka/NATS)
- [ ] AI mood insights & recommendations
- [ ] Webhook notifications
- [ ] Multi-tenant support
- [ ] GraphQL API option

---

## Contributing

1. Fork repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

## License

[MIT License](LICENSE)

---

## Support

Untuk pertanyaan atau issue, silakan buka [GitHub Issues](https://github.com/your-org/mood-checkin-api/issues).

```

```
