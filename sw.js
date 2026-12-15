var PREFIX='masareef-';
var CACHE='masareef-v11';
var ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
/* Patch applied to index.html as it is served, until the same change is made in the file itself:
   a typed account name is marked customName and no migration or label lookup may overwrite it,
   and accounts still carrying a generated name (BANK2 / b2 / بنك 2) are migrated to the generic label. */
var PATCH=[
 ["var ACC_DEFAULT={'acc.bank1':'\u0628\u0646\u0643 1','acc.bank2':'\u0628\u0646\u0643 2','acc.bank3':'\u0628\u0646\u0643 3','acc.bank4':'\u0628\u0646\u0643 4'};",
  "var ACC_DEFAULT={'acc.bank1':'\u0628\u0646\u0643 1','acc.bank2':'\u0628\u0646\u0643 2','acc.bank3':'\u0628\u0646\u0643 3','acc.bank4':'\u0628\u0646\u0643 4'};\nfunction isGeneratedName(n){if(!n)return true;var s=String(n).trim();return /^BANK\\s*\\d+$/i.test(s)||/^b\\d+$/i.test(s)||/^\u0628\u0646\u0643\\s*\\d+$/.test(s);}"],
 ["    if(!a.nameKey && /^[a-z]{2,8}$/.test(String(a.id)) && a.id!=='cash'){\n      var ak=ACC_ORDER[accSlot];accSlot++;\n      if(ak && a.name && a.name.toUpperCase()===String(a.id).toUpperCase()){a.nameKey=ak;a.name=ACC_DEFAULT[ak];}\n    }",
  "    if(a.customName) a.nameKey='';\n    if(!a.customName && !a.nameKey && /^[a-z]{1,8}\\d{0,3}$/i.test(String(a.id)) && String(a.id).toLowerCase()!=='cash'){\n      var ak=ACC_ORDER[accSlot];accSlot++;\n      if(ak && isGeneratedName(a.name)){a.nameKey=ak;a.name=ACC_DEFAULT[ak];}\n    }"],
 ["function accLabel(a){return a?(a.nameKey?t(a.nameKey):a.name):'';}",
  "function accLabel(a){return a?((a.nameKey&&!a.customName)?t(a.nameKey):a.name):'';}"],
 ["function cmName(c){return c.nameKey?t(c.nameKey):(c.name||'');}",
  "function cmName(c){return (c.nameKey&&!c.customName)?t(c.nameKey):(c.name||'');}"],
 ["    if(a){a.name=aname;a.nameKey='';a.type=atype;a.typeKey='';a.opening=round2(opening);}\n    else{state.accounts.push({id:uid(),name:aname,type:atype,opening:round2(opening)});}",
  "    if(a){a.name=aname;a.nameKey='';a.customName=1;a.type=atype;a.typeKey='';a.opening=round2(opening);}\n    else{state.accounts.push({id:uid(),name:aname,customName:1,type:atype,opening:round2(opening)});}"],
 ["      target.name=payload.name;target.nameKey='';target.amount=payload.amount;",
  "      target.name=payload.name;target.nameKey='';target.customName=1;target.amount=payload.amount;"],
 ["      payload.id=uid();\n      state.commitments.push(payload);",
  "      payload.id=uid();payload.customName=1;\n      state.commitments.push(payload);"]
];
function patchHtml(html){
  var out=html;
  for(var i=0;i<PATCH.length;i++){
    if(out.indexOf(PATCH[i][0])>=0) out=out.split(PATCH[i][0]).join(PATCH[i][1]);
  }
  return out;
}
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(ASSETS);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k.indexOf(PREFIX)===0&&k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET') return;
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).then(function(res){
      return res.text().then(function(html){
        var out=patchHtml(html);
        caches.open(CACHE).then(function(c){c.put('./index.html',new Response(out,{headers:{'Content-Type':'text/html; charset=utf-8'}}));});
        return new Response(out,{headers:{'Content-Type':'text/html; charset=utf-8'}});
      });
    }).catch(function(){return caches.open(CACHE).then(function(c){return c.match('./index.html');}).then(function(r){return r||Response.error();});}));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function(c){
    return c.match(e.request).then(function(hit){
      return hit || fetch(e.request).then(function(res){
        var copy=res.clone();
        c.put(e.request,copy);
        return res;
      }).catch(function(){return c.match('./index.html');});
    });
  }));
});
