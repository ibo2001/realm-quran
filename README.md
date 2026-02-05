# RealmQuran - Realm Database Browser

A Next.js application for browsing and exploring Realm databases locally.

## Features

- Connect to local Realm database files
- Browse all collections in the database
- View collection data in a table format
- Simple, clean UI with dark mode support

## Getting Started

### Prerequisites

- Node.js 18+ installed
- A Realm database file (`.realm` extension)

### Installation

The project is already set up with all dependencies. If you need to reinstall:

```bash
npm install
```

### Running the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. **Bundled Database (Recommended)**: Place your `quran.realm` file at `data/quran.realm` in the project root. On app load, the UI will automatically connect and display collections and data. You can override by entering a custom path if desired.

2. **Browse Collections**: Once connected, you'll see a list of all collections in the database with their item counts

3. **View Data**: Click on any collection to view its data in a table format

## Project Structure

```
realm-quran/
├── app/
│   ├── api/
│   │   └── realm/
│   │       ├── connect/route.ts    # API endpoint to connect to Realm DB
│   │       └── collection/route.ts # API endpoint to fetch collection data
│   ├── page.tsx                    # Main UI component
│   ├── layout.tsx                  # Root layout
│   └── globals.css                 # Global styles
├── data/
│   └── quran.realm                 # Place the database file here (not committed)
├── package.json
└── README.md
```

## Notes

- The Realm SDK is used in API routes (server-side) to access local database files
- Make sure you have read permissions for the Realm database file you want to browse
- The application uses an empty schema to read any Realm file, so it should work with most Realm databases
- The app will default to `data/quran.realm` if no path is provided

## Technologies Used

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS
- Realm SDK

## Development

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
