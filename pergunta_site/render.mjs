import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(new URL('../gsap_carrossel/package.json',import.meta.url));
const puppeteer=require('puppeteer-core');
const ROOT=import.meta.dirname,OUT=path.join(ROOT,'out');
fs.mkdirSync(OUT,{recursive:true});
const controls=JSON.parse(fs.readFileSync(path.join(ROOT,'estudio.json'),'utf8')).controles;
const values=Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,v.valor]));
const server=http.createServer((req,res)=>{const p=path.resolve(ROOT,'.'+decodeURIComponent(req.url.split('?')[0]));if(!p.startsWith(ROOT+path.sep)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',({'.html':'text/html','.woff2':'font/woff2','.png':'image/png'})[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--force-color-profile=srgb']});
const page=await browser.newPage();await page.setViewport({width:1080,height:1350,deviceScaleFactor:1});
await page.evaluateOnNewDocument(v=>window.CONTROLES=v,values);
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`,{waitUntil:'networkidle0'});await page.waitForFunction('window.__ready === true');
for(let i=1;i<=8;i++){await page.evaluate(t=>window.seek(t),i-1);await page.screenshot({path:path.join(OUT,`slide-${String(i).padStart(2,'0')}.png`)});console.log(`Slide ${i}: 1080 × 1350`)}
const sheet=`<!doctype html><body style="margin:0;padding:12px;background:#252a21;display:grid;grid-template-columns:repeat(4,270px);gap:12px">${Array.from({length:8},(_,i)=>`<img style="width:270px;height:337.5px" src="slide-${String(i+1).padStart(2,'0')}.png">`).join('')}</body>`;
fs.writeFileSync(path.join(OUT,'sheet.html'),sheet);
await page.setViewport({width:1140,height:711,deviceScaleFactor:1});
await page.goto(`http://127.0.0.1:${server.address().port}/out/sheet.html`,{waitUntil:'networkidle0'});
await page.screenshot({path:path.join(OUT,'contact.png')});
}finally{if(browser)await browser.close();server.close()}
