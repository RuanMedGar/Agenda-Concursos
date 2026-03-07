export * from "./react/index.js";
export * from "@fireproof/core-types-base";
export * from "@fireproof/core-base";
export * from "./iframe-strategy.js";
export * from "./redirect-strategy.js";
import { AppContext } from "@adviser/cement";
import { ToCloudOptionalOpts, TokenStrategie, TokenAndClaimsEvents, ToCloudAttachable } from "@fireproof/core-types-protocols-cloud";
import { WebToCloudCtx } from "./react/types.js";
export type UseFpToCloudParam = Omit<Omit<Omit<ToCloudOptionalOpts, "strategy">, "context">, "events"> & Partial<WebToCloudCtx> & {
    readonly strategy?: TokenStrategie;
    readonly context?: AppContext;
    readonly events?: TokenAndClaimsEvents;
};
export declare function toCloud(opts?: UseFpToCloudParam): ToCloudAttachable;
