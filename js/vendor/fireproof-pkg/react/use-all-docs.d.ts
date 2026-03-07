import type { AllDocsQueryOpts, Database } from "@fireproof/core-types-base";
import type { AllDocsResult } from "./types.js";
export declare function createUseAllDocs(database: Database): <T extends {}>(query?: Partial<AllDocsQueryOpts>) => AllDocsResult<T>;
