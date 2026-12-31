// ONNX Runtime runs off the UI thread. Only the model is fetched, never the text.
importScripts('./ort.wasm.min.js','./pronounce.js')
ort.env.wasm.numThreads=1
ort.env.wasm.wasmPaths=new URL('./',location.href).href
const remote='https://huggingface.co/csukuangfj/vits-zh-hf-fanchen-C/resolve/main/vits-zh-hf-fanchen-C.onnx'
const cacheKey=new URL('fanchen-77c4bf60.onnx',location.href).href
// Cache Storage requires HTTPS. LAN phones use IndexedDB instead.
function disk(value){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('teacher-weights',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('models')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('models',value?'readwrite':'readonly'),store=tx.objectStore('models')
   const op=value?store.put(value,cacheKey):store.get(cacheKey)
   tx.oncomplete=()=>{db.close();resolve(op.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
async function download(url,local){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),180000)
 try{
  const r=await fetch(url,{credentials:local?'same-origin':'omit',referrerPolicy:'no-referrer',signal:controller.signal})
  if(!r.ok)throw Error('下载失败')
  return new Response(await r.arrayBuffer())
 }finally{clearTimeout(timer)}
}
let persisted=false
async function weights(file){
 const local=location.protocol==='http:'||location.port==='8764'
 const cache=await self.caches?.open('teacher-model-1').catch(()=>null)
 let stored=!file&&await cache?.match(cacheKey).catch(()=>null)
 if(!file&&!stored){
  const data=await disk().catch(()=>null)
  if(data)stored=new Response(data)
 }
 let res=file?new Response(file):stored
 if(!res)res=local?await download('./model.onnx',true):await download(remote.replace('huggingface.co','hf-mirror.com'),false).catch(()=>download(remote,false))
 const bytes=await res.arrayBuffer()
 if(bytes.byteLength!==121266652)throw Error('模型大小不符')
 if(self.crypto.subtle){
  const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
  if(id!=='77c4bf60602d7d83f0e320063d15655e3bfc51d25b728d727203cd13e77521ab')throw Error('模型校验未通过')
 }else if(file)throw Error('请在 HTTPS 页面导入')
 persisted=!!stored
 if(!stored){
  try{await cache.put(cacheKey,new Response(bytes));persisted=true}
  catch{await disk(bytes).then(()=>persisted=true,()=>{})}
 }
 return new Uint8Array(bytes)
}
let active,loading
const float=x=>new ort.Tensor('float32',Float32Array.of(x),[1])
async function render(session,text){
 const ids=[0]
 for(let n=0;n<text.length;){
  let word=text[n]
  for(let i=Math.min(4,text.length-n);i>1;i--){
   const s=text.slice(n,n+i)
   if(phones[s]){word=s;break}
  }
  n+=word.length
  if(!phones[word]){if(/[\u4e00-\u9fff]/.test(word))throw Error('字典外读音');continue}
  for(const id of phones[word])ids.push(id,0)
 }
 if(ids.length<5)throw Error('内容太短')
 const x=new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length])
 const result=await session.run({x,x_length:new ort.Tensor('int64',BigInt64Array.of(BigInt(ids.length)),[1]),sid:new ort.Tensor('int64',BigInt64Array.of(1n),[1]),noise_scale:float(.45),noise_scale_w:float(.5),length_scale:float(1/.95)})
 return result.y.data.slice()
}
let pending=Promise.resolve()
let prepared
onmessage=({data:{id,text,file,warm}})=>{
 if(warm){
  prepared=weights().catch(e=>{prepared=null;throw e})
  prepared.then(()=>{if(persisted)prepared=null;postMessage({warm:true})},()=>postMessage({warmError:true}))
  return
 }
 active=id
 if(text==null)return
 if(file)loading=null
 pending=pending.then(async()=>{
  if(active!==id)return
  if(!loading){const bytesPromise=file?weights(file):prepared||weights();prepared=null;loading=bytesPromise.then(bytes=>ort.InferenceSession.create(bytes,{executionProviders:['wasm']})).catch(e=>{loading=null;throw e})}
  const session=await loading
  if(active!==id)return
  if(!text)return postMessage({id,ready:true})
  const parts=text.match(/[^。！？]{1,42}[。！？]?/g)
  if(!parts)throw Error('没有可读内容')
  for(const [i,t] of parts.entries()){
   if(active!==id)return
   const pcm=await render(session,t)
   if(active===id)postMessage({id,pcm,last:i===parts.length-1},[pcm.buffer])
  }
 }).catch(e=>postMessage({id,error:String(e.message).slice(0,150)}))
}

