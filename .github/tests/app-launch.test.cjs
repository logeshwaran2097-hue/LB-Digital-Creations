const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'../..');
const {LBDC_RELEASE,approvedReleaseUrl,updateReleasePage} = require('../../download-release.js');
test('launch page fails closed before approved verified public APK', () => {
  assert.equal(approvedReleaseUrl({...LBDC_RELEASE,publicApproved:false}),null);
  assert.equal(approvedReleaseUrl(LBDC_RELEASE),LBDC_RELEASE.publicUrl);
  const doc = {getElementById:()=>{throw new Error('disabled release must not enable any button');}};
  assert.equal(updateReleasePage(doc,{...LBDC_RELEASE,publicApproved:false}),false);
  const ok={...LBDC_RELEASE,publicApproved:true,publicUrl:'https://github.com/logeshwaran2097-hue/LB-Digital-Creations/releases/download/customer-v0.2.18-build50/LB-Digital-Creations-Build50.apk',sha256:'a'.repeat(64),sizeBytes:59000000};
  assert.equal(approvedReleaseUrl(ok),ok.publicUrl);
  for (const bad of [{...ok,publicApproved:false},{...ok,sha256:'invalid'},{...ok,publicUrl:'https://other.example/downloads/LB-Digital-Creations-Build50.apk'},{...ok,publicUrl:ok.publicUrl+'?secret=x'},{...ok,build:49}]) assert.equal(approvedReleaseUrl(bad),null);
  const el={};const fake={getElementById:id=>el[id]||=( {hidden:true} )};
  assert.equal(updateReleasePage(fake,ok),true);
  assert.equal(el['download-apk'].href,ok.publicUrl);
});
test('public booking CTA routes target the official Android landing page, not payment or direct WhatsApp', () => {
 const home=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const details=fs.readFileSync(path.join(root,'service-details.html'),'utf8');
 for(const html of [home,details]) {
  assert.doesNotMatch(html,/wa\.me\/916381366088/);
  assert.doesNotMatch(html,/href=["']payment(?:-review)?\.html/);
  assert.match(html,/href="download.html"/);
  assert.match(html,/WhatsApp RSVP/);
 }
 assert.match(home,/whatsapp\.com\/channel\/0029Vb7jTKl9sBIAWhoh383E/);
 assert.equal((details.match(/class="tier-select-btn(?: active)? book-tier-btn"/g)||[]).length,3);
 assert.match(details,/const appUrl = 'download.html'/);
 assert.match(details,/btn\.href = appUrl/);
 const landing=fs.readFileSync(path.join(root,'download.html'),'utf8');
 assert.match(landing,/id="release-pending"[^>]*disabled/);
 assert.match(landing,/id="download-apk"[^>]*hidden/);
 assert.match(landing,/Public download is not yet available/);
 assert.match(landing,/0\.2\.18/);
 assert.match(landing,/id="release-size">59\.1 MB/);
 assert.equal(LBDC_RELEASE.sizeBytes,59149583);
 assert.equal(LBDC_RELEASE.sha256,"08222c2ca15f20cd4f496a390a4682c84913e40ad33db243d21f4207f0daba28");
 assert.match(landing,/mailto:lbdigitalcreations7326@gmail.com/);
});


test('official announcement is top-of-home release status, never a public launch control', () => {
 const home=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const css=fs.readFileSync(path.join(root,'app-cta.css'),'utf8');
 const ribbon=home.match(/<aside class="official-launch-ribbon"[^>]*>([\s\S]*?)<\/aside>/);
 assert.ok(ribbon); assert.match(ribbon[1],/Website &amp; Android app launched/);
 assert.match(ribbon[1],/Now live/); assert.doesNotMatch(ribbon[1],/<(?:button|a)\b|on(?:click|submit)=/i);
 assert.ok(home.indexOf('official-launch-ribbon')<home.indexOf('hero-luxury-title'));
 assert.match(css,/\.official-launch-ribbon\s*\{/);
 assert.match(css,/@media\(max-width:480px\)[\s\S]*?\.official-launch-ribbon/);
 assert.equal(LBDC_RELEASE.sha256,'08222c2ca15f20cd4f496a390a4682c84913e40ad33db243d21f4207f0daba28');
});


test('real Build50 screenshots are exact sanitized UI previews, not invented reviews', () => {
 const crypto=require('node:crypto');const home=fs.readFileSync(path.join(root,'index.html'),'utf8');const landing=fs.readFileSync(path.join(root,'download.html'),'utf8');
 const imgs={'build50-home-preview.png':'6d03681669e107a3542cd84677574f1a6d8fba39872da371e26ba53486bd59e6','build50-feedback-preview.png':'5f4c03d41fbcbb3b3efc202695576a861b1c3d9bbd4006fa7ef6e9b86d885ac8'};
 for(const [name,digest] of Object.entries(imgs)){assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex'),digest);assert.ok(home.includes(name));assert.ok(landing.includes(name));}
 assert.match(home,/href="download\.html#app-preview"/);assert.match(landing,/id="app-preview"/);assert.match(landing,/Actual Build 50 screens rendered from the app's interface, with no real customer records/);assert.doesNotMatch(landing,/Illustrative app workflow/);
 assert.equal(LBDC_RELEASE.sha256,'08222c2ca15f20cd4f496a390a4682c84913e40ad33db243d21f4207f0daba28');
});
