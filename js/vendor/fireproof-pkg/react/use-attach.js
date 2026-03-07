import { useEffect, useState } from "react";
import { exception2Result, KeyedResolvOnce, ResolveOnce, URI } from "@adviser/cement";
import { decodeJwt } from "jose/jwt/decode";
import { ensureSuperThis, hashObjectSync } from "@fireproof/core-runtime";
import { getKeyBag } from "@fireproof/core-keybag";
import { hashForToCloudBase } from "@fireproof/core-gateways-cloud";
export const WebCtx = "webCtx";
class WebCtxImpl {
    onActions = new Set();
    dashboardURI;
    tokenApiURI;
    tokenParam;
    keyBag;
    sthis;
    dbId;
    opts;
    static hash(opts) {
        const my = {};
        WebCtxImpl.prototype.setup.apply(my, [opts]);
        return hashObjectSync({
            dashboardURI: my.dashboardURI,
            tokenApiURI: my.tokenApiURI,
            tokenParam: my.tokenParam,
            ...(my.keyBag ? { keyBag: my.keyBag.hash() } : {}),
            ...(my.opts ? { opts: hashForToCloudBase(my.opts) } : {}),
        });
    }
    setup(opts) {
        this.dashboardURI = opts.dashboardURI ?? "https://dev.connect.fireproof.direct/fp/cloud/api/token";
        if (!opts.tokenApiURI) {
            this.tokenApiURI = URI.from(this.dashboardURI).build().pathname("/api").toString();
        }
        else {
            this.tokenApiURI = opts.tokenApiURI;
        }
        this.tokenParam = opts.tokenParam ?? "fpToken";
        this.sthis = opts.sthis ?? ensureSuperThis();
        this.keyBag = opts.keyBag;
        this.opts = opts;
    }
    constructor(opts) {
        this.setup(opts);
    }
    async ready(db) {
        this.dbId = db.ledger.refId();
        this.keyBag = this.keyBag ?? (await getKeyBag(this.sthis));
    }
    async onAction(token) {
        for (const action of this.onActions.values()) {
            action(token);
        }
    }
    onTokenChange(on) {
        if (this.opts.onTokenChange) {
            return this.opts.onTokenChange(on);
        }
        this.onActions.add(on);
        const tc = this._tokenAndClaims.value;
        if (tc) {
            on(tc);
        }
        return () => {
            this.onActions.delete(on);
        };
    }
    _tokenAndClaims = new ResolveOnce();
    async token() {
        if (this.opts.token) {
            return this.opts.token();
        }
        const tc = await this._tokenAndClaims.once(async () => {
            const ret = await this.keyBag?.getJwt(`${this.dbId}/urlToken`);
            if (!ret || ret.Err()) {
                return;
            }
            const key = ret.Ok();
            const token = key.jwt;
            const claims = decodeJwt(token);
            return {
                token,
                claims,
            };
        });
        if (tc) {
            this.onAction(tc);
        }
        return tc;
    }
    async resetToken() {
        if (this.opts.resetToken) {
            return this.opts.resetToken();
        }
        this._tokenAndClaims.reset();
        await this.keyBag?.delete(`${this.dbId}/urlToken`);
        this.onAction();
    }
    async setToken(token) {
        if (this.opts.setToken) {
            return this.opts.setToken(token);
        }
        const oldToken = await this.token();
        if (oldToken?.token !== token.token) {
            this._tokenAndClaims.reset();
            this._tokenAndClaims.once(() => token);
            await this.keyBag?.setJwt(`${this.dbId}/urlToken`, token.token);
            this.onAction(token);
        }
    }
}
const webCtxs = new KeyedResolvOnce();
export function defaultWebToCloudOpts(opts) {
    return webCtxs.get(WebCtxImpl.hash(opts)).once(() => {
        return new WebCtxImpl(opts);
    });
}
const initialCtx = {
    tokenAndClaims: { state: "initial" },
};
const prepareWebctxs = new KeyedResolvOnce();
export function createAttach(database, config) {
    const [attachState, setAttachState] = useState({ state: "initial", ctx: initialCtx });
    useEffect(() => {
        if (!config.attach) {
            return;
        }
        prepareWebctxs.get(database.ledger.refId() + config.attach.configHash(database.ledger)).once(() => {
            if (config.attach && attachState.state === "initial") {
                setAttachState((prev) => ({ ...prev, state: "attaching" }));
                async function prepareWebctx(attachable) {
                    const webCtx = attachable.opts.context.get(WebCtx);
                    if (!webCtx) {
                        throw database.logger.Error().Msg("WebCtx not found").AsError();
                    }
                    await webCtx.ready(database);
                    webCtx.onTokenChange((token) => {
                        if (!token) {
                            setAttachState((prev) => ({ ...prev, state: "initial", ctx: initialCtx }));
                            return;
                        }
                        setAttachState((prev) => ({
                            ...prev,
                            ctx: {
                                ...prev.ctx,
                                tokenAndClaims: {
                                    state: "ready",
                                    tokenAndClaims: token,
                                    reset: () => {
                                        webCtx.resetToken().then(() => setAttachState((prev) => ({
                                            ...prev,
                                            state: "initial",
                                            ctx: initialCtx,
                                        })));
                                    },
                                },
                            },
                        }));
                    });
                    const rAttached = await exception2Result(async () => {
                        const ret = await database.attach(attachable);
                        return ret;
                    });
                    if (rAttached.isErr()) {
                        database.logger.Error().Err(rAttached).Msg("attach error");
                        setAttachState((prev) => ({ ...prev, state: "error", error: rAttached.Err() }));
                    }
                    else {
                        const attached = rAttached.Ok();
                        setAttachState((prev) => ({
                            ...prev,
                            state: "attached",
                            attached,
                        }));
                    }
                }
                prepareWebctx(config.attach);
            }
        });
    }, [database, config.attach, attachState.state]);
    return attachState;
}
//# sourceMappingURL=use-attach.js.map