"use client";

import { useEffect, useMemo, useState } from "react";

interface CollectionInfo {
  name: string;
  count: number;
}

interface RealmData {
  collections: CollectionInfo[];
  error?: string;
}

export default function Home() {
  const [dbPath, setDbPath] = useState("");
  const [collections, setCollections] = useState<CollectionInfo[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<string | null>(
    null
  );
  const [collectionData, setCollectionData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [columnKeys, setColumnKeys] = useState<string[]>([]);
  const [columnWidths, setColumnWidths] = useState<number[]>([]);
  const [showSwift, setShowSwift] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);

  const MIN_COL_WIDTH = 120;
  const MAX_COL_WIDTH = 600;

  const visibleKeys = useMemo(() => columnKeys, [columnKeys]);
  const swiftSnippet = useMemo(() => {
    if (!selectedCollection) return "";
    const className = selectedCollection;
    let snippet = `let results = realm.objects(${className}.self)`;
    if (columnKeys.includes("number")) {
      snippet += `.sorted(byKeyPath: "number")`;
    }
    // Extra helpers when browsing chapters: count pages that contain the chapter
    if (className === "Chapter" && columnKeys.includes("identifier")) {
      const sampleId =
        typeof collectionData?.[0]?.identifier !== "undefined"
          ? String(collectionData?.[0]?.identifier)
          : "/* chapterId */ 1";
      snippet +=
        `\n\nlet chapterId = ${sampleId}\n` +
        `let pagesCount1441 = realm.objects(Page.self)\n` +
        `    .filter("ANY verses1441.chapter.identifier == %@", chapterId)\n` +
        `    .count\n` +
        `let pagesCount1405 = realm.objects(Page.self)\n` +
        `    .filter("ANY verses1405.chapter.identifier == %@", chapterId)\n` +
        `    .count`;
    }
    return snippet;
  }, [selectedCollection, columnKeys, collectionData]);
  const resultPreview = useMemo(() => {
    if (!selectedCollection) return "";
    const rows = collectionData || [];
    const preferred = [
      "number",
      "identifier",
      "title",
      "englishTitle",
      "arabicTitle",
    ];
    const display = preferred.filter((k) => columnKeys.includes(k)).slice(0, 3);
    const header = `Results<${selectedCollection}>: count=${rows.length}`;
    const lines = rows.slice(0, 20).map((row: any, i: number) => {
      const parts = display.map((k) => `${k}: ${JSON.stringify(row?.[k])}`);
      // Add helpful nested previews generically (chapter, page, part, quarter, section, verse, etc.)
      const previewOrder = [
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
      ];
      for (const key of Object.keys(row)) {
        const pv = row?.[key]?.__preview as Record<string, any> | undefined;
        if (!pv) continue;
        const selected = previewOrder.filter((k) => k in pv).slice(0, 2);
        if (selected.length > 0) {
          const label = `${key}.${selected
            .map((k) => `${k}: ${JSON.stringify(pv[k])}`)
            .join(", ")}`;
          parts.push(label);
        }
      }
      return `[${i}] ${parts.join(", ")}`;
    });
    return [header, ...lines].join("\n");
  }, [selectedCollection, collectionData, columnKeys]);

  const connectToDatabase = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/realm/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // If dbPath is empty, API will use bundled default (data/quran.realm)
        body: JSON.stringify(dbPath.trim() ? { path: dbPath } : {}),
      });

      const data: RealmData = await response.json();

      if (data.error) {
        setError(data.error);
        setCollections([]);
      } else {
        setCollections(data.collections);
        setError(null);
        // Auto-load first collection if available
        if (data.collections.length > 0) {
          await loadCollectionData(data.collections[0].name);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to connect to database"
      );
      setCollections([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCollectionData = async (
    collectionName: string,
    opts?: {
      ids?: (string | number)[];
      where?: string;
      args?: any[];
      page?: number;
      pageSize?: number;
    }
  ) => {
    setLoading(true);
    setError(null);
    setSelectedCollection(collectionName);

    try {
      const response = await fetch("/api/realm/collection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // If dbPath is empty, API will use bundled default (data/quran.realm)
        body: JSON.stringify(
          dbPath.trim()
            ? {
                path: dbPath,
                collection: collectionName,
                ids: opts?.ids,
                where: opts?.where,
                args: opts?.args,
                page: opts?.page ?? page,
                pageSize: opts?.pageSize ?? pageSize,
              }
            : {
                collection: collectionName,
                ids: opts?.ids,
                where: opts?.where,
                args: opts?.args,
                page: opts?.page ?? page,
                pageSize: opts?.pageSize ?? pageSize,
              }
        ),
      });

      const data = await response.json();

      if (data.error) {
        setError(data.error);
        setCollectionData([]);
      } else {
        const rows = data.data || [];
        setCollectionData(rows);
        setTotalCount(
          typeof data.total === "number" ? data.total : rows.length
        );
        const keys = rows.length > 0 ? Object.keys(rows[0]) : [];
        setColumnKeys(keys);
        const sample = rows.slice(0, 50);
        const estimated = keys.map((k) => {
          const headerLen = k.length;
          const maxLen = Math.max(
            headerLen,
            ...sample.map((r: any) => String(r?.[k] ?? "").length)
          );
          const px = Math.min(
            MAX_COL_WIDTH,
            Math.max(MIN_COL_WIDTH, maxLen * 8)
          );
          return px;
        });
        setColumnWidths(estimated);
        setError(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load collection data"
      );
      setCollectionData([]);
    } finally {
      setLoading(false);
    }
  };

  // Auto-connect on initial load using bundled default DB
  useEffect(() => {
    // Fire and forget; state handles loading indicators
    void connectToDatabase();
  }, []);

  useEffect(() => {
    if (selectedCollection) {
      void loadCollectionData(selectedCollection, { page, pageSize });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize]);
  const startResize = (index: number, startX: number) => {
    const startWidth = columnWidths[index] ?? MIN_COL_WIDTH;
    const onMove = (e: MouseEvent) => {
      const delta = e.clientX - startX;
      setColumnWidths((prev) => {
        const next = [...prev];
        const newWidth = Math.min(
          MAX_COL_WIDTH,
          Math.max(MIN_COL_WIDTH, startWidth + delta)
        );
        next[index] = newWidth;
        return next;
      });
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-6 lg:p-8">
      <div className="w-full mx-auto">
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-black dark:text-zinc-50 mb-2">
            RealmQuran Database Browser
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Browse and explore your local Realm database
          </p>
        </header>

        <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-lg p-4 lg:p-6 mb-6">
          <div className="flex gap-4 mb-4">
            <input
              type="text"
              value={dbPath}
              onChange={(e) => setDbPath(e.target.value)}
              placeholder="Enter Realm database file path (e.g., /path/to/database.realm)"
              className="flex-1 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={connectToDatabase}
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "Connecting..." : "Connect"}
            </button>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-red-800 dark:text-red-200">{error}</p>
            </div>
          )}
        </div>

        {collections.length > 0 && (
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-lg p-4 lg:p-6 w-full lg:w-80 shrink-0">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
                Collections ({collections.length})
              </h2>
              <div className="space-y-2">
                {collections.map((collection) => (
                  <button
                    key={collection.name}
                    onClick={() => loadCollectionData(collection.name)}
                    className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                      selectedCollection === collection.name
                        ? "bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100"
                        : "bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-black dark:text-zinc-50"
                    }`}
                  >
                    <div className="font-medium">{collection.name}</div>
                    <div className="text-sm text-zinc-600 dark:text-zinc-400">
                      {collection.count}{" "}
                      {collection.count === 1 ? "item" : "items"}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 bg-white dark:bg-zinc-900 rounded-lg shadow-lg p-4 lg:p-6 overflow-hidden">
              <div className="flex items-center justify-between mb-4 gap-3">
                <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
                  {selectedCollection
                    ? `Data: ${selectedCollection}`
                    : "Select a collection"}
                </h2>
                {selectedCollection && (
                  <button
                    onClick={() => setShowSwift((v) => !v)}
                    className="px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 text-sm text-black dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {showSwift
                      ? "Hide example & result"
                      : "Show example & result"}
                  </button>
                )}
              </div>
              {showSwift && swiftSnippet && (
                <div className="mb-4 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-sm overflow-x-auto">
                  <div className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                    Swift
                  </div>
                  <pre className="text-zinc-900 dark:text-zinc-100">
                    {`realm.objects(${selectedCollection}.self)${
                      columnKeys.includes("number")
                        ? `.sorted(byKeyPath: "number")`
                        : ""
                    }`}
                  </pre>
                  {resultPreview && (
                    <>
                      <div className="mt-4 mb-2 text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                        Result
                      </div>
                      <pre className="text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap">
                        {resultPreview}
                      </pre>
                    </>
                  )}
                </div>
              )}
              {loading && selectedCollection && (
                <div className="text-center py-8 text-zinc-600 dark:text-zinc-400">
                  Loading...
                </div>
              )}
              {collectionData.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm table-fixed">
                    {visibleKeys.length > 0 && (
                      <colgroup>
                        {visibleKeys.map((_, i) => (
                          <col
                            key={i}
                            style={{
                              width: columnWidths[i]
                                ? `${columnWidths[i]}px`
                                : undefined,
                            }}
                          />
                        ))}
                      </colgroup>
                    )}
                    <thead>
                      <tr className="border-b border-zinc-300 dark:border-zinc-700">
                        {visibleKeys.map((key, idx) => (
                          <th
                            key={key}
                            style={{
                              width: columnWidths[idx]
                                ? `${columnWidths[idx]}px`
                                : undefined,
                            }}
                            className="text-left px-3 py-2 font-semibold text-black dark:text-zinc-50 relative select-none group"
                          >
                            <div className="pr-2 whitespace-nowrap">{key}</div>
                            <span
                              onMouseDown={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                startResize(idx, e.clientX);
                              }}
                              className="absolute right-0 top-0 h-[calc(100%+8px)] -my-1 w-3 cursor-col-resize bg-transparent group-hover:bg-blue-500/40"
                              aria-hidden
                            />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {collectionData.map((item, idx) => (
                        <tr
                          key={idx}
                          className="border-b border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                        >
                          {visibleKeys.map((key) => {
                            const value = item[key];
                            const ref = value?.__ref as
                              | { collection: string; id: string | number }
                              | undefined;
                            const refList = value?.__refList as
                              | {
                                  collection: string;
                                  ids: (string | number)[];
                                  count?: number;
                                }
                              | undefined;
                            const filter = value?.__filter as
                              | {
                                  collection: string;
                                  where: string;
                                  args: any[];
                                }
                              | undefined;
                            return (
                              <td
                                key={key}
                                className="px-3 py-2 text-zinc-700 dark:text-zinc-300 align-top"
                              >
                                <div className="whitespace-pre-wrap wrap-break-word">
                                  {ref ? (
                                    <button
                                      className="text-blue-600 dark:text-blue-400 hover:underline"
                                      onClick={() => (
                                        setPage(1),
                                        loadCollectionData(ref.collection, {
                                          ids: [ref.id],
                                          page: 1,
                                          pageSize,
                                        })
                                      )}
                                    >
                                      {ref.collection} #{String(ref.id)}
                                    </button>
                                  ) : refList ? (
                                    <button
                                      className="text-blue-600 dark:text-blue-400 hover:underline"
                                      onClick={() => (
                                        setPage(1),
                                        loadCollectionData(refList.collection, {
                                          ids: refList.ids,
                                          page: 1,
                                          pageSize,
                                        })
                                      )}
                                    >
                                      {refList.collection} (
                                      {refList.count ?? refList.ids.length})
                                    </button>
                                  ) : filter ? (
                                    <button
                                      className="text-blue-600 dark:text-blue-400 hover:underline"
                                      onClick={() => (
                                        setPage(1),
                                        loadCollectionData(filter.collection, {
                                          where: filter.where,
                                          args: filter.args,
                                          page: 1,
                                          pageSize,
                                        })
                                      )}
                                    >
                                      {filter.collection} (open)
                                    </button>
                                  ) : typeof value === "object" ? (
                                    JSON.stringify(value)
                                  ) : (
                                    String(value ?? "")
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {selectedCollection && (
                <div className="flex items-center justify-between mt-3">
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    {totalCount > 0
                      ? `${Math.min(
                          (page - 1) * pageSize + 1,
                          totalCount
                        )}–${Math.min(
                          page * pageSize,
                          totalCount
                        )} of ${totalCount}`
                      : "0 of 0"}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className="px-2 py-1 text-sm rounded border border-zinc-300 dark:border-zinc-700 disabled:opacity-50"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1 || loading}
                    >
                      Prev
                    </button>
                    <button
                      className="px-2 py-1 text-sm rounded border border-zinc-300 dark:border-zinc-700 disabled:opacity-50"
                      onClick={() =>
                        setPage((p) => (p * pageSize >= totalCount ? p : p + 1))
                      }
                      disabled={page * pageSize >= totalCount || loading}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
              {!loading &&
                selectedCollection &&
                collectionData.length === 0 && (
                  <div className="text-center py-8 text-zinc-600 dark:text-zinc-400">
                    No data found in this collection
                  </div>
                )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
