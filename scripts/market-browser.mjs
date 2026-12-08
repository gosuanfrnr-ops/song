// Run with node scripts/market-browser.mjs <Chromium executable>. Uses an isolated temporary profile.
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,mkdtemp,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const binary=process.argv[2];
const publicRoot=path.resolve(process.env.MARKET_PUBLIC_ROOT??'public');
const evidence=await mkdtemp(path.join(tmpdir(),'exchange-browser-'));
const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
  let file=path.resolve(publicRoot,'.'+new URL(req.url,'http://localhost').pathname);
  if(!file.startsWith(publicRoot+path.sep)){res.writeHead(404).end();return}
  if(req.url.split('?')[0].endsWith('/'))file=path.join(file,'index.html');
  try{const b=await readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]??'application/octet-stream'}).end(b)}
  catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port, base='http://127.0.0.1:'+port;
const proc=spawn(binary,['--headless=new','--disable-gpu','--no-sandbox','--disable-software-rasterizer','--disable-crash-reporter','--no-first-run','--remote-debugging-port=0','--user-data-dir='+path.join(evidence,'profile'),'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const pending=new Map();let ws,seq=0;
async function send(method,params={}){
 const id=++seq;
 const result=new Promise((resolve,reject)=>pending.set(id,{resolve,reject}));
 ws.send(JSON.stringify({id,method,params}));return result;
}
async function js(expression){
 const response=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
 if(response.exceptionDetails)throw Error(response.exceptionDetails.exception?.description??expression);
 return response.result.value;
}
async function ready(expression){for(let i=0;i<120;i++){if(await js(expression))return;await sleep(80)}throw Error(expression)}
const click=selector=>js('document.querySelector('+JSON.stringify(selector)+').click()');
async function tap(selector){
 const center=await js(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
 await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...center});
 await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...center});
}
async function shot(label){
 const {data}=await send('Page.captureScreenshot',{format:'png'});
 await writeFile(path.join(evidence,label+'.png'),Buffer.from(data,'base64'));
}
try{
 let debug;
 for(let i=0;i<120&&!debug;i++){try{debug=(await readFile(path.join(evidence,'profile','DevToolsActivePort'),'utf8')).split(/\s/)[0]}catch{await sleep(100)}}
 assert.ok(debug,'DevTools port');
 const targets=await (await fetch('http://127.0.0.1:'+debug+'/json')).json();
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=({data})=>{const m=JSON.parse(data),p=pending.get(m.id);if(p){pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result)}};
 for(const width of [360,390,412,1280]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:width===1280?900:844,deviceScaleFactor:1,mobile:width<600});
  await send('Page.navigate',{url:base+'/stock/?mode=practice'});
  await ready("!!document.querySelector('form[data-form=practice]')");
  await js("localStorage.clear(); window.confirm=()=>true; const form=document.querySelector('form[data-form=practice]'); form.elements.name.value='검수';form.elements.size.value='"+(width===390?4:1)+"';form.requestSubmit()");
  await ready("!!document.querySelector('.social-card')");
  assert.equal(await js("document.documentElement.scrollWidth<=innerWidth"),true,'width '+width);
  const columns=await js("getComputedStyle(document.querySelector('.social-grid')).gridTemplateColumns.split(' ').length");
  assert.equal(columns,width<600?2:3);
  for(const name of ['pink','green','orange']){
   const selector='.social-card.'+name;
   const meta=await js(`(async()=>{const el=document.querySelector('${selector} .scene-photo');const u=getComputedStyle(el).backgroundImage.slice(5,-2);const im=new Image();im.src=u;await im.decode();return [el.clientWidth,el.clientHeight,im.naturalWidth]})()`);
   assert.ok(meta[0]>120&&meta[1]>=70&&meta[2]>100,name+meta);
   await click(selector+' .scene-link');
   const profileTitle=await js("document.querySelector('#feed-profile-title').textContent");
   assert.ok(await js("document.querySelector('#feed-profile').open"));
   assert.match(await js("document.querySelector('#feed-profile').innerText"),/R1/);
   await click('#feed-profile form button');
   await click(selector+' .profile-link');
   assert.equal(await js("document.querySelector('#feed-profile-title').textContent"),profileTitle);
   await click('#feed-profile form button');
  }
  await js("document.querySelector('.social-card').scrollIntoView()");await shot('feed-'+width);
  const sse='[data-quote-row="2"]';
  const step=d=>sse+' [data-act=list-order][data-d="'+d+'"]';
  const rowText=()=>js("document.querySelector("+JSON.stringify(sse)+").innerText");
  assert.ok(await js("document.querySelector("+JSON.stringify(step(-1))+").disabled"));
  await tap(step(1)); await tap(step(1));
  assert.match(await rowText(),/담은 매수 2주/);
  assert.match(await rowText(),/보유 0주/);
  await tap(step(-1));
  assert.match(await rowText(),/담은 매수 1주/);
  await tap('[data-act=trade]');
  assert.match(await rowText(),/보유 1주/);
  assert.match(await js("document.querySelector('.holdings-strip').innerText"),/삼송전자 1주/);
  await tap(step(-1));
  assert.match(await rowText(),/담은 매도 1주/);
  assert.ok(await js("document.querySelector("+JSON.stringify(step(-1))+").disabled"));
  await tap(step(1));
  assert.doesNotMatch(await rowText(),/담은 매도/);
  assert.match(await rowText(),/보유 1주/);
  await js("document.querySelector('#trade-desk').scrollIntoView()");await shot('list-'+width);
  await tap(step(-1));await tap('[data-act=trade]');
  assert.doesNotMatch(await js("document.querySelector('.session-bar').innerText"),/차트/);
  await tap('[data-act=order-stock][data-i="2"]');
  await ready("document.querySelector('#order-quantity').offsetWidth>0");
  assert.match(await js("document.querySelector('.chart-headline').innerText"),/삼송전자/);
  assert.ok(await js("document.querySelector('#stock-chart').getBoundingClientRect().top<150"));
  await click('#order-stage');await click('#order-cart [data-d="1"]');
  assert.ok(await js("document.querySelector('.ticket-balances').innerText.includes('매수 2주')"));
  assert.ok(await js("document.querySelector('#order-cart').innerText.includes('210,000')"));
  await click('#order-cart [data-d="-1"]');await click('#order-cart [data-d="-1"]');
  assert.ok(await js("!document.querySelector('#order-cart li')"));
  await click('#order-stage');await click('[data-act=trade]');await click('[data-act=order-side][data-side=sell]');await click('#order-stage');
  assert.ok(await js("document.querySelector('#order-cart [data-d=\"1\"]').disabled"));
  await click('[data-act=trade]');
  await js("document.querySelector('#stock-chart').scrollIntoView()");await shot('detail-'+width);
  assert.ok(await js("document.documentElement.scrollWidth<=innerWidth"));
  await tap('[data-act=endTrade]');await ready("!!document.querySelector('[data-act=influence]')");
  assert.equal(await js("scrollY"),0,'action turn should open at the top');
  await click('[data-act=influence]');await ready("document.querySelectorAll('[data-act=readIntel]').length===3");
  assert.ok(await js("!document.querySelector('[data-act=ackTip]')"));
  for(const id of ['paper','chat','forum']){
    const found=await js(`(async()=>{const el=document.querySelector('[data-source="${id}"] .intel-channel-art');const url=getComputedStyle(el).backgroundImage.slice(5,-2);const im=new Image();im.src=url;await im.decode();return url;})()`);
    assert.ok(found.endsWith('/intel-'+id+'.webp'));
  }
  await shot('sources-'+width);
  const source=width===360?'paper':width===390?'chat':'forum';
  await click('[data-act=readIntel][data-source="'+source+'"]');
  assert.ok(await js("!!document.querySelector('article.intel-"+source+"')"));
  if(source==='chat')assert.ok(await js("!!document.querySelector('.chat-avatar')&&!!document.querySelector('.chat-outgoing')"));
  if(source==='forum')assert.ok(await js("!!document.querySelector('.forum-thread-head')"));
  if(source==='paper')assert.ok(await js("!!document.querySelector('ul[aria-label=\"신문 기사\"] h4')"));
  assert.ok(await js("!document.querySelector('.social-grid')"));await shot('tip-'+width);
  await click('[data-act=ackTip]');await ready("document.querySelector('.session-bar').innerText.includes('R2')");
  await click('[data-profile="0"]');
  assert.equal(await js("document.querySelectorAll('#feed-profile .profile-entry').length"),2);
  assert.ok(await js("document.querySelector('#feed-profile').open"));
  await click('#feed-profile form button');
  if(width===390){
    for(let round=2;round<=12;round++){
      if(round%2===0){
        const index=round%7;
        const plus='[data-act=list-order][data-i="'+index+'"][data-d="1"]';
        if(!(await js("document.querySelector("+JSON.stringify(plus)+").disabled"))){
          await tap(plus);await tap('[data-act=trade]');
        }
      }
      await tap('[data-act=endTrade]');await ready("!!document.querySelector('[data-act=influence]')");
      if(round%2===0)await tap('[data-act=gesture][data-i="0"][data-j="0"]');
      await tap('[data-act=influence]');
      if([3,6,9].includes(round)){
        await ready("!!document.querySelector('[data-act=next]')");
        assert.equal(await js("!!document.querySelector('[data-act=readIntel]')"),false);
        await tap('[data-act=next]');
      }else{
        await ready("!!document.querySelector('[data-act=readIntel]')");
        await tap('[data-act=readIntel][data-source="chat"]');
        await tap('[data-act=ackTip]');
      }
      await ready(round===12?"!!document.querySelector('.leaderboard')":
        "document.querySelector('.session-bar')?.innerText.includes('R"+(round+1)+" /')");
    }
    await shot('completed-match');
  }
  for(const kind of ['creator','recap']){
    await js(`(async()=>{const {createMarket}=await import('./engine.js');for(let i=0;i<150;i++){const g=createMarket(['검수']);if(g.broadcast.media.kind==='${kind}'){localStorage.setItem('signal-market-practice-v1',JSON.stringify(g));return}}throw Error('missing host')})()`);
    await send('Page.navigate',{url:base+'/stock/?mode=practice'});await ready("!!document.querySelector('[data-act=resume]')");await click('[data-act=resume]');
    await ready("!!document.querySelector('.media-portrait')");
    const ratio=await js("(()=>{const r=document.querySelector('.media-portrait').getBoundingClientRect();return r.width/r.height})()");
    assert.ok(Math.abs(ratio-16/9)<.02,'broadcast ratio '+ratio);
    await shot(kind+'-'+width);
  }
  for(const [outlet,file] of [['SGJ','anchor.jpg'],['CYC','anchor-cyc.webp']]){
    await js(`(async()=>{const {createMarket}=await import('./engine.js');const g=createMarket(['검수']);
      g.broadcast={...g.broadcast,symbol:0,media:{name:'${outlet}',kind:'news'},title:'개장 시황 · 시범 보도'};
      localStorage.setItem('signal-market-practice-v1',JSON.stringify(g))})()`);
    await send('Page.navigate',{url:base+'/stock/?mode=practice'});await ready("!!document.querySelector('[data-act=resume]')");
    await click('[data-act=resume]');await ready("!!document.querySelector('.news-visual')");
    assert.match(await js("document.querySelector('#media-title').textContent"),new RegExp(outlet));
    const url=await js("(async()=>{const url=getComputedStyle(document.querySelector('.news-visual')).backgroundImage.slice(5,-2);const im=new Image();im.src=url;await im.decode();return url;})()");
    assert.ok(url.endsWith('/'+file),url);
    await shot(outlet.toLowerCase()+'-'+width);
  }
  console.log(width+'px passed');
 }
 console.log('Screenshots: '+evidence);
}finally{ws?.close();proc.kill();server.closeAllConnections();server.close()}
