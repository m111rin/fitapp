// Weitere Beispielstände für den Level-Weg: To-dos, festgehaltene Punkte aus alten Tagen
const SD=require('./samples.cjs');const B=SD.B,ago=n=>SD.iso(new Date(Date.now()-n*864e5)),t=ago(0);
const S=(r,w)=>({done:true,pr:10,pw:w,r,w});
const user={[B+'plans/p1']:{name:'Push',order:1,ex:[{name:'Bankdrücken',sets:3,reps:10,weight:80,rest:120,step:2.5}]},[B+'weights/'+t]:{kg:70},[B+'one/settings']:{dir:'zu',kcal:2500,prot:140},[B+'one/xp']:{seen:99,day:t},[B+'sessions/x1']:{name:'Push',plan:'p1',date:t,start:Date.now()-55*6e4,end:Date.now()-6e5,ex:[{name:'Bankdrücken',sets:[S(10,80),S(10,80),S(10,80)]}]}};
const D=(t,i,log={})=>({t,c:Date.now()-9e8+i,d:null,r:'1234567',log}),O=(t,i,d=null)=>({t,c:Date.now()-1e6*i,d});
const L=n=>{const l={};for(let i=1;i<=n;i++)l[ago(i)]=1;return l};
const mid={...user,[B+'one/xp']:{seen:99,days:Object.fromEntries([1,2,3,4,6,7,8,9,10].map(i=>[ago(i),[i%2?50:0,20,25]])),rew:{5:{t:'Kinoabend',d:ago(3)},10:{t:'Neue Kopfhörer',d:null}}},[B+'todos/a']:D('Um 7 Uhr aufstehen',1,L(9)),[B+'todos/b']:D('10 Seiten lesen',2,L(3)),[B+'todos/c']:O('Zimmer aufräumen',1),[B+'todos/d']:O('Steuerunterlagen sortieren und an den Steuerberater schicken',2)};delete mid[B+'sessions/x1'];delete mid[B+'weights/'+t];
const pts=n=>{const d={};let i=1;while(n>0){const v=Math.min(n,170);d[ago(i++)]=[Math.min(v,100),Math.min(35,Math.max(0,v-100)),Math.max(0,v-135)];n-=v}return d}; // so viele Punkte aus alten Tagen
const upto=n=>{let s=0;for(let i=1;i<n;i++)s+=100+(i-1)*40;return s};
module.exports={user,mid,D,O,L,ago,pts,upto};
