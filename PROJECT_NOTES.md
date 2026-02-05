# RealmQuran - Project Codebase Notes

## Project Overview

**RealmQuran** is a Next.js web application that serves as a browser/explorer for local Realm database files. Despite the name suggesting a Quran-related app, it's actually a generic Realm database browser tool.

## Technology Stack

- **Framework**: Next.js 16 (App Router)
- **React**: 19.2.0
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4
- **Database**: Realm SDK 20.2.0
- **Fonts**: Geist Sans & Geist Mono (Google Fonts)
- **Linting**: ESLint 9 with Next.js config

## Project Structure

```
realm-quran/
├── app/
│   ├── api/
│   │   └── realm/
│   │       ├── connect/route.ts      # POST: Connect to Realm DB, list collections
│   │       └── collection/route.ts  # POST: Fetch data from a specific collection
│   ├── page.tsx                      # Main UI (client component)
│   ├── layout.tsx                    # Root layout with fonts & metadata
│   └── globals.css                   # Global styles with dark mode support
├── package.json
├── tsconfig.json
├── next.config.ts                    # Minimal Next.js config
└── eslint.config.mjs
```

## Core Functionality

### 1. Database Connection (`/api/realm/connect`)
- **Endpoint**: `POST /api/realm/connect`
- **Input**: `{ path: string }` - Full file system path to `.realm` file
- **Process**:
  1. Validates path exists using `fs.existsSync()`
  2. Opens Realm database with empty schema (allows reading any Realm file)
  3. Iterates through schema to get all collections
  4. Counts objects in each collection
  5. Closes database connection
- **Output**: `{ collections: [{ name: string, count: number }] }` or error

### 2. Collection Data Fetching (`/api/realm/collection`)
- **Endpoint**: `POST /api/realm/collection`
- **Input**: `{ path: string, collection: string }`
- **Process**:
  1. Validates path and collection name
  2. Opens Realm database
  3. Fetches all objects from specified collection
  4. Converts Realm objects to plain JavaScript objects
  5. Handles nested Realm objects (converts to string representation)
  6. Handles arrays of Realm objects
  7. Closes database connection
- **Output**: `{ data: any[] }` or error

### 3. Frontend UI (`app/page.tsx`)
- **Client Component** (uses `"use client"`)
- **State Management**:
  - `dbPath`: Current database file path
  - `collections`: List of collections with counts
  - `selectedCollection`: Currently selected collection name
  - `collectionData`: Array of objects from selected collection
  - `loading`: Loading state
  - `error`: Error message state

- **Features**:
  - Database path input field
  - Connect button to establish connection
  - Collections sidebar showing all collections with item counts
  - Data table view showing collection data in tabular format
  - Dark mode support (via Tailwind dark: classes)
  - Error handling and display
  - Loading states

- **UI Layout**:
  - Header with title and description
  - Connection panel (input + button)
  - Two-column grid on large screens:
    - Left: Collections list (1/3 width)
    - Right: Data table (2/3 width)
  - Responsive design

## Key Implementation Details

### Realm Database Access
- Uses **empty schema** (`schema: []`) to read any Realm file without knowing its structure
- Opens database, performs operation, then **closes** it immediately (good practice)
- Handles Realm-specific object types by converting them to strings

### Error Handling
- File existence checks before opening database
- Try-catch blocks in API routes
- User-friendly error messages displayed in UI
- HTTP status codes: 400 (bad request), 404 (not found), 500 (server error)

### Type Safety
- TypeScript interfaces defined for:
  - `CollectionInfo`: `{ name: string, count: number }`
  - `RealmData`: `{ collections: CollectionInfo[], error?: string }`
- API routes use `NextRequest` and `NextResponse` types

### Styling Approach
- Tailwind CSS 4 with custom theme variables
- Dark mode via `prefers-color-scheme` media query
- Color scheme: Zinc palette (light/dark variants)
- Blue accent color for primary actions
- Responsive grid layout

## Design Patterns

1. **Server Actions**: API routes handle all Realm operations (server-side only)
2. **Client-Server Separation**: Frontend is pure client component, backend is API routes
3. **Stateless API**: Each request opens/closes database connection (no persistent connections)
4. **Error-First Design**: Errors are caught and returned as JSON with appropriate status codes

## Security Considerations

- **File System Access**: Requires read permissions for Realm database files
- **Path Validation**: Validates path exists before attempting to open
- **No Authentication**: Currently no auth - anyone with access can browse any local Realm file
- **Server-Side Only**: Realm SDK only used in API routes (not exposed to client)

## Current Limitations

1. **No Schema Definition**: Uses empty schema, so complex relationships might not display correctly
2. **Nested Objects**: Realm objects are converted to string representations, not fully explored
3. **No Search/Filter**: Can't search or filter collection data
4. **No Pagination**: All data loaded at once (could be slow for large collections)
5. **No Write Operations**: Read-only browser (no editing capabilities)
6. **Local Files Only**: Requires direct file system access (not suitable for remote databases)

## Potential Improvements

1. Add pagination for large collections
2. Implement search/filter functionality
3. Better handling of nested Realm objects (recursive exploration)
4. Add export functionality (CSV, JSON)
5. Schema visualization
6. Relationship graph view
7. Query builder for filtering
8. Authentication/authorization
9. Support for remote Realm databases (Realm Cloud)

## Dependencies Analysis

### Production Dependencies
- `next`: 16.0.1 - Core framework
- `react`: 19.2.0 - UI library
- `react-dom`: 19.2.0 - React DOM renderer
- `realm`: ^20.2.0 - Realm database SDK

### Development Dependencies
- `@tailwindcss/postcss`: ^4 - Tailwind PostCSS plugin
- `@types/node`: ^20 - Node.js type definitions
- `@types/react`: ^19 - React type definitions
- `@types/react-dom`: ^19 - React DOM type definitions
- `eslint`: ^9 - Linter
- `eslint-config-next`: 16.0.1 - Next.js ESLint config
- `tailwindcss`: ^4 - CSS framework
- `typescript`: ^5 - TypeScript compiler

## Build & Development

- **Dev Server**: `npm run dev` → http://localhost:3000
- **Build**: `npm run build`
- **Production**: `npm run start`
- **Lint**: `npm run lint`

## Notes

- Project name suggests Quran-related functionality, but it's actually a generic Realm browser
- Uses modern Next.js App Router (not Pages Router)
- All API routes are POST requests (could consider GET for read operations)
- Database connections are opened/closed per request (no connection pooling)
- UI is fully responsive with mobile support
- Dark mode automatically follows system preference

