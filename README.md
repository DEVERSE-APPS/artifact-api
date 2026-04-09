# artifact-api

**RESTful API backend for DEVERSE projects**

Built with Hono, PostgreSQL, and BUN workspaces.

## Overview

This is a **template repository** for DEVERSE API artifacts. When an agent scaffolds a new API artifact, this template is cloned and customized with:
- Placeholder replacement (%%NAME%%, %%PORT%%, %%BASE_PATH%%)
- Automatic dependency installation
- Development server startup

```
artifact-api/
├── lib/                          # Shared libraries (workspace packages)
│   ├── api-spec/                 # OpenAPI specification + Orval config
│   ├── api-client/               # Generated TypeScript client
│   ├── api-zod/                  # Generated Zod validation schemas
│   ├── shared-lib/               # Shared types, utils, constants
│   └── db/                        # Database layer (PostgreSQL + pg pool)
├── src/
│   ├── lib/
│   │   └── db.ts                 # Database connection pool setup
│   ├── routes/
│   │   ├── index.ts              # Route mounting
│   │   └── health.ts             # Health check endpoint
│   ├── main.ts                   # Hono app setup
│   └── index.ts                  # Server entry point
├── deverse.artifact.json         # Artifact metadata
├── package.json                  # BUN workspaces config
└── tsconfig.json
```

## Setup

### Prerequisites

- Node.js 20+ or BUN
- PostgreSQL (provided by DEVERSE via DATABASE_URL)

### Installation

```bash
# BUN workspaces automatically install all lib packages
bun install

# Generate API client + schemas from OpenAPI spec
bun run generate
```

## Development

### Start the server

```bash
bun run dev
```

The API listens on the port specified in `deverse.artifact.json` (default: 3001).

### File Structure

```
src/
├── main.ts              # Hono app setup, middleware
├── index.ts             # Server creation + startup
├── routes/
│   ├── index.ts         # Mount all routes
│   ├── health.ts        # GET /health
│   └── [feature]/       # Feature-specific routes
└── lib/
    └── db.ts            # PostgreSQL pool connection
```

### Creating Routes

```typescript
// src/routes/users.ts
import { Hono } from 'hono'
import { db } from '../lib/db'

const users = new Hono()

users.get('/', async (c) => {
  const rows = await db.query('SELECT * FROM users')
  return c.json({ users: rows })
})

export default users
```

### Database Access

```typescript
import { db } from '@workspace/db'
import { schema } from '@workspace/db'

// Query
const result = await db.query('SELECT * FROM users WHERE id = $1', [userId])

// Use schema
const userSchema = schema.users
```

## API Specification

### OpenAPI Spec

Define all API endpoints in `lib/api-spec/openapi.yaml`:

```yaml
openapi: 3.1.0
info:
  title: Api
  version: 0.1.0
paths:
  /users:
    get:
      operationId: listUsers
      responses:
        "200":
          description: List of users
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/UserList"
components:
  schemas:
    UserList:
      type: object
      properties:
        users:
          type: array
          items:
            $ref: "#/components/schemas/User"
    User:
      type: object
      properties:
        id:
          type: string
        name:
          type: string
```

### Generate Client + Schemas

After updating `openapi.yaml`, regenerate:

```bash
bun run generate
```

This creates:
- `lib/api-client/src/generated/api.ts` — TypeScript fetch client
- `lib/api-zod/src/generated/api.schemas.ts` — Zod validation schemas

### Using Generated Schemas

```typescript
import { UserSchema } from '@workspace/api-zod'

// Validate request body
const parsed = UserSchema.parse(req.body)
```

## Workspace Libraries

### @workspace/db

PostgreSQL connection pool + Drizzle ORM.

```typescript
import { db, pool } from '@workspace/db'

// Raw query
const result = await pool.query('SELECT * FROM users')

// ORM
const users = await db.select().from(schema.users)
```

### @workspace/api-client

Generated TypeScript client (created by Orval).

```typescript
import { listUsers, createUser } from '@workspace/api-client'

const users = await listUsers()
const newUser = await createUser({ name: 'Alice' })
```

### @workspace/api-zod

Generated Zod schemas for validation.

```typescript
import { UserSchema, CreateUserSchema } from '@workspace/api-zod'

const isValidUser = UserSchema.safeParse(data)
```

### @workspace/shared-lib

Common types, utilities, constants.

```typescript
import { ApiResponse, formatDate, ERROR_CODES } from '@workspace/shared-lib'

const response: ApiResponse<User> = {
  data: user,
  meta: {
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  }
}
```

## Environment Variables

Provided by DEVERSE via container:

```bash
DATABASE_URL=postgresql://user:pass@host:5432/dbname
PORT=3001
NODE_ENV=production|development
```

## Production Build

```bash
bun run build
```

Creates optimized bundle in `dist/`.

## Debugging

### View logs

```bash
podman exec {container_name} bun run dev
```

### Health check

```bash
curl http://localhost:3001/health
```

Response:
```json
{
  "status": "ok"
}
```

### Database connection

```bash
bun run typecheck  # Verify all types
```

## Integration with Frontend

The frontend (artifact-web, etc.) imports the generated API client:

```typescript
// In artifact-web
import { listUsers, createUser } from '@workspace/api-client'

// Fully typed!
const users = await listUsers()
```

This is type-safe because both frontend and API use:
- Same `openapi.yaml` specification
- Same generated types from Orval
- Same Zod schemas for validation

## Common Tasks

### Add a new endpoint

1. **Update OpenAPI spec:**
   ```yaml
   paths:
     /posts:
       post:
         operationId: createPost
         # ... spec
   ```

2. **Regenerate client:**
   ```bash
   bun run generate
   ```

3. **Implement route:**
   ```typescript
   posts.post('/', async (c) => {
     const data = CreatePostSchema.parse(await c.req.json())
     const post = await db.insert(schema.posts).values(data)
     return c.json(post, 201)
   })
   ```

4. **Frontend uses it:**
   ```typescript
   import { createPost } from '@workspace/api-client'
   ```

### Add database table

1. **Define schema** (in Drizzle):
   ```typescript
   export const posts = pgTable('posts', {
     id: uuid('id').primaryKey(),
     title: text('title').notNull(),
   })
   ```

2. **Run migration:**
   ```bash
   bun run migrate
   ```

3. **Update API_SPEC.md** with new endpoints

4. **Regenerate** and implement routes

## See Also

- [WORKSPACE.md](../deverse_workspace_base/WORKSPACE.md) — Full architecture guide
- [artifact-web](../artifact-web/) — Frontend consumer of this API
- [lib/api-spec](./lib/api-spec/) — OpenAPI configuration
- [lib/db](./lib/db/) — Database setup

## License

MIT
