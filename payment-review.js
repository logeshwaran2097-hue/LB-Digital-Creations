(() => {
  "use strict";
  const form=document.getElementById("review"), status=document.getElementById("status"), button=document.getElementById("continue");
  form.addEventListener("submit",async event=>{
    event.preventDefault();button.disabled=true;status.textContent="Checking test-only review access…";
    const username=document.getElementById("username"), password=document.getElementById("password");
    try {
      const res=await fetch("https://lbdc-razorpay-test.onrender.com/api/v1/website-checkout/reviewer",{
        method:"POST",headers:{"Content-Type":"application/json"},credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",
        body:JSON.stringify({username:username.value,password:password.value})
      });
      password.value="";
      if(!res.ok) throw new Error("Reviewer access is unavailable or the credentials are incorrect.");
      const reply=await res.json(), url=new URL(reply.website_url);
      if(url.origin!=="https://lbdigitalcreations.in"||url.pathname!=="/payment.html"||url.search||reply.mode!=="test"||
         new URLSearchParams(url.hash.slice(1)).get("mode")!=="test") throw new Error("Invalid test checkout handoff.");
      location.replace(url.href);
    }catch(e){status.textContent=e.message;button.disabled=false;}
    finally{password.value="";}
  });
})();
