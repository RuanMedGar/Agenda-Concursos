import { Logger } from "@adviser/cement";
import { SuperThis } from "@fireproof/core-types-base";
import { TokenStrategie, ToCloudOpts, TokenAndClaims } from "@fireproof/core-types-protocols-cloud";
export declare class IframeStrategy implements TokenStrategie {
    hash(): string;
    fpIframeOverlay(): HTMLDivElement;
    nestedDiv(): HTMLDivElement;
    closeButton(): HTMLButtonElement;
    overlayIframe(src: string): HTMLIFrameElement;
    overlayDiv(deviceId: string, dashboardURI: string): HTMLDivElement;
    stop(): void;
    open(sthis: SuperThis, _logger: Logger, deviceId: string, opts: ToCloudOpts): void;
    tryToken(sthis: SuperThis, logger: Logger, opts: ToCloudOpts): Promise<TokenAndClaims | undefined>;
    waitForToken(sthis: SuperThis, logger: Logger, deviceId: string): Promise<TokenAndClaims | undefined>;
}
