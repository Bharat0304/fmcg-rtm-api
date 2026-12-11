# API Examples

Base URL: `http://localhost:3000`

All error responses use the shape:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": [],
    "requestId": "uuid"
  }
}
```

## Health

### GET /health

Liveness + database connectivity check.

```bash
curl http://localhost:3000/health
```

Response `200`:

```json
{
  "status": "ok",
  "database": "up",
  "uptime": 100.7,
  "timestamp": "2026-12-11T17:49:47.188Z"
}
```

Response `503` when PostgreSQL is unreachable:

```json
{ "status": "degraded", "database": "down", "timestamp": "..." }
```

## Beat Planner

### GET /api/v1/reps/:repId/beat-plan

Returns the rep's beat for the requested date's weekday and its outlets.

Query parameters:

| Param | Required | Description |
|-------|----------|-------------|
| `date` | yes | Business date in `YYYY-MM-DD` format |
| `lat` | pair | Starting latitude (-90 to 90). Must be sent with `lng` |
| `lng` | pair | Starting longitude (-180 to 180). Must be sent with `lat` |

When coordinates are supplied, outlets include `distance_meters` and are sorted nearest → farthest, ties broken by outlet ID. Without coordinates, outlets are sorted by outlet ID and `distance_meters` is `null`.

`visited_today` reflects whether the rep checked into that outlet on the **requested business date**.

#### Example: with coordinates

```bash
curl "http://localhost:3000/api/v1/reps/b0000000-0000-4000-8000-000000000001/beat-plan?date=2026-12-14&lat=12.9719&lng=77.6412"
```

Response `200`:

```json
{
  "rep": { "id": "b0000000-0000-4000-8000-000000000001", "name": "Arun Kumar" },
  "date": "2026-12-14",
  "day_of_week": "MONDAY",
  "beat": {
    "id": "c0000000-0000-4000-8000-000000000001",
    "name": "Koramangala Morning Beat",
    "day_of_week": "MONDAY"
  },
  "outlets": [
    {
      "id": "d0000000-0000-4000-8000-000000000002",
      "name": "MG Road Supermarket",
      "lat": 12.9752,
      "lng": 77.6069,
      "distance_meters": 3734.7,
      "visited_today": false
    }
  ]
}
```

#### Example: weekday with no beat assigned

```bash
curl "http://localhost:3000/api/v1/reps/b0000000-0000-4000-8000-000000000001/beat-plan?date=2026-12-15"
```

Response `200`:

```json
{
  "rep": { "id": "b0000000-0000-4000-8000-000000000001", "name": "Arun Kumar" },
  "date": "2026-12-15",
  "day_of_week": "TUESDAY",
  "beat": null,
  "outlets": []
}
```

#### Error cases

| Case | Status | Code |
|------|--------|------|
| Rep ID not a UUID | 400 | `VALIDATION_ERROR` |
| Rep not found | 404 | `NOT_FOUND` |
| Missing/invalid `date` | 400 | `VALIDATION_ERROR` |
| `lat` without `lng` (or vice versa) | 400 | `VALIDATION_ERROR` |
| Coordinates out of range | 400 | `VALIDATION_ERROR` |
