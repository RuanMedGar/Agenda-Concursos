import type { UseFPConfig, UseFireproof } from "./types.js";
import { Database } from "@fireproof/core-types-base";
export declare const FireproofCtx: UseFireproof;
export declare function useFireproof(name?: string | Database, config?: UseFPConfig): UseFireproof;
export type { AllDocsResult, ChangesResult, LiveQueryResult, UseAllDocs, UseChanges, UseDocument, UseDocumentResult, UseFireproof, UseLiveQuery, } from "./types.js";
