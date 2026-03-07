import { Logger } from "@adviser/cement";
import { SuperThis } from "@fireproof/core-types-base";
import { ToCloudOpts, TokenAndClaims, TokenStrategie } from "@fireproof/core-types-protocols-cloud";
import { Api } from "@fireproof/core-protocols-dashboard";
interface RedirectStrategyOpts {
    readonly overlayCss: string;
    readonly overlayHtml?: (redirectLink: string) => string;
}
export declare class RedirectStrategy implements TokenStrategie {
    resultId?: string;
    overlayNode?: HTMLDivElement;
    waitState: "started" | "stopped";
    readonly overlayCss: string;
    readonly overlayHtml: (redirectLink: string) => string;
    constructor(opts?: Partial<RedirectStrategyOpts>);
    readonly hash: () => string;
    open(sthis: SuperThis, logger: Logger, deviceId: string, opts: ToCloudOpts): void;
    private currentToken?;
    waiting?: ReturnType<typeof setTimeout>;
    stop(): void;
    tryToken(sthis: SuperThis, logger: Logger, opts: ToCloudOpts): Promise<TokenAndClaims | undefined>;
    getTokenAndClaimsByResultId(logger: Logger, dashApi: Api, resultId: undefined | string, opts: ToCloudOpts, resolve: (value: TokenAndClaims) => void, attempts?: number): Promise<import("@adviser/cement").AsError | import("@adviser/cement").Result<unknown, Error> | undefined>;
    waitForToken(sthis: SuperThis, logger: Logger, deviceId: string, opts: ToCloudOpts): Promise<TokenAndClaims | undefined>;
}
export {};
