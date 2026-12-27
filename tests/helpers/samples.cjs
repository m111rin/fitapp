// Testdaten in genau dem Format, das die bisherige App gespeichert hat
const B='data/users/u1/lists/';const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const dayMs=864e5,at=(n,h=18)=>{const d=new Date(Date.now()-n*dayMs);d.setHours(h,12,0,0);return d};
const e=(name,sets,reps,weight,rest,step=2.5)=>({name,sets,reps,weight,rest,step});
const PL={a:{name:'Push',order:1,ex:[e('Bankdrücken',4,8,62.5,180),e('Schrägbankdrücken',3,10,45,120),e('Schulterdrücken',3,10,32.5,120),e('Seitheben',3,15,9,60,1),e('Trizepsdrücken am Kabel',3,12,22.5,60)]},
 b:{name:'Pull',order:2,ex:[e('Klimmzüge',3,8,0,180),e('Langhantelrudern',4,8,60,150),e('Latzug',3,10,50,120),e('Face Pulls',3,15,17.5,60),e('Bizepscurls',3,12,12,60,1)]},
 c:{name:'Beine',order:3,ex:[e('Kniebeugen',4,8,85,180),e('Rumänisches Kreuzheben',3,10,70,150),e('Beinpresse',3,12,140,120,5),e('Beinbeuger',3,12,35,90),e('Wadenheben',4,15,60,60)]}};
function full(){
  const s={};for(const k in PL)s[B+'plans/'+k]=PL[k];
  for(let i=75;i>=0;i--){if(i%9===4)continue;s[B+'weights/'+iso(at(i))]={kg:Math.round((78+(75-i)*.03+Math.sin(i*2.3)*.6)*10)/10}}
  const ids=['a','b','c'];let n=0;
  for(let i=58;i>=1;i-=(n%3===2?3:2)){const id=ids[n%3],p=PL[id],d=at(i),steps=Math.floor(n/6);
    s[B+'sessions/s'+n]={name:p.name,plan:id,date:iso(d),start:+d,end:+d+(48+(n*7)%23)*6e4,ex:p.ex.map((x,q)=>({name:x.name,sets:Array.from({length:x.sets},(_,j)=>({pr:x.reps,pw:x.weight,r:x.reps-(j===x.sets-1&&q%2?1:0)+(x.weight===0?Math.floor(n/8):0),w:x.weight?Math.max(1,x.weight-(3-Math.min(3,steps))*x.step):0,done:!(q===4&&n%4===1&&j===2)}))}))};n++}
  const day=iso(new Date()),it={};['Haferflocken mit Milch|420|18','Skyr mit Beeren|190|33','Hähnchen mit Reis|680|52'].forEach((x,i)=>{const[a,k,p]=x.split('|');it['i'+i]={n:a,k:+k,p:+p,t:i}});
  s[B+'food/'+day]={date:day,items:it};
  ['Haferflocken mit Milch|420|18','Skyr mit Beeren|190|33','Protein-Shake|130|25','Banane|105|1','Studentenfutter|240|'].forEach((x,i)=>{const[a,k,p]=x.split('|');s[B+'favs/f'+i]={n:a,k:+k,p:p?+p:null,u:9-i}});
  s[B+'one/settings']={kcal:2800,prot:160,dir:'zu'};
  const now=Date.now();['Zimmer aufräumen','20 Seiten lesen','Oma anrufen','Steuerunterlagen sortieren und an den Steuerberater schicken','Geschenk für Mama kaufen'].forEach((x,i)=>s[B+'todos/o'+i]={t:x,c:now-i*36e5,d:null});['Wäsche waschen','Einkaufen'].forEach((x,i)=>s[B+'todos/h'+i]={t:x,c:now-9e6,d:now-6e4*(i+1)});s[B+'todos/g']={t:'Fahrrad reparieren',c:now-4e8,d:now-3*864e5};
  const log=(n,skip=[])=>{const l={};for(let i=1;i<=n;i++)if(!skip.includes(i))l[iso(at(i))]=1;return l};s[B+'todos/d1']={t:'Um 7 Uhr aufstehen',c:now-40*864e5,d:null,r:'1234567',log:log(33,[13,20])};s[B+'todos/d2']={t:'10 Minuten aufräumen',c:now-9*864e5,d:null,r:'1234567',log:{...log(4),[iso(new Date())]:1}};s[B+'todos/d3']={t:'Vokabeln lernen',c:now-8*864e5,d:null,r:String((new Date().getDay()+6)%7===0?2:1),log:{}};return s;
}
const mk=(p,doneN)=>({name:p.name,plan:'a',start:Date.now()-24*6e4,date:iso(new Date()),rest:null,ex:p.ex.map(x=>({name:x.name,rest:x.rest,step:x.step,sets:Array.from({length:x.sets},()=>({pr:x.reps,pw:x.weight,r:x.reps,w:x.weight,done:doneN-->0}))}))});
const running=()=>{const s=full();s[B+'one/active']=mk(PL.a,5);return s};
// So sieht es vermutlich beim Nutzer aus: Vorlage angelegt, erstes Push-Training gestartet, noch keine Gewichte
const fresh=()=>{const s={};const T={name:'Push',ex:PL.a.ex.map(x=>({...x,weight:null})),order:1};s[B+'plans/a']=T;s[B+'plans/b']={...PL.b,ex:PL.b.ex.map(x=>({...x,weight:null}))};s[B+'plans/c']={...PL.c,ex:PL.c.ex.map(x=>({...x,weight:null}))};s[B+'one/active']=mk(T,0);return s};
module.exports={B,iso,full,running,fresh,empty:()=>({}),PL};
