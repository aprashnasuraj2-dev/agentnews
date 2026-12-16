/** Per-browser cache for public read-only snapshots; never schedules a request. */
export function publicSnapshotCache<T>(options:{
 key:string; load:()=>Promise<unknown>; valid:(value:unknown)=>value is T;
 freshMs?:number; storedMs?:number; maxChars?:number; onRead?:(value:T)=>void;
}){
 const freshMs=options.freshMs??300_000,storedMs=options.storedMs??86_400_000,maxChars=options.maxChars??2_000_000;
 let memory:{value:T;savedAt:number}|undefined, pending:Promise<T>|undefined;
 let restored=false;
 function restore(){
  if(restored||typeof window==='undefined')return;
  restored=true;
  try{
   const raw=window.sessionStorage.getItem(options.key);
   if(raw&&raw.length<=maxChars){
    const data=JSON.parse(raw);
    const age=Date.now()-data.savedAt;
    if(typeof data.savedAt==='number'&&Number.isFinite(age)&&age>=0&&age<=storedMs&&options.valid(data.value))memory=data;
   }
  }catch{/* Storage can be unavailable; the network path remains usable. */}
 }
 return async function read(signal?:AbortSignal):Promise<T>{
  signal?.throwIfAborted();
  restore();
  const now=Date.now(),lastGood=memory&&now-memory.savedAt<=storedMs?memory:undefined;
  if(lastGood&&(now-lastGood.savedAt<freshMs||(typeof navigator!=='undefined'&&navigator.onLine===false))){
   options.onRead?.(lastGood.value);
   return lastGood.value;
  }
  if(!pending)pending=Promise.resolve().then(options.load).then(value=>{
   if(!options.valid(value))throw new Error('Invalid public snapshot');
   // Some edge failure paths respond successfully with a synthetic empty version.
   // Keep the prior edition unless the empty snapshot has a newer publisher timestamp.
   const previous=lastGood?.value as {items?:unknown[];generated_at?:number}|undefined;
   const incoming=value as {items?:unknown[];generated_at?:number;version?:string};
   if(previous?.items?.length&&incoming.items?.length===0&&!(Number(incoming.generated_at)>Number(previous.generated_at||0)&&Number(incoming.generated_at)>0&&incoming.version))return lastGood!.value;
   memory={value,savedAt:Date.now()};
   try{const raw=JSON.stringify(memory);if(raw.length<=maxChars&&typeof window!=='undefined')window.sessionStorage.setItem(options.key,raw)}catch{/* optional storage */}
   return value;
  }).catch(error=>{if(lastGood)return lastGood.value;throw error}).finally(()=>{pending=undefined});
  const value=await pending;
  signal?.throwIfAborted();
  options.onRead?.(value);
  return value;
 };
}
