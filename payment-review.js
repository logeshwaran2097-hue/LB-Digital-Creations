(() => {
  "use strict";
  const endpoint = "https://lbdc-razorpay-test.onrender.com/api/v1/website-checkout/demo/";
  const pay = document.getElementById("pay"), status = document.getElementById("status"), title = document.getElementById("title");
  let busy = false, token = null, c = null;
  async function api(action, payload) {
    const res = await fetch(endpoint + action, {method:"POST", headers:{"Content-Type":"application/json"},
      credentials:"omit", cache:"no-store", referrerPolicy:"no-referrer", body:JSON.stringify(payload)});
    if (res.status === 429) throw new Error("Test checkout limit reached. Try again later.");
    if (!res.ok) throw new Error("Sandbox temporarily unavailable. No real payment was processed.");
    return res.json();
  }
  function loadCheckout() {
    if (typeof window.Razorpay === "function") return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.referrerPolicy = "no-referrer";
      script.onload = ()=>typeof window.Razorpay==="function" ? resolve() : reject(new Error("Razorpay did not load."));
      script.onerror = ()=>reject(new Error("Razorpay did not load."));
      document.head.appendChild(script);
    });
  }
  pay.addEventListener("click", async ()=>{
    if(busy) return;
    busy=true; pay.disabled=true; status.textContent="Preparing secure test checkout…";
    try {
      if (!token) {
        const result = await api("create", {});
        c = result.checkout;
        if (!c || c.mode!=="test" || c.currency!=="INR" || c.amount_paise!==500 ||
            !/^rzp_test_[A-Za-z0-9]+$/.test(c.key_id||"") || !/^order_[A-Za-z0-9]+$/.test(c.order_id||"") ||
            typeof result.token!=="string" || !/^[A-Za-z0-9_=-]{40,3000}$/.test(result.token)) {
          c=null; throw new Error("Test checkout details did not match.");
        }
        token=result.token;
      }
      await loadCheckout();
      const modal = new window.Razorpay({
        key:c.key_id,order_id:c.order_id,amount:500,currency:"INR",name:"LB Digital Creations",
        description:"Website checkout • TEST only",theme:{color:"#b99a65"},retry:{enabled:false},
        handler:async r=>{
          pay.disabled=true; status.textContent="Verifying sandbox payment…";
          try {
            if(r.razorpay_order_id!==c.order_id) throw new Error("Checkout mismatch.");
            const v=await api("verify",{token,razorpay_order_id:r.razorpay_order_id,
              razorpay_payment_id:r.razorpay_payment_id,razorpay_signature:r.razorpay_signature});
            if(v.verified===true && v.mode==="test" && v.status==="captured" && v.amount_paise===500){
              title.textContent="Test payment verified";
              status.textContent="Razorpay confirmed the sandbox capture. No real money was collected and no actual booking was changed.";
            } else status.textContent="Test capture is awaiting verification. Do not submit a second payment.";
          } catch (_) {status.textContent="Test payment verification could not be confirmed. Do not retry this attempt.";}
          finally{token=null;pay.hidden=true;busy=false;}
        },
        modal:{ondismiss:()=>{busy=false;pay.disabled=false;status.textContent="Test checkout closed. You may reopen the same test attempt.";}}
      });
      modal.on("payment.failed",()=>{busy=false;pay.disabled=false;status.textContent="Test payment failed. You may reopen the same test attempt.";});
      modal.open();
    } catch(e){busy=false;pay.disabled=false;status.textContent=e.message;}
  });
})();
