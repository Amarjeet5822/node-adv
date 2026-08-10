# IndiaMart Integration — Express.js + MongoDB

## Quick Start

### 1. Fill your credentials in `.env`
```env
INDIAMART_GLUSR=YOUR_GLID_HERE     # Your IndiaMart GLID (Seller ID)
INDIAMART_KEY=YOUR_API_KEY_HERE    # Your IndiaMart API Key
```
Get credentials from: https://seller.indiamart.com/messagecentre/apikey

### 2. Run the server
```bash
npm run dev
```

---

## Project Structure

```
src/
├── config/
│   └── db.js                   # MongoDB connection
├── models/
│   ├── Lead.js                 # Lead schema (IndiaMart fields + CRM fields)
│   └── SyncLog.js              # Audit log for every poll attempt
├── services/
│   └── indiamartService.js     # Fetch leads from IndiaMart API + upsert
├── controllers/
│   └── leadController.js       # CRUD + sync logic
├── routes/
│   └── leadRoutes.js           # Route definitions
└── app.js                      # Express app + cron
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `GET` | `/api/leads` | Get all leads (filter, search, paginate) |
| `GET` | `/api/leads/:id` | Get single lead detail |
| `PATCH` | `/api/leads/:id` | Update status / add note / set follow-up |
| `DELETE` | `/api/leads/:id` | Delete a lead |
| `POST` | `/api/leads/sync` | Manually trigger IndiaMart poll |
| `GET` | `/api/leads/sync-logs` | View polling history |

---

## Query Params

### `GET /api/leads`
| Param | Type | Example | Description |
|-------|------|---------|-------------|
| `status` | string | `new` | Filter by status |
| `search` | string | `Amar` | Search name/mobile/product/city |
| `page` | number | `2` | Page number |
| `limit` | number | `10` | Results per page |

### `GET /api/leads/sync-logs`
| Param | Type | Description |
|-------|------|-------------|
| `limit` | number | How many recent logs (default: 20) |

---

## PATCH Body (all fields optional)

```json
{
  "status": "contacted",
  "followUpDate": "2025-08-01T10:00:00.000Z",
  "note": "Called the buyer, interested in bulk order"
}
```

---

## Cron Schedule

Auto-polling runs every **30 minutes**.
Change in `src/app.js`:
```js
cron.schedule('*/30 * * * *', ...)  // every 30 min
cron.schedule('*/15 * * * *', ...)  // every 15 min
cron.schedule('0 * * * *', ...)     // every hour
```

> ⚠️ IndiaMart recommends not polling more often than every 15 minutes.

---

## Lead Status Flow

```
new → contacted → qualified → converted
                            ↘ lost
```
