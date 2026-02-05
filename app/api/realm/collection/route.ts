import { NextRequest, NextResponse } from "next/server";
import Realm from "realm";
import * as fs from "fs";
import * as path from "path";
import { Schema } from "@/app/quran-classes/quran-model";

const schemaPrimaryKey: Record<string, string | undefined> = Object.fromEntries(
  (Schema as any[]).map((s) => [s.name, (s as any).primaryKey])
);

function tryGetRealmObjectRef(value: any): { collection: string; id: any } | null {
  const coll = value?.constructor?.name as string | undefined;
  const pk = coll ? schemaPrimaryKey[coll] : undefined;
  if (!coll || !pk) return null;
  try {
    const id = (value as any)[pk];
    if (typeof id !== "undefined") return { collection: coll, id };
  } catch {}
  return null;
}

function serializeRealmValue(value: any, depth = 0, seen: WeakSet<object> = new WeakSet()): any {
  if (value === null || value === undefined) return value;
  const t = typeof value;
  if (t === "string" || t === "number" || t === "boolean") return value;
  if (value instanceof Date) return value.toISOString();

  // Limit depth to avoid huge payloads and cycles via back-links
  const MAX_DEPTH = 2;
  if (depth >= MAX_DEPTH) {
    if (Array.isArray(value)) return `[Array(${value.length})]`;
    const name = value?.constructor?.name || "Object";
    return `[${name}]`;
  }

  // Handle iterable Realm Lists/Results (but not strings which are already handled)
  if (Array.isArray(value) || (typeof value === "object" && typeof (value as any)[Symbol.iterator] === "function" && typeof (value as any).length === "number")) {
    try {
      const arr = Array.from(value as any);
      // If this is a list of Realm objects, return a reference list of primary keys
      const first = arr[0];
      const ref = depth > 0 ? tryGetRealmObjectRef(first) : null;
      if (ref) {
        const ids = arr
          .map((it) => tryGetRealmObjectRef(it))
          .filter(Boolean)
          .map((r) => (r as any).id);
        return { __refList: { collection: ref.collection, ids, count: ids.length } };
      }
      return arr.map((v) => serializeRealmValue(v, depth + 1, seen));
    } catch (_) {
      return "[List]";
    }
  }

  if (t === "object") {
    // Only collapse to reference for nested objects (never for top-level rows)
    if (depth > 0) {
      const objRef = tryGetRealmObjectRef(value);
      if (objRef) {
        const preview: Record<string, any> = {};
        // Best-effort preview of common display properties
        for (const k of [
          "number",
          "identifier",
          "humanReadableID",
          "title",
          "englishTitle",
          "arabicTitle",
          "hizbNumber",
          "hizbFraction",
          "isRight",
          "line",
          "verseID",
        ]) {
          try {
            if (typeof (value as any)[k] !== "undefined") preview[k] = (value as any)[k];
          } catch {}
        }
        return { __ref: objRef, __preview: preview };
      } else {
        // Provide a filter for objects without primary keys using available scalar/linked refs
        const coll = (value as any)?.constructor?.name as string | undefined;
        const whereParts: string[] = [];
        const args: any[] = [];
        const preferScalars = new Set(["line", "number", "identifier", "verseID", "hizbNumber", "hizbFraction", "isRight"]);
        for (const key of Object.keys(value as any)) {
          try {
            const v = (value as any)[key];
            const ref = tryGetRealmObjectRef(v);
            if (ref && schemaPrimaryKey[ref.collection]) {
              const pk = schemaPrimaryKey[ref.collection] as string;
              whereParts.push(`${key}.${pk} == $${args.length}`);
              args.push(ref.id);
              continue;
            }
            if (preferScalars.has(key) && (typeof v === "number" || typeof v === "string" || typeof v === "boolean")) {
              whereParts.push(`${key} == $${args.length}`);
              args.push(v);
            }
          } catch {}
        }
        const preview: Record<string, any> = {};
        for (const k of ["number", "identifier", "title", "englishTitle", "arabicTitle", "line"]) {
          try {
            if (typeof (value as any)[k] !== "undefined") preview[k] = (value as any)[k];
          } catch {}
        }
        if (coll && whereParts.length > 0) {
          return { __filter: { collection: coll, where: whereParts.join(" AND "), args }, __preview: preview };
        }
      }
    }
    if (seen.has(value)) return "[Circular]";
    seen.add(value);
    const out: any = {};
    for (const key of Object.keys(value)) {
      try {
        out[key] = serializeRealmValue((value as any)[key], depth + 1, seen);
      } catch {
        out[key] = "[Unserializable]";
      }
    }
    return out;
  }

  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return String(value);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({} as any));
    const inputPath = (body as any)?.path;
    const collection = (body as any)?.collection as string | undefined;
    const defaultPath = process.env.QURAN_REALM_PATH
      ? String(process.env.QURAN_REALM_PATH)
      : path.resolve(process.cwd(), "data/quran.realm");
    const dbPath = typeof inputPath === "string" && inputPath.trim().length > 0
      ? inputPath
      : defaultPath;

    if (!collection || typeof collection !== "string") {
      return NextResponse.json(
        { error: "Invalid collection name" },
        { status: 400 }
      );
    }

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

    // Materialize objects into plain JSON while Realm is open
    let objects: Realm.Results<any & Realm.Object> = realm.objects(collection);
    const ids = Array.isArray((body as any)?.ids) ? (body as any).ids : undefined;
    if (ids && ids.length > 0) {
      const pk = schemaPrimaryKey[collection];
      if (pk) {
        objects = objects.filtered(`${pk} IN $0`, ids);
      }
    }
    const where = typeof (body as any)?.where === "string" ? (body as any).where : undefined;
    const args = Array.isArray((body as any)?.args) ? (body as any).args : [];
    if (where) {
      // Apply additional filter with provided args
      objects = objects.filtered(where, ...args);
    }

    // Pagination
    const page = Number.isFinite((body as any)?.page) ? Number((body as any)?.page) : 1;
    const pageSize = Number.isFinite((body as any)?.pageSize) ? Number((body as any)?.pageSize) : 20;
    const total = objects.length;
    const start = Math.max(0, (page - 1) * pageSize);
    const end = Math.min(total, start + pageSize);

    const slice = Array.from(objects.slice(start, end));
    const plain = slice.map((obj: any) => serializeRealmValue(obj));

    // Augment computed fields for specific collections
    if (collection === "Chapter") {
      // Compute number of pages that contain verses from this chapter
      const pages = realm.objects("Page" as any);
      slice.forEach((chapterObj: any, idx: number) => {
        try {
          const id = (chapterObj as any)?.identifier;
          if (typeof id !== "undefined") {
            const count1441 = pages.filtered("ANY verses1441.chapter.identifier == $0", id).length;
            const count1405 = pages.filtered("ANY verses1405.chapter.identifier == $0", id).length;
            (plain[idx] as any).pagesCount1441 = count1441;
            (plain[idx] as any).pagesCount1405 = count1405;
          }
        } catch {}
      });
    }

    realm.close();

    return NextResponse.json({ data: plain, total });
  } catch (error) {
    console.error("Error loading collection data:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load collection data",
      },
      { status: 500 }
    );
  }
}
