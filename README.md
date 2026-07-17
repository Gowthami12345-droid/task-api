# Task API

A CRUD REST API for managing **tasks**, built with **Express**, **Mongoose**, and **MongoDB**.

## Features

- Full CRUD: list, get one, create, replace (PUT), partial update (PATCH), delete
- Mongoose schema validation (required fields, string length, enums, custom validators)
- Centralized error handling (validation errors, invalid IDs, duplicate keys, 404s, 500s)
- Request logging (morgan) + application logging (winston, console + file transports)
- Pagination, filtering, and sorting on the list endpoint
- Health check endpoint
- Graceful shutdown on SIGINT/SIGTERM

## Project Structure

```
task-api/
├── src/
│   ├── config/
│   │   ├── db.js            # MongoDB connection
│   │   └── logger.js        # Winston logger
│   ├── controllers/
│   │   └── taskController.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── requestLogger.js
│   ├── models/
│   │   └── Task.js          # Mongoose schema
│   ├── routes/
│   │   └── taskRoutes.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   └── asyncHandler.js
│   ├── app.js                # Express app (middleware + routes)
│   └── server.js             # Entry point
├── postman/
│   └── Task-API.postman_collection.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Prerequisites

- Node.js 18+
- A running MongoDB instance (local or MongoDB Atlas)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy the environment template and fill in your values:
   ```bash
   cp .env.example .env
   ```

3. Start MongoDB locally (if not using Atlas):
   ```bash
   mongod --dbpath /path/to/data
   ```

4. Run the server:
   ```bash
   npm run dev     # with nodemon (auto-restart)
   # or
   npm start       # plain node
   ```

The API will be available at `http://localhost:3000` (or your configured `PORT`).

## Environment Variables

See [`.env.example`](./.env.example):

| Variable       | Description                                      | Default                             |
|----------------|---------------------------------------------------|--------------------------------------|
| `PORT`         | Port the server listens on                        | `3000`                               |
| `NODE_ENV`     | `development` \| `production` \| `test`           | `development`                        |
| `MONGODB_URI`  | MongoDB connection string                         | `mongodb://127.0.0.1:27017/task_api` |
| `CORS_ORIGIN`  | Allowed CORS origin(s), or `*` for any             | `*`                                   |
| `LOG_LEVEL`    | Winston log level                                 | `info`                                |

## Task Schema

| Field         | Type     | Rules                                                             |
|---------------|----------|--------------------------------------------------------------------|
| `title`       | String   | Required, 3–120 characters                                        |
| `description` | String   | Optional, max 1000 characters                                      |
| `status`      | String   | `pending` \| `in-progress` \| `completed` (default: `pending`)      |
| `priority`    | String   | `low` \| `medium` \| `high` (default: `medium`)                    |
| `dueDate`     | Date     | Optional                                                           |
| `tags`        | [String] | Optional array of strings                                          |
| `createdAt`   | Date     | Auto-generated                                                     |
| `updatedAt`   | Date     | Auto-generated                                                     |

## API Endpoints

Base path: `/api/tasks`

| Method | Path              | Description                                  |
|--------|-------------------|-----------------------------------------------|
| GET    | `/api/tasks`      | List tasks (supports pagination/filter/sort) |
| GET    | `/api/tasks/:id`  | Get a single task by ID                       |
| POST   | `/api/tasks`      | Create a new task                             |
| PUT    | `/api/tasks/:id`  | Replace a task (all fields expected)          |
| PATCH  | `/api/tasks/:id`  | Partially update a task                       |
| DELETE | `/api/tasks/:id`  | Delete a task                                 |

Query params for `GET /api/tasks`: `status`, `priority`, `page`, `limit`, `sort` (e.g. `sort=-createdAt`).

### Sample Requests (curl)

**Create a task**
```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Write project README",
    "description": "Document setup and API usage",
    "status": "pending",
    "priority": "high",
    "dueDate": "2026-08-01",
    "tags": ["docs", "onboarding"]
  }'
```

**List tasks**
```bash
curl "http://localhost:3000/api/tasks?page=1&limit=10&status=pending&sort=-createdAt"
```

**Get a task by ID**
```bash
curl http://localhost:3000/api/tasks/<taskId>
```

**Replace a task (PUT)**
```bash
curl -X PUT http://localhost:3000/api/tasks/<taskId> \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Write project README (v2)",
    "description": "Full rewrite of the README",
    "status": "in-progress",
    "priority": "medium",
    "tags": ["docs"]
  }'
```

**Partially update a task (PATCH)**
```bash
curl -X PATCH http://localhost:3000/api/tasks/<taskId> \
  -H "Content-Type: application/json" \
  -d '{ "status": "completed" }'
```

**Delete a task**
```bash
curl -X DELETE http://localhost:3000/api/tasks/<taskId>
```

### Sample Success Response
```json
{
  "success": true,
  "data": {
    "_id": "64f1c2e5b8f1a2a3c4d5e6f7",
    "title": "Write project README",
    "description": "Document setup and API usage",
    "status": "pending",
    "priority": "high",
    "dueDate": "2026-08-01T00:00:00.000Z",
    "tags": ["docs", "onboarding"],
    "createdAt": "2026-07-13T10:00:00.000Z",
    "updatedAt": "2026-07-13T10:00:00.000Z"
  }
}
```

### Sample Error Response
```json
{
  "success": false,
  "message": "Validation failed",
  "details": ["Title must be at least 3 characters long"]
}
```

## Postman Collection

Import [`postman/Task-API.postman_collection.json`](./postman/Task-API.postman_collection.json) into Postman.
It includes a `baseUrl` variable (defaults to `http://localhost:3000`) and a `taskId` variable you should
set after creating a task (copy the `_id` from the create response).

## Error Handling

All errors are funneled through a centralized error handler that returns a consistent shape:
`{ success: false, message, details? }`. It normalizes:

- Mongoose `ValidationError` → `400` with field-level messages in `details`
- Mongoose `CastError` (bad ObjectId) → `400`
- MongoDB duplicate key errors (`code 11000`) → `409`
- Unmatched routes → `404`
- Anything else → `500`

## Logging

- **Request logs**: morgan streams HTTP access logs (`method url status responseTime`) into winston at the `http` level.
- **Application logs**: winston logs to the console and to `logs/combined.log` / `logs/error.log`.
