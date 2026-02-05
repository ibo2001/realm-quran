import { NextRequest, NextResponse } from "next/server";
import Realm from "realm";
import * as fs from "fs";
import * as path from "path";
import { Schema } from "@/app/quran-classes/quran-model";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({} as any));
    const inputPath = (body as any)?.path;
    const defaultPath = process.env.QURAN_REALM_PATH
      ? String(process.env.QURAN_REALM_PATH)
      : path.resolve(process.cwd(), "data/quran.realm");
    const dbPath = typeof inputPath === "string" && inputPath.trim().length > 0
      ? inputPath
      : defaultPath;

    // Check if file exists
    if (!fs.existsSync(dbPath)) {
      return NextResponse.json(
        { error: `Database file not found: ${dbPath}` },
        { status: 404 }
      );
    }

    // Open Realm database
    const config: Realm.Configuration = {
      path: dbPath,
      schema: Schema as unknown as Realm.ObjectSchema[],
    };

    const realm = await Realm.open(config);
    const schema = realm.schema;

    // Get collection information
    const collections = schema.map((schemaObject) => {
      const objects = realm.objects(schemaObject.name);
      return {
        name: schemaObject.name,
        count: objects.length,
      };
    });

    realm.close();

    return NextResponse.json({ collections });
  } catch (error) {
    console.error("Error connecting to Realm database:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to connect to Realm database",
      },
      { status: 500 }
    );
  }
}
