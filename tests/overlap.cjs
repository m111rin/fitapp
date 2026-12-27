// Liegt auf dem Weg etwas übereinander? Alle Level bis 16, mehrere Breiten, kurze und lange Texte
const {start,mock,APP,shard}=require('./helpers/browser.cjs'),SD=require('./helpers/samples.cjs'),{pts,upto,user,D,O,ago}=require('./helpers/trail.cjs');const B=SD.B;
(async()=>{const b=await start();let n=0,bad=0;
const lang='Steuerunterlagen sortieren und an den Steuerberater schicken, danach Versicherungsbescheinigungen heraussuchen und abheften';
for(const [w,h] of shard([[320,640],[360,740],[390,844],[600,900],[860,900],[1200,900]])){const c=await b.newContext({viewport:{width:w,height:h},locale:'de-DE',timezoneId:process.env.TZ||'Europe/Berlin',reducedMotion:'reduce'});await c.route(/fonts\.g/,r=>r.abort());
 for(let lv=1;lv<=16;lv++)for(const q of [0,.5,.98])for(const text of [q===.5?'Lesen':lang]){
  const need=100+(lv-1)*40,seed={[B+'one/settings']:{cat:{n:'Momo',f:'orange',x:'krone'},pts:200},[B+'one/xp']:{seen:99,days:pts(upto(lv)+Math.round(need*q)),rew:{[(Math.floor(lv/5)+1)*5]:{t:q===.5?'Kino':'Ein langes Wochenende in Hamburg mit den Jungs und Konzertkarten'}}},[B+'todos/a']:D(text,1,{})};
  const p=await c.newPage();const er=[];p.on('pageerror',x=>er.push(x.message));await p.addInitScript(()=>{localStorage.clear()});await p.addInitScript(mock,seed);await p.goto(APP);await p.waitForSelector('.world canvas');await p.waitForTimeout(100);
  const o=await p.evaluate(lv=>{const r=[],W=document.querySelector('.world'),box=e=>{const q=e.getBoundingClientRect();return{l:q.left,r:q.right,t:q.top,b:q.bottom,e}};
   const w=box(W),cat=box(W.querySelector('canvas'));cat.l+=18;cat.r-=18;cat.t+=22;const st=[...W.querySelectorAll('.stop')].map(box),say=box(W.querySelector('.say')),sg=[...W.querySelectorAll('.sign')].map(e=>{const g=document.createRange();g.selectNodeContents(e);const q=g.getBoundingClientRect(),z=e.getBoundingClientRect();return{l:q.left,r:q.right,t:z.top,b:z.bottom,e}}),head=box(W.querySelector('.world-head'));
   const hit=(a,b,x=0)=>a.l<b.r-x&&a.r>b.l+x&&a.t<b.b-x&&a.b>b.t+x,nm=q=>q.e.textContent.trim().slice(0,22)||q.e.className;
   if(document.documentElement.scrollWidth>innerWidth)r.push('Seite zu breit');
   if(+W.querySelector('.lv').textContent.replace(/\D/g,'')!==lv)r.push('falsches Level');
   for(const a of [cat,say,...st,...sg])if(a.l<w.l+4||a.r>w.r-4||a.b>w.b-4)r.push('ragt aus der Karte: '+nm(a)+' '+Math.round(a.l-w.l)+' '+Math.round(w.r-a.r));
   if(hit(say,cat,2))r.push('Blase über Katze');for(const a of st)if(hit(say,a,3))r.push('Blase über Station '+nm(a));for(const a of sg){if(hit(say,a,2))r.push('Blase über Schild '+nm(a));for(const z of st)if(hit(z,a,3))r.push('Schild über Station '+nm(a)+' / '+nm(z));if(hit(cat,a))r.push('Katze über Schild')}
   if(hit(say,head,2))r.push('Blase über Kopf');st.forEach((a,i)=>st.slice(i+1).forEach(z=>{if(hit(a,z,2))r.push('Stationen übereinander')}));
   const y=cat.t+(cat.b-cat.t)/2;if(!document.querySelector('.world').contains(document.elementFromPoint(cat.l+20,y))&&y>0&&y<innerHeight)r.push('Katze verdeckt');if(y<70||y>innerHeight-90)r.push('Katze beim Öffnen nicht im Bild '+Math.round(y));
   const t=W.querySelector('.say .btn.primary');if(t&&t.scrollWidth>t.clientWidth+1)r.push('Knopf zu schmal');return r},lv);
  n++;if(o.length||er.length){bad++;console.log(w,'Level',lv,q,text.length>9?'lang':'kurz',o,er)}await p.close()}
 await c.close()}
console.log(n,'Lagen geprüft,',bad,'mit Auffälligkeiten');process.exitCode=bad?1:0;await b.close()})().catch(e=>{console.error(e.message);process.exit(1)});
