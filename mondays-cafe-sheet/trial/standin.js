/* Trial copy only: a small stand-in for Google Sheets that lives in this browser, so the real app code runs without Google. */
const KEY='mc-trial-v1',tabs={},cache={},props={};
const conv=v=>typeof v==='string'&&v[0]==="'"?v.slice(1):v;
class Sheet{constructor(n,d){this.n=n;this.d=d||[];this.max=5000}
 getName(){return this.n}getMaxRows(){return this.max}getMaxColumns(){return 26}
 getLastRow(){for(let i=this.d.length-1;i>=0;i--)if((this.d[i]||[]).some(c=>c!==''&&c!=null))return i+1;return 0}
 insertRowsAfter(a,n){this.max+=n}insertColumnsAfter(){}deleteRow(r){this.d.splice(r-1,1)}hideColumns(){}setFrozenRows(){}setColumnWidth(){return this}
 getRange(r,c,h=1,w=1){if(typeof r==='string'){const m=r.match(/^([A-Z])(\d+)/);c=m[1].charCodeAt(0)-64;r=+m[2]}return new Range(this,r,c,h,w)}}
class Range{constructor(s,r,c,h,w){Object.assign(this,{s,r,c,h,w})}
 getRow(){return this.r}
 getValues(){return Array.from({length:this.h},(_,i)=>Array.from({length:this.w},(_,j)=>this.s.d[this.r-1+i]?.[this.c-1+j]??''))}
 setValues(a){a.forEach((row,i)=>row.forEach((v,j)=>{const y=this.r-1+i;while(this.s.d.length<=y)this.s.d.push([]);this.s.d[y][this.c-1+j]=conv(v)}));return this}
 setValue(v){return this.setValues(Array.from({length:this.h},()=>Array(this.w).fill(v)))}setFormula(){return this}
 insertCheckboxes(){return this.setValues(this.getValues().map(r=>r.map(v=>v===true)))}
 setFontWeight(){return this}setBackground(){return this}setFontColor(){return this}
 createTextFinder(t){const all=()=>{const o=[];this.getValues().forEach((r,i)=>r.forEach((v,j)=>{if(String(v)===t)o.push(new Range(this.s,this.r+i,this.c+j,1,1))}));return o};const f={matchCase:()=>f,matchEntireCell:()=>f,findNext:()=>all()[0]||null,findAll:all};return f}}
const book={getSheetByName:n=>tabs[n]||null,insertSheet:n=>tabs[n]=new Sheet(n),getUrl:()=>''};
const uuid=()=>'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g,()=>Math.floor(Math.random()*16).toString(16));
const SpreadsheetApp={getActiveSpreadsheet:()=>book,flush(){}};
const CacheService={getScriptCache:()=>({get:k=>cache[k]??null,put:(k,v)=>{cache[k]=v},remove:k=>{delete cache[k]},removeAll:a=>a.forEach(k=>delete cache[k])})};
const PropertiesService={getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v}})};
const LockService={getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})};
const Utilities={getUuid:uuid,computeHmacSha256Signature:a=>a,base64EncodeWebSafe:a=>'trial-'+a.length,
 formatDate:(d,tz,f)=>f==='yyyy-MM-dd'?new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(d):new Intl.DateTimeFormat('en-US',{timeZone:tz,hour:'numeric',minute:'2-digit'}).format(d)};
