const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');const crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),bytes=p=>fs.statSync(path.join(root,p)).size,hash=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const home=read('index.html'),detail=read('service-details.html'),download=read('download.html'),css=read('style.css'),script=read('script.js');
test('initial home content is not covered by a load screen or hidden when scripts fail',()=>{
 assert.doesNotMatch(home,/class="loader"/);assert.doesNotMatch(script,/hideLoader|addEventListener\(['"]load['"]/);
 assert.match(css,/\.reveal\s*\{[^}]*opacity:1/);assert.match(css,/\.reveal\.reveal-pending\s*\{[^}]*opacity:0/);
 assert.match(home,/hero-luxury-title/);assert.match(home,/script\.js\?v=2026\.26" defer/);
 assert.match(download,/<noscript>[^]*No unverified APK link is displayed/);
 assert.match(download,/id="download-apk"[^>]*hidden/);
});
test('responsive mobile image budget, lazy showcase and unchanged full-size original screenshots',()=>{
 const original=['logo.jpg','luxury-portal-mockup.jpg','luxury-celebration-suite.jpg','build50-home-preview.png','build50-feedback-preview.png'].reduce((a,p)=>a+bytes(p),0);
 const mobile=['assets/performance/logo-160.webp','assets/performance/hero-960.webp','assets/performance/app-home-96.webp','assets/performance/app-feedback-96.webp'].reduce((a,p)=>a+bytes(p),0);
 assert.ok(mobile<100000&&mobile<original*.05,JSON.stringify({mobile,original}));
 assert.match(home,/<img src="assets\/performance\/hero-960\.webp"[^>]*srcset=[^>]*fetchpriority="high"/);
 assert.doesNotMatch(home,/<img src="assets\/performance\/hero-960\.webp"[^>]*loading="lazy"/);
 assert.match(home,/<img src="assets\/performance\/showcase-960\.webp"[^>]*loading="lazy"/);
 assert.match(home,/<img src="assets\/performance\/app-home-96\.webp"[^>]*loading="lazy"/);
 assert.match(download,/href="build50-home-preview\.png"[^>]*><img src="assets\/performance\/app-home-480\.webp"/);
 assert.match(download,/href="build50-feedback-preview\.png"[^>]*><img src="assets\/performance\/app-feedback-480\.webp"/);
 assert.equal(hash('build50-home-preview.png'),'6d03681669e107a3542cd84677574f1a6d8fba39872da371e26ba53486bd59e6');
 assert.equal(hash('build50-feedback-preview.png'),'5f4c03d41fbcbb3b3efc202695576a861b1c3d9bbd4006fa7ef6e9b86d885ac8');
 for(const p of ['assets/performance/hero-1376.webp','assets/performance/showcase-1376.webp','assets/performance/app-home-480.webp','assets/performance/app-feedback-480.webp'])assert.equal(fs.readFileSync(path.join(root,p)).subarray(8,12).toString(),'WEBP');
 console.log('Mobile first-screen image upper bound:',mobile,'bytes; previous eager images',original,'bytes; reduction',(100*(1-mobile/original)).toFixed(1)+'%');
});
test('existing typefaces and icon classes are self-hosted, licensed and do not block on third-party CSS',()=>{
 for(const html of [home,detail])assert.doesNotMatch(html,/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)/);
 for(const family of ['Cinzel Decorative','Playfair Display','Cormorant Garamond','Plus Jakarta Sans','Space Grotesk'])assert.match(css,new RegExp(`font-family: '${family}'`));
 assert.match(css,/font-weight: 300 800/);assert.match(css,/font-display: swap/);assert.match(css,/unicode-range:/);
 for(const m of css.matchAll(/url\((assets\/performance\/(?:fonts|icons)\/[^)]+\.woff2)\)/g))assert.equal(fs.readFileSync(path.join(root,m[1])).subarray(0,4).toString(),'wOF2');
 for(const family of ['cinzeldecorative','playfairdisplay','cormorantgaramond','plusjakartasans','spacegrotesk'])assert.match(read(`assets/performance/fonts/${family}-OFL.txt`),/SIL OPEN FONT LICENSE/i);
 assert.match(read('assets/performance/icons/LICENSE.txt'),/SIL (OFL|Open Font License)/i);
 for(const token of new Set((home+detail).match(/\bfa-[a-z0-9-]+/g)))assert.ok(css.includes(`.${token}:before`),`missing icon ${token}`);
});
function motionHarness(reduced=false){
 let serial=0,frames=new Map(),observers=[],events=new Map(),paint=0;
 function make(top=0){const classes=new Set();return{style:{},classList:{add:(...a)=>a.forEach(x=>classes.add(x)),remove:(...a)=>a.forEach(x=>classes.delete(x)),contains:x=>classes.has(x),toggle:(x,v)=>{v===undefined?v=!classes.has(x):v;if(v)classes.add(x);else classes.delete(x);return v;}},getBoundingClientRect:()=>({top,left:0,width:100,height:40}),querySelectorAll:()=>[],addEventListener(){}};}
 const hero=make(),visible=make(10),offscreen=make(1800),navbar=make(),hamburger=make(),navLinks=make();
 const canvas={getContext:()=>({clearRect(){paint++},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},stroke(){}}),width:390,height:844};
 const listener=(type,fn)=>{if(!events.has(type))events.set(type,[]);events.get(type).push(fn)};
 const document={hidden:false,querySelector:s=>({'.navbar':navbar,'.hamburger':hamburger,'.nav-links':navLinks}[s]||null),querySelectorAll:s=>s==='.reveal'?[visible,offscreen]:[],getElementById:s=>s==='particles-canvas'?canvas:s==='home'?hero:null,addEventListener:listener,body:make()};
 const pref={matches:reduced,addEventListener:listener};
 class IO{constructor(fn,opts){this.fn=fn;this.opts=opts;this.observed=[];observers.push(this)}observe(e){this.observed.push(e)}unobserve(e){this.observed=this.observed.filter(x=>x!==e)}};
 const scope={document,innerWidth:390,innerHeight:844,matchMedia:s=>s.includes('pointer')?{matches:true}:pref,IntersectionObserver:IO,requestAnimationFrame:fn=>{frames.set(++serial,fn);return serial},cancelAnimationFrame:id=>frames.delete(id),setTimeout:()=>0,performance:{now:()=>0},navigator:{userAgent:'Android'}};scope.window={...scope,addEventListener:listener,scrollY:0};vm.runInNewContext(script,scope);
 return{hero,visible,offscreen,frames,observers,document,pref,events,paint:()=>paint};
}
test('actual motion script pauses particle RAF outside hero, resumes on view, and reveals offscreen content progressively',()=>{
 const h=motionHarness();assert.equal(h.visible.classList.contains('reveal-pending'),false);assert.equal(h.offscreen.classList.contains('reveal-pending'),true);assert.equal(h.frames.size,1);assert.equal(h.paint(),1);
 const heroIO=h.observers.find(o=>o.observed.includes(h.hero));const revealIO=h.observers.find(o=>o.observed.includes(h.offscreen));assert.ok(heroIO&&revealIO);
 heroIO.fn([{target:h.hero,isIntersecting:false}]);assert.equal(h.frames.size,0);assert.equal(h.hero.classList.contains('motion-paused'),true);
 heroIO.fn([{target:h.hero,isIntersecting:true}]);assert.equal(h.frames.size,1);assert.equal(h.hero.classList.contains('motion-paused'),false);
 revealIO.fn([{target:h.offscreen,isIntersecting:true}]);assert.equal(h.offscreen.classList.contains('reveal-pending'),false);assert.equal(revealIO.observed.length,0);
 h.document.hidden=true;for(const cb of h.events.get('visibilitychange'))cb();assert.equal(h.frames.size,0);
});
test('reduced motion is static and initial/scroll content remains readable',()=>{
 const h=motionHarness(true);assert.equal(h.frames.size,0);assert.equal(h.hero.classList.contains('motion-paused'),true);assert.equal(h.visible.classList.contains('reveal-pending'),false);assert.equal(h.offscreen.classList.contains('reveal-pending'),false);assert.ok(h.paint()>0);
});
