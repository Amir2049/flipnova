// world + boss-dimension stills from the game's own renderer (320x180 -> 1920x1080 nearest)
const { chromium } = require('playwright'); const fs = require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.route('**/*supabase.co/**',r=>r.abort());p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+__dirname+'/../latest/index.html');await p.waitForTimeout(1500);
const out=await p.evaluate(()=>{const res={},meta={worlds:[],dims:[]};const big=document.createElement('canvas');big.width=1920;big.height=1080;const bx=big.getContext('2d');bx.imageSmoothingEnabled=false;
const c=document.createElement('canvas');c.width=FF.W;c.height=FF.H;const x=c.getContext('2d');
const snap=(gm,name)=>{x.clearRect(0,0,c.width,c.height);gm.render(x);bx.drawImage(c,0,0,1920,1080);res[name]=big.toDataURL('image/png');};
FF.WORLDS.forEach((w,k)=>{const gm=new FF.Game({mode:'demo',seed:50+k,startX:k*3000,settings:FF.save.settings,skin:'flippo',silent:true,callbacks:{onEnd(){},onEvent(){}}});gm.worldBanner=0;if(k>=9){gm.L.opts.world=w.id;gm.world=FF.worldById(w.id);}for(let i=0;i<30*2.4;i++){gm.botAct&&0;gm.update(1/30);}snap(gm,'world-'+k);meta.worlds.push([w.id,w.nameAr,w.name||w.id]);});
for(const boss of ['tyrant','niro']){const gm=new FF.Game({mode:'boss',boss,seed:7,settings:FF.save.settings,skin:'flippo',silent:true,callbacks:{onEnd(){},onEvent(){}}});let last=-1,since=0;
 for(let i=0;i<30*200;i++){if(gm.boss.botShouldFlip())gm.botAct();gm.update(1/30);const f=gm.boss.fight||gm.boss;const d=f.dim;if(d!==last){last=d;since=0;meta.dims.push([boss,d,(i/30).toFixed(1),f.D?f.D[d].nameAr:'']);}since++;if(since===(d===0?260:120))snap(gm,'boss-'+boss+'-'+d);if(gm.boss.hp<=0)break;}}
return {res,meta};});
for(const k in out.res)fs.writeFileSync(__dirname+'/assets/'+k+'.png',Buffer.from(out.res[k].split(',')[1],'base64'));
fs.writeFileSync(__dirname+'/assets/meta.json',JSON.stringify(out.meta,null,1));console.log(JSON.stringify(out.meta));await b.close();})();
