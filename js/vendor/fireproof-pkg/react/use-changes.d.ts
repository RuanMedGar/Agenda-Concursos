import type { ChangesOptions, ClockHead, Database } from "@fireproof/core-types-base";
import type { ChangesResult } from "./types.js";
export declare function createUseChanges(database: Database): <T extends {}>(since?: ClockHead, opts?: ChangesOptions) => ChangesResult<T>;
