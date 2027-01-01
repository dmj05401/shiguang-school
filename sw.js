const prefix='sg-share-'+self.registration.scope+'-',current=prefix+'c32b2245f0be97ae13',shell=["开始学习.html", "app.webmanifest", "网页版/school.js", "网页版/school.css", "网页版/app192.png", "网页版/app512.png", "使用说明与迭代计划.html", "微信小程序/images/book.png", "微信小程序/images/bookon.png", "微信小程序/images/diagram-abc.png", "微信小程序/images/diagram-angle.png", "微信小程序/images/diagram-axis.png", "微信小程序/images/diagram-boxes.png", "微信小程序/images/diagram-mid.png", "微信小程序/images/diagram-multi.png", "微信小程序/images/diagram-net.png", "微信小程序/images/diagram-stack.png", "微信小程序/images/diagram-straight.png", "微信小程序/images/explore.png", "微信小程序/images/grade0.png", "微信小程序/images/grade2.png", "微信小程序/images/grade7.png", "微信小程序/images/home.png", "微信小程序/images/homeon.png", "微信小程序/images/pet.png", "微信小程序/images/pet0.png", "微信小程序/images/pet1.png", "微信小程序/images/pet2.png", "微信小程序/images/peton.png", "微信小程序/images/play.png", "微信小程序/images/playon.png", "微信小程序/images/report.png", "微信小程序/images/reporton.png", "微信小程序/images/search.png", "微信小程序/images/searchon.png", "微信小程序/images/sky.png", "微信小程序/images/star.png", "微信小程序/images/staron.png", "微信小程序/images/subb.png", "微信小程序/images/subc.png", "微信小程序/images/subd.png", "微信小程序/images/sube.png", "微信小程序/images/subg.png", "微信小程序/images/subh.png", "微信小程序/images/subl.png", "微信小程序/images/subm.png", "微信小程序/images/subp.png", "微信小程序/images/subx.png", "微信小程序/images/voice.png", "微信小程序/images/voiceon.png", "微信小程序/images/wrong.png", "微信小程序/images/wrongon.png"]
self.addEventListener('install',e=>e.waitUntil(caches.open(current).then(c=>c.addAll(shell.map(x=>new Request(new URL(x,self.registration.scope),{cache:'reload'}))))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith(prefix)&&x!==current).map(x=>caches.delete(x)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 let r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('Authorization')||/^\/(v1|admin|manage|pair|pairing|unpair|session|family\.cer)(\/|$)/.test(u.pathname)||r.headers.has('Range')&&!u.pathname.endsWith('.mp3'))return
 if(!u.pathname.endsWith('.mp3')){e.respondWith(caches.open(current).then(async c=>(await c.match(r))||fetch(r)));return}
 e.respondWith(caches.open(current).then(async c=>{
 let req=new Request(r.url),found=await c.match(req)
 if(!found){found=await fetch(req);if(found.ok&&found.status===200)await c.put(req,found.clone())}
 return found
 }))
})

self.addEventListener('message',e=>{if(e.data==='activate')e.waitUntil(self.skipWaiting())})
