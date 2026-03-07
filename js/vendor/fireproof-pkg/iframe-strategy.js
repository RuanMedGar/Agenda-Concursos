import { BuildURI } from "@adviser/cement";
import { WebCtx } from "./react/use-attach.js";
export class IframeStrategy {
    hash() {
        return "IframeStrategy: this is not a advance";
    }
    fpIframeOverlay() {
        const div = document.createElement("div");
        div.id = "fpIframeOverlay";
        div.style.position = "fixed";
        div.style.top = "0";
        div.style.left = "0";
        div.style.width = "100%";
        div.style.height = "100%";
        div.style.backgroundColor = "rgba(0, 0, 0, 0.5)";
        div.style.zIndex = "9999";
        div.style.justifyContent = "center";
        div.style.alignItems = "center";
        div.style.color = "black";
        div.style.overflow = "hidden";
        return div;
    }
    nestedDiv() {
        const div = document.createElement("div");
        div.style.backgroundColor = "#444";
        div.style.padding = "5px";
        div.style.borderRadius = "10px";
        div.style.color = "block";
        div.style.width = "100%";
        div.style.height = "100%";
        return div;
    }
    closeButton() {
        const button = document.createElement("button");
        button.innerText = "Close";
        button.style.position = "absolute";
        button.style.top = "10px";
        button.style.right = "10px";
        button.style.padding = "10px 15px";
        button.style.backgroundColor = "#f0f0f0";
        button.style.border = "1px solid #ccc";
        button.style.cursor = "pointer";
        button.style.zIndex = "10000";
        button.onclick = () => {
            console.log("close");
        };
        return button;
    }
    overlayIframe(src) {
        const iframe = document.createElement("iframe");
        iframe.src = src;
        iframe.style.width = "100%";
        iframe.style.height = "100%";
        iframe.style.border = "none";
        iframe.style.zIndex = "9999";
        return iframe;
    }
    overlayDiv(deviceId, dashboardURI) {
        const nestedDiv = this.nestedDiv();
        nestedDiv.appendChild(this.closeButton());
        nestedDiv.appendChild(this.overlayIframe(BuildURI.from(dashboardURI).setParam("deviceId", deviceId).toString()));
        const ret = this.fpIframeOverlay();
        ret.appendChild(nestedDiv);
        return ret;
    }
    stop() {
        return;
    }
    open(sthis, _logger, deviceId, opts) {
        const redirectCtx = opts.context.get(WebCtx);
        document.body.appendChild(this.overlayDiv(deviceId, redirectCtx.dashboardURI));
    }
    async tryToken(sthis, logger, opts) {
        const redirectCtx = opts.context.get(WebCtx);
        return redirectCtx.token();
    }
    async waitForToken(sthis, logger, deviceId) {
        return new Promise(() => {
        });
    }
}
//# sourceMappingURL=iframe-strategy.js.map