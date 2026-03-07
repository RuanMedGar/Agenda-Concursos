import type { DocFragment, IndexKeyType, FPIndexRow, MapFn, Database } from "@fireproof/core-types-base";
import type { LiveQueryResult } from "./types.js";
export declare function createUseLiveQuery(database: Database): <T extends {}, K extends IndexKeyType = string, R extends DocFragment = T>(mapFn: string | MapFn<T>, query?: {}, initialRows?: FPIndexRow<K, T, R>[]) => LiveQueryResult<T, K, R>;
