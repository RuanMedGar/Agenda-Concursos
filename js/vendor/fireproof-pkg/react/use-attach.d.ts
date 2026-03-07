import { AttachState as AttachHook, UseFPConfig, WebToCloudCtx } from "./types.js";
import { AppContext } from "@adviser/cement";
import { Database } from "@fireproof/core-types-base";
import { ToCloudOptionalOpts, TokenStrategie } from "@fireproof/core-types-protocols-cloud";
export declare const WebCtx = "webCtx";
export type ToCloudParam = Omit<ToCloudOptionalOpts, "strategy"> & Partial<WebToCloudCtx> & {
    readonly strategy?: TokenStrategie;
    readonly context?: AppContext;
};
export declare function defaultWebToCloudOpts(opts: ToCloudParam): WebToCloudCtx;
export declare function createAttach(database: Database, config: UseFPConfig): AttachHook;
