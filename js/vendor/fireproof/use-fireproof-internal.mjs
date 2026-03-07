/* esm.sh - @fireproof/use-fireproof@0.24.12 */
export*from"./react/index.mjs";export*from"/@fireproof/core-types-base@0.24.12/es2022/core-types-base.mjs";export*from"/@fireproof/core-base@0.24.12/es2022/core-base.mjs";import{BuildURI as P}from"/@adviser/cement@~0.5.22?target=es2022";import{useEffect as J,useState as X}from"/react@~19.2.4?target=es2022";import{exception2Result as K,KeyedResolvOnce as f,ResolveOnce as T,URI as A}from"/@adviser/cement@~0.5.22?target=es2022";import{decodeJwt as R}from"/jose@~6.1.3/jwt/decode?target=es2022";import{ensureSuperThis as E,hashObjectSync as S}from"/@fireproof/core-runtime@0.24.12/es2022/core-runtime.mjs";import{getKeyBag as B}from"/@fireproof/core-keybag@0.24.12/es2022/core-keybag.mjs";import{hashForToCloudBase as O}from"/@fireproof/core-gateways-cloud@0.24.12/es2022/core-gateways-cloud.mjs";var l="webCtx",h=class n{onActions=new Set;dashboardURI;tokenApiURI;tokenParam;keyBag;sthis;dbId;opts;static hash(t){let e={};return n.prototype.setup.apply(e,[t]),S({dashboardURI:e.dashboardURI,tokenApiURI:e.tokenApiURI,tokenParam:e.tokenParam,...e.keyBag?{keyBag:e.keyBag.hash()}:{},...e.opts?{opts:O(e.opts)}:{}})}setup(t){this.dashboardURI=t.dashboardURI??"https://dev.connect.fireproof.direct/fp/cloud/api/token",t.tokenApiURI?this.tokenApiURI=t.tokenApiURI:this.tokenApiURI=A.from(this.dashboardURI).build().pathname("/api").toString(),this.tokenParam=t.tokenParam??"fpToken",this.sthis=t.sthis??E(),this.keyBag=t.keyBag,this.opts=t}constructor(t){this.setup(t)}async ready(t){this.dbId=t.ledger.refId(),this.keyBag=this.keyBag??await B(this.sthis)}async onAction(t){for(let e of this.onActions.values())e(t)}onTokenChange(t){if(this.opts.onTokenChange)return this.opts.onTokenChange(t);this.onActions.add(t);let e=this._tokenAndClaims.value;return e&&t(e),()=>{this.onActions.delete(t)}}_tokenAndClaims=new T;async token(){if(this.opts.token)return this.opts.token();let t=await this._tokenAndClaims.once(async()=>{let e=await this.keyBag?.getJwt(`${this.dbId}/urlToken`);if(!e||e.Err())return;let o=e.Ok().jwt,i=R(o);return{token:o,claims:i}});return t&&this.onAction(t),t}async resetToken(){if(this.opts.resetToken)return this.opts.resetToken();this._tokenAndClaims.reset(),await this.keyBag?.delete(`${this.dbId}/urlToken`),this.onAction()}async setToken(t){if(this.opts.setToken)return this.opts.setToken(t);(await this.token())?.token!==t.token&&(this._tokenAndClaims.reset(),this._tokenAndClaims.once(()=>t),await this.keyBag?.setJwt(`${this.dbId}/urlToken`,t.token),this.onAction(t))}},U=new f;function m(n){return U.get(h.hash(n)).once(()=>new h(n))}var Z=new f;var g=class{hash(){return"IframeStrategy: this is not a advance"}fpIframeOverlay(){let t=document.createElement("div");return t.id="fpIframeOverlay",t.style.position="fixed",t.style.top="0",t.style.left="0",t.style.width="100%",t.style.height="100%",t.style.backgroundColor="rgba(0, 0, 0, 0.5)",t.style.zIndex="9999",t.style.justifyContent="center",t.style.alignItems="center",t.style.color="black",t.style.overflow="hidden",t}nestedDiv(){let t=document.createElement("div");return t.style.backgroundColor="#444",t.style.padding="5px",t.style.borderRadius="10px",t.style.color="block",t.style.width="100%",t.style.height="100%",t}closeButton(){let t=document.createElement("button");return t.innerText="Close",t.style.position="absolute",t.style.top="10px",t.style.right="10px",t.style.padding="10px 15px",t.style.backgroundColor="#f0f0f0",t.style.border="1px solid #ccc",t.style.cursor="pointer",t.style.zIndex="10000",t.onclick=()=>{console.log("close")},t}overlayIframe(t){let e=document.createElement("iframe");return e.src=t,e.style.width="100%",e.style.height="100%",e.style.border="none",e.style.zIndex="9999",e}overlayDiv(t,e){let r=this.nestedDiv();r.appendChild(this.closeButton()),r.appendChild(this.overlayIframe(P.from(e).setParam("deviceId",t).toString()));let o=this.fpIframeOverlay();return o.appendChild(r),o}stop(){}open(t,e,r,o){let i=o.context.get(l);document.body.appendChild(this.overlayDiv(r,i.dashboardURI))}async tryToken(t,e,r){return r.context.get(l).token()}async waitForToken(t,e,r){return new Promise(()=>{})}};import{BuildURI as H,Lazy as W}from"/@adviser/cement@~0.5.22?target=es2022";import{decodeJwt as _}from"/jose@~6.1.3?target=es2022";import k from"/dompurify@~3.3.1?target=es2022";import{Api as F}from"/@fireproof/core-protocols-dashboard@0.24.12/es2022/core-protocols-dashboard.mjs";import{hashObjectSync as z}from"/@fireproof/core-runtime@0.24.12/es2022/core-runtime.mjs";function D(n){return`
    <div class="fpOverlayContent">
      <div class="fpCloseButton">&times;</div>
      Fireproof Dashboard
      Sign in to Fireproof Dashboard
      <a href="${n}" target="_blank">Redirect to Fireproof</a>
    </div>
  `}var M=`
.fpContainer {
  position: relative; /* Needed for absolute positioning of the overlay */
}

.fpOverlay {
  display: none; /* Initially hidden */
  position: fixed; /* Covers the whole viewport */
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5); /* Semi-transparent background */
  z-index: 1; /* Ensure it's on top of other content */
}

.fpOverlayContent {
  position: absolute;
  // width: calc(100vw - 50px);
  // height: calc(100vh - 50px);
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%); /* Center the content */
  // transform: translate(0%, 0%); /* Center the content */
  background-color: white;
  color: black;
  // margin: 10px;
  padding: 20px;
  border-radius: 5px;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);
}

.fpCloseButton {
  position: absolute;
  top: 10px;
  right: 15px;
  font-size: 20px;
  cursor: pointer;
}
`,p=class{resultId;overlayNode;waitState="stopped";overlayCss;overlayHtml;constructor(t={}){this.overlayCss=t.overlayCss??M,this.overlayHtml=t.overlayHtml??D}hash=W(()=>z({overlayCss:this.overlayCss,overlayHtml:this.overlayHtml("X").toString()}));open(t,e,r,o){let i=o.context.get(l);e.Debug().Url(i.dashboardURI).Msg("open redirect"),this.resultId=t.nextId().str;let a=H.from(i.dashboardURI).setParam("back_url",window.location.href).setParam("result_id",this.resultId).setParam("local_ledger_name",r);o.ledger&&a.setParam("ledger",o.ledger),o.tenant&&a.setParam("tenant",o.tenant);let s=document.body.querySelector("#fpOverlay");if(!s){let y=document.createElement("style");y.innerHTML=k.sanitize(this.overlayCss),document.head.appendChild(y),s=document.createElement("div"),s.id="fpOverlay",s.className="fpOverlay",s.innerHTML=k.sanitize(this.overlayHtml(a.toString())),document.body.appendChild(s),s.querySelector(".fpCloseButton")?.addEventListener("click",()=>{s&&(s.style.display==="block"?(s.style.display="none",this.stop()):s.style.display="block")})}s.style.display="block",this.overlayNode=s;let c=800,d=600,u=window.screenX||window.screenLeft,v=window.screenY||window.screenTop,x=window.outerWidth,C=window.outerHeight,b=u+x/2-c/2,I=v+C/2-d/2;window.open(a.asURL(),"Fireproof Login",`left=${b},top=${I},width=${c},height=${d},scrollbars=yes,resizable=yes,popup=yes`)}currentToken;waiting;stop(){this.waiting&&(clearTimeout(this.waiting),this.waiting=void 0),this.waitState="stopped"}async tryToken(t,e,r){if(!this.currentToken){let o=r.context.get(l);this.currentToken=await o.token()}return this.currentToken}async getTokenAndClaimsByResultId(t,e,r,o,i,a=0){if(!r)return t.Error().Msg("No resultId");if(this.waitState!=="started")return;if(a*o.intervalSec>o.tokenWaitTimeSec){t.Error().Uint64("attempts",a).Msg("Token polling timed out"),this.stop();return}let s=await e.waitForToken({resultId:r},t);if(s.isErr())return t.Error().Err(s).Msg("Error fetching token").ResultError();let c=s.unwrap();if(c.status==="found"&&c.token){let d=c.token,u=_(d);this.overlayNode?.style.setProperty("display","none"),i({token:d,claims:u});return}this.waiting=setTimeout(()=>this.getTokenAndClaimsByResultId(t,e,r,o,i),o.intervalSec)}async waitForToken(t,e,r,o){if(!this.resultId)throw new Error("waitForToken not working on redirect strategy");let i=o.context.get(l),a=new F(i.tokenApiURI);return this.waitState="started",new Promise(s=>{this.getTokenAndClaimsByResultId(e,a,this.resultId,o,c=>{this.currentToken=c,s(c)})})}};import{toCloud as N}from"/@fireproof/core-gateways-cloud@0.24.12/es2022/core-gateways-cloud.mjs";import{ensureSuperThis as $}from"/@fireproof/core-runtime@0.24.12/es2022/core-runtime.mjs";async function w(){throw new Error("not ready")}var L=new p;function ft(n={}){let t={...n.events,hash:n.events?.hash??(()=>"1"),changed:n.events?.changed??w},e=n.sthis??$(),r={...n,sthis:e,events:t,context:n.context??e.ctx,strategy:n.strategy??L,urls:n.urls??{}},o=m(r);return n.events||(r.events.changed=async i=>{i&&await o.setToken(i),n.events?.changed&&n.events?.changed!==w&&n.events?.changed(i)}),r.context.set(l,o),N(r)}export{g as IframeStrategy,p as RedirectStrategy,ft as toCloud};
//# sourceMappingURL=use-fireproof.mjs.map