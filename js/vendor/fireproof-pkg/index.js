export * from "./react/index.js";
export * from "@fireproof/core-types-base";
export * from "@fireproof/core-base";
export * from "./iframe-strategy.js";
export * from "./redirect-strategy.js";
import { RedirectStrategy } from "./redirect-strategy.js";
import { defaultWebToCloudOpts, WebCtx } from "./react/use-attach.js";
import { toCloud as toCloudCore } from "@fireproof/core-gateways-cloud";
import { ensureSuperThis } from "@fireproof/core-runtime";
async function defaultChanged() {
    throw new Error("not ready");
}
const defaultRedirectStrategy = new RedirectStrategy();
export function toCloud(opts = {}) {
    const mergedEvents = {
        ...opts.events,
        hash: opts.events?.hash ?? (() => "1"),
        changed: opts.events?.changed ?? defaultChanged,
    };
    const sthis = opts.sthis ?? ensureSuperThis();
    const myOpts = {
        ...opts,
        sthis,
        events: mergedEvents,
        context: opts.context ?? sthis.ctx,
        strategy: opts.strategy ?? defaultRedirectStrategy,
        urls: opts.urls ?? {},
    };
    const webCtx = defaultWebToCloudOpts(myOpts);
    if (!opts.events) {
        myOpts.events.changed = async (token) => {
            if (token) {
                await webCtx.setToken(token);
            }
            else {
                // webCtx.resetToken();
            }
            if (opts.events?.changed && opts.events?.changed !== defaultChanged) {
                opts.events?.changed(token);
            }
        };
    }
    myOpts.context.set(WebCtx, webCtx);
    return toCloudCore(myOpts);
}
//# sourceMappingURL=index.js.map