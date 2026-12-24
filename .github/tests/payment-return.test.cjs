const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../payment.js'),'utf8');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function fixture({optIn=true,android=true,mode='live',valid=true,verify='yes',createError=false,alreadyPaid=false}={}){
 const elements=new Map(), navigations=[], timers=[], calls=[];
 let options, failure;
 function element(id){if(!elements.has(id)) elements.set(id,{textContent:'',hidden:true,disabled:true,addEventListener(_,fn){this.click=fn;}});return elements.get(id);}
 const location={hash:valid?'#mode='+mode+'&token='+'a'.repeat(80)+(optIn?'&return=android':''):'',pathname:'/payment.html',replace(url){navigations.push(url);},assign(url){navigations.push(url);}};
 const key=mode==='live'?'rzp_live_fake':'rzp_test_fake';
 const ctx={navigator:{userAgent:android?'Android Chrome':'Desktop'},URLSearchParams,Intl,location,history:{replaceState(){location.hash='';}},document:{hidden:false,getElementById:element,createElement(){return{};},head:{appendChild(script){script.onload();}}},setTimeout(fn){timers.push(fn);},fetch:async(url,req)=>{const action=url.split('/').at(-1);calls.push({action,body:JSON.parse(req.body)});let body;if(action==='details')body={mode,currency:'INR',amount_paise:100,verified:alreadyPaid};else if(action==='create'){if(createError)return {ok:false};body={checkout:{mode,currency:'INR',amount_paise:100,order_id:'order_FAKE',key_id:key,description:'Mock'}};}else{if(verify==='error')return {ok:false};body={verified:verify==='yes'};}return{ok:true,json:async()=>body};}};
 ctx.window={Razorpay:function(o){options=o;this.open=()=>{};this.on=(name,cb)=>{if(name==='payment.failed')failure=cb;};}};
 vm.runInNewContext(source,ctx);
 await flush();
 return {element,location,navigations,timers,calls,ctx,get options(){return options;},get failure(){return failure;},async open(){await element('pay').click();await flush();},async success(){await options.handler({razorpay_order_id:'order_FAKE',razorpay_payment_id:'pay_FAKE',razorpay_signature:'FAKE_SIGNATURE'});await flush();},runTimers(){timers.forEach(fn=>fn());}};
}
function checkReturn(f){assert.equal(f.element('return-app').hidden,false);assert.match(f.element('return-app').href,/^intent:\/\/return#Intent;scheme=lbdc-checkout;package=in\.lbdigitalcreations\.lbdc_customer;end$/);f.runTimers();assert.deepEqual(f.navigations,[f.element('return-app').href]);assert.equal(f.element('pay').hidden,true);}
test('verified callback returns to app only after backend verification',async()=>{const f=await fixture();await f.open();assert.equal(f.timers.length,0);await f.success();assert.equal(f.element('title').textContent,'Payment verified');assert.equal(f.calls.filter(x=>x.action==='verify').length,1);checkReturn(f);});
test('failed then dismissed redirects once, does not mark paid',async()=>{const f=await fixture();await f.open();f.failure();f.options.modal.ondismiss();assert.equal(f.element('title').textContent,'Payment not confirmed');assert.equal(f.timers.length,1);assert.equal(f.calls.filter(x=>x.action==='verify').length,0);checkReturn(f);});
test('cancellation returns without marking paid',async()=>{const f=await fixture();await f.open();f.options.modal.ondismiss();assert.equal(f.element('title').textContent,'Checkout closed');checkReturn(f);});
test('pending and rejected verification warn against duplicate pay',async()=>{for(const verify of ['no','error']){const f=await fixture({verify});await f.open();await f.success();assert.equal(f.element('title').textContent,'Payment verification pending');checkReturn(f);}});
test('gateway initiation error returns without repeat attempt',async()=>{const f=await fixture({createError:true});await f.open();assert.equal(f.element('title').textContent,'Checkout unavailable');checkReturn(f);});
test('existing captured payment and old APK/desktop safe fallback',async()=>{const paid=await fixture({alreadyPaid:true});checkReturn(paid);for(const args of [{optIn:false},{android:false},{mode:'test'}]){const f=await fixture(args);await f.open();await f.success();assert.equal(f.element('return-app').hidden,true);assert.equal(f.timers.length,0);}});
test('invalid public entry redirects home without loading payment',async()=>{const f=await fixture({valid:false});assert.deepEqual(f.navigations,['/']);assert.equal(f.calls.length,0);assert.equal(f.element('private-checkout').hidden,true);});
