(() => {
  "use strict";
  const ORIGINS = Object.freeze({
    test: "https://lbdc-razorpay-test.onrender.com/api/v1",
    // The current preview service rejects live checkout. Use the verified
    // dedicated live API origin only after Razorpay approval and provisioning.
    live: "https://lbdc-api-production-preview.onrender.com/api/v1"
  });
  const fragment = new URLSearchParams(location.hash.slice(1));
  const mode = fragment.get("mode");
  let token = fragment.get("token");
  // Remove the capability before loading any external checkout script.
  history.replaceState(null, "", location.pathname);
  const privatePage = document.getElementById("private-checkout");
  const status = document.getElementById("status");
  const title = document.getElementById("title");
  const pay = document.getElementById("pay");
  const amount = document.getElementById("amount");
  let busy = false, scriptLoaded = false, reviewed = null;
  const text = (message) => { status.textContent = message; };
  const api = async (path, payload = {}) => {
    const result = await fetch(ORIGINS[mode] + "/website-checkout/" + path, {
      method:"POST", headers:{"Content-Type":"application/json"},
      credentials:"omit", cache:"no-store", referrerPolicy:"no-referrer",
      body:JSON.stringify({token,...payload})
    });
    if (!result.ok) throw new Error("Checkout is unavailable or has changed. Return to the app and review your order. Do not pay again if already debited.");
    return result.json();
  };
  const verified = () => {
    title.textContent = mode === "test" ? "Test payment verified" : "Payment verified";
    text("Return to the LBDC app and refresh the order. Your receipt is available when the server confirms eligibility.");
    pay.hidden = true; pay.disabled = true; token = null;
  };
  function format(paise) {
    if (!Number.isSafeInteger(paise) || paise < 100) throw new Error("Invalid payment amount.");
    return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(paise/100);
  }
  function loadRazorpay() {
    if (scriptLoaded && typeof window.Razorpay === "function") return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="https://checkout.razorpay.com/v1/checkout.js";
      script.referrerPolicy="no-referrer";
      script.onload=()=>{scriptLoaded=typeof window.Razorpay==="function";scriptLoaded?resolve():reject(new Error("Checkout unavailable."));};
      script.onerror=()=>reject(new Error("Checkout unavailable."));
      document.head.appendChild(script);
    });
  }
  pay.addEventListener("click", async () => {
    if (busy || !reviewed || !token) return;
    busy=true; pay.disabled=true; text("Preparing your payment securely…");
    try {
      const result=await api("create");
      if (result.verified===true) {verified();return;}
      const c=result.checkout;
      if (!c || c.mode!==mode || c.currency!=="INR" || c.amount_paise!==reviewed.amount_paise ||
        typeof c.order_id!=="string" || !/^order_[a-zA-Z0-9]+$/.test(c.order_id) ||
        typeof c.key_id!=="string" || !c.key_id.startsWith(mode==="live"?"rzp_live_":"rzp_test_"))
        throw new Error("Checkout details did not match the approved amount. Return to the app.");
      await loadRazorpay();
      const checkout=new window.Razorpay({
        key:c.key_id,order_id:c.order_id,amount:c.amount_paise,currency:"INR",name:"LB Digital Creations",
        description:c.description,theme:{color:"#b99a65"},retry:{enabled:false},
        handler:async response=>{
          pay.disabled=true;text("Verifying payment with our server…");
          try {
            if(response.razorpay_order_id!==c.order_id) throw new Error("Checkout mismatch.");
            const verification=await api("verify",{
              razorpay_order_id:response.razorpay_order_id,razorpay_payment_id:response.razorpay_payment_id,
              razorpay_signature:response.razorpay_signature
            });
            if(verification.verified===true) verified();
            else text("Payment is awaiting verification. Return to your app and refresh. Do not pay twice.");
          } catch (_) {text("Could not confirm payment. If debited, do not retry. Return to the app and check your order.");}
          finally{busy=false;pay.hidden=true;}
        },
        modal:{ondismiss:()=>{busy=false;pay.disabled=true;text("Checkout closed. Refresh the order in the app before retrying.");}}
      });
      checkout.on("payment.failed",()=>{busy=false;pay.disabled=true;text("Payment was not confirmed. Return to the app and check status before retrying.");});
      checkout.open();
    } catch (e) {busy=false; pay.disabled=true; text(e.message);}
  });

  async function init() {
    if (!Object.hasOwn(ORIGINS,mode) || !token || !/^[A-Za-z0-9_=-]{40,3000}$/.test(token)) {
      location.replace("/"); return;
    }
    document.getElementById("mode").textContent=mode==="test"?"TEST MODE — NO REAL MONEY":"LIVE PAYMENT";
    try {
      reviewed=await api("details");
      if(reviewed.mode!==mode || reviewed.currency!=="INR") throw new Error("Checkout mode mismatch.");
      amount.textContent=format(reviewed.amount_paise);amount.hidden=false;privatePage.hidden=false;
      document.getElementById("description").textContent="You are paying the amount approved for your order.";
      if (reviewed.verified===true) {verified();return;}
      text(mode==="test"?"This is a sandbox checkout. No real money is collected.":"Review the amount before continuing.");
      pay.textContent=mode==="test"?"Continue to test checkout":"Pay on Razorpay";
      pay.hidden=false;pay.disabled=false;
    } catch (e) {location.replace("/");}
  }
  init();
})();
