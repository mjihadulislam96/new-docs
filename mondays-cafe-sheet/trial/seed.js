const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(Object.entries(tabs).map(([k,t])=>[k,t.d]))))}catch{}};
let old=null;try{old=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}
if(old)for(const k in old)tabs[k]=new Sheet(k,old[k]);
setup();
if(!old){
 tabs.Settings.d[1][1]='123456';
 let n=11;const R=k=>(n=(n*1103515245+12345)%2147483648,Math.floor(n/65536)%k),menu=menu_(),now=Date.now(),LAST=64,open=['New','Preparing','Preparing','Ready','New'];
 for(let i=0;i<LAST;i++){
  const items=[...new Set([R(58),R(58)])].map(k=>({id:menu[k].id,qty:1+R(2)})),total=items.reduce((s,x)=>s+x.qty*menu.find(m=>m.id===x.id).price,0);
  placeOrder_({id:'otrial'+String(i).padStart(8,'0'),items,type:TYPES[R(3)],table:R(2)?String(1+R(9)):'',customer:['','Mika','Jo','Sam'][R(4)],note:i%13===7?'Less sugar':'',disc:'none',total,method:METHODS[R(4)]});
  const row=tabs.Orders.d[i+1],left=LAST-1-i,isOpen=left<5,back=left<12?0:Math.ceil((left-11)/5),day=day_(new Date(now-back*864e5));
  /* past days fall in opening hours, noon to 9 PM in Baguio; today's are recent */
  const ts=back?Date.parse(day+'T12:00:00+08:00')+(i%5)*96*6e4+R(50)*6e4:now-(isOpen?left*5+1:30+left*4)*6e4;
  row[0]=day_(new Date(ts));row[1]=Utilities.formatDate(new Date(ts),TZ,'h:mm a');row[2]=0;row[24]=ts;row[18]=isOpen?open[4-left]:'Done';
 }
 const c={};tabs.Orders.d.slice(1).sort((a,b)=>a[24]-b[24]).forEach(r=>{r[2]=c[r[0]]=(c[r[0]]||0)+1});
 changed_();keep();
}
const link=(s,f)=>({withSuccessHandler:x=>link(x,f),withFailureHandler:x=>link(s,x),api:(...a)=>{setTimeout(()=>{const r=api(...a);if(a[0]!=='state')keep();s(r)},a[0]==='state'?60:350)}});
window.google={script:{run:link()}};
