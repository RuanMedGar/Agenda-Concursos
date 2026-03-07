import type { Database } from "@fireproof/core-types-base";
import type { UseDocumentInitialDocOrFn, UseDocumentResult } from "./types.js";
export declare function createUseDocument(database: Database): <T extends {}>(initialDocOrFn?: UseDocumentInitialDocOrFn<T> | undefined) => UseDocumentResult<T>;
