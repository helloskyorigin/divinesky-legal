// Run: node verify.cjs — dependency-free checks of the static legal site.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const paths=['index.html','privacy.html','terms.html','disclaimer.html','data-deletion.html','contact.html'];
const routes=['/','/privacy','/terms','/disclaimer','/data-deletion','/contact'];
const pages=Object.fromEntries(paths.map(p=>[p,fs.readFileSync(p,'utf8')]));
const css=fs.readFileSync('style.css','utf8');
const cfg=JSON.parse(fs.readFileSync('vercel.json','utf8'));
let checks=0,links=0;
function check(condition,message){assert.ok(condition,message);checks++;}
for(let i=0;i<paths.length;i++){
 const path=paths[i],s=pages[path];
 check(/^<!doctype html>/i.test(s),path+' document type');
 check(/<html lang="en">/.test(s),path+' language');
 check(s.includes('name="viewport"'),path+' responsive viewport');
 check((s.match(/<h1>/g)||[]).length===1,path+' one main heading');
 check(s.includes('id="main"')&&s.includes('href="#main"'),path+' skip link');
 check(s.includes('href="/style.css"'),path+' stylesheet');
 check(s.includes('href="mailto:hello.skyorigin@gmail.com'),path+' support email');
 check(!/<script\b|<iframe\b|<form\b/i.test(s),path+' static page');
 check(!/palmix|TODO|example\.com/i.test(s),path+' no legacy name or placeholder');
 check((s.match(/aria-current="page"/g)||[]).length===1&&s.includes('href="'+routes[i]+'" aria-current="page"'),path+' navigation state');
 for(const route of routes)check(s.includes('href="'+route+'"'),path+' navigation '+route);
 const ids=new Set(Array.from(s.matchAll(/\bid="([^"]+)"/g),m=>m[1]));
 for(const m of s.matchAll(/href="([^"]+)"/g)){
  const link=m[1];
  if(link.startsWith('#')){check(ids.has(link.slice(1)),path+' anchor '+link);links++;}
  else if(link.startsWith('/')){const target=link==='/'?'index.html':link.slice(1)+(link.includes('.')?'':'.html');check(target==='style.css'||Object.hasOwn(pages,target),path+' link '+link);links++;}
  else check(link.startsWith('https://')||link.startsWith('mailto:hello.skyorigin@gmail.com'),path+' safe external scheme');
 }
}
check(cfg.cleanUrls===true&&cfg.trailingSlash===false,'clean routes');
check(cfg.framework===null&&cfg.outputDirectory==='.'&&cfg.buildCommand===''&&cfg.installCommand==='','static configuration');
const headers=Object.fromEntries(cfg.headers[0].headers.map(h=>[h.key.toLowerCase(),h.value]));
check(headers['content-security-policy'].includes("default-src 'none'"),'CSP default');
check(headers['content-security-policy'].includes("style-src 'self'"),'CSP local styles');
check(headers['x-frame-options']==='DENY'&&headers['x-content-type-options']==='nosniff','security headers');
check(headers['referrer-policy']==='no-referrer','referrer policy');
check(headers['permissions-policy'].includes('geolocation=()'),'website permissions');
check(css.includes('max-width:480px')&&css.includes('overflow-wrap:anywhere')&&css.includes('min-height:44px'),'responsive and touch sizing');
check(!/@import|url\(https?:/i.test(css),'no remote CSS assets');
const p=pages['privacy.html'];
for(const term of ['not enabled','Google AdMob','Groq','32 days','48 hours','up to 30 days','religious beliefs','cleartext','Data Deletion','zero-data-retention'])check(p.includes(term),'privacy disclosure: '+term);
check(pages['data-deletion.html'].includes('Clear storage')&&pages['data-deletion.html'].includes('cannot remotely access'),'deletion limitations');
console.log(JSON.stringify({pages:paths.length,checks,internalLinksAndAnchors:links,status:'PASS'}));
