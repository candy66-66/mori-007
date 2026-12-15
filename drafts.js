const pendingDrafts=new Map()
function draftKey(p,exam,l){return 'draft:'+exam+':'+p.uid+':'+l}
function draftStatus(key,text){
 if(current&&key===draftKey(current,db.active?.id||0,lang)&&$('#saved'))$('#saved').textContent=text
}
function cachedDraft(p,exam,l){
 const key=draftKey(p,exam,l)
 let disk=p.snapshots?.[l],memory=pendingDrafts.get(key)
 if(memory)return memory.src
 let cache=L[key],edited=Number(L[key+':edited']||0)
 if(cache!=null&&(!disk||!edited||edited>disk.edited)){
  if(cache!==disk?.src)queueDraft(p,exam,l,cache,true,edited||Date.now())
  return cache
 }
 return disk?.src??p.drafts?.[l]
}
async function flushDraft(d,leaving=false){
 clearTimeout(d.timer)
 if(d.sending&&!leaving)return d.sending
 d.sending=(async()=>{
  try{
   let r=await api('save',d.body,leaving)
   if(pendingDrafts.get(d.key)!==d)return
   if(r.stale){draftStatus(d.key,'另有更新，请刷新');pendingDrafts.delete(d.key);return}
   if(!r.edited)throw Error('请重启服务')
   pendingDrafts.delete(d.key)
   if(current?.id===d.body.q&&(db.active?.id||0)===d.body.exam){
    current.snapshots??={}
    current.snapshots[d.body.lang]={src:d.src,edited:r.edited}
   }
   if(L[d.key+':edited']==d.body.edited&&L[d.key]===d.src){delete L[d.key];delete L[d.key+':edited']}
   draftStatus(d.key,'已存本机 '+new Date(r.edited).toTimeString().slice(0,8))
   return true
  }catch(e){
   if(pendingDrafts.get(d.key)!==d)return
   draftStatus(d.key,d.cached?'浏览器暂存 · 待同步':'保存失败，请复制备份')
   d.timer=setTimeout(()=>flushDraft(d),5000)
  }finally{d.sending=null}
 })()
 return d.sending
}
function queueDraft(p,exam,l,src,now=false,edited=Date.now()){
 const key=draftKey(p,exam,l),old=pendingDrafts.get(key)
 if(old)clearTimeout(old.timer)
 const d={key,src,body:{q:p.id,lang:l,exam,src,edited:Math.max(edited,(old?.body.edited||0)+1)}}
 pendingDrafts.set(key,d)
 try{L[key]=src;L[key+':edited']=String(d.body.edited);d.cached=true}catch{}
 draftStatus(key,'保存中…')
 if(now)return flushDraft(d)
 d.timer=setTimeout(()=>flushDraft(d),350)
}
function save(now=false){
 if(editor&&current)return queueDraft(current,db.active?.id||0,lang,editor.getValue(),now)
}
function flushAll(leaving=false){return Promise.all([...pendingDrafts.values()].map(d=>flushDraft(d,leaving)))}
window.addEventListener('pagehide',()=>flushAll(true))
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushAll(true)})
window.addEventListener('online',()=>flushAll())
async function versionsFor(p,restore){
 await flushAll()
 const rows=await api('versions',{q:p.id})
 if(current!==p)return
 pop('<h2>我的代码 · '+pad(p.id)+'</h2><p>每种语言、每场练习保留最近 40 个草稿版本。仅保存在当前浏览器。</p><div id="draftList">'+
 (rows.map(r=>'<button class="record" data-draft="'+r.id+'"><span>'+date(r.edited/1000)+' · '+(r.lang==='c'?'C':'C++')+(r.exam?' · 模考 '+r.exam:'')+'</span><small>'+r.size+' 字</small></button>').join('')||'<p>开始输入后会自动保存。</p>')+'</div><div id="draftPreview"></div>')
 modal.querySelectorAll('[data-draft]').forEach(b=>b.onclick=async()=>{
  const item=await api('snapshot',{q:p.id,rid:+b.dataset.draft})
  const preview=$('#draftPreview')
  if(!preview||current!==p)return
  preview.innerHTML='<pre>'+esc(item.src)+'</pre><button id="restore" class="primary">恢复到编辑器</button>'
  $('#restore').onclick=async()=>{
   if(current!==p)return
   if(!await save(true))return toast('当前草稿尚未保存，请稍后重试')
   modal.close()
   restore(item.lang,item.src)
  }
  preview.scrollIntoView({block:'nearest'})
 })
}
function recentDrafts(rows){
 if(!rows?.length)return ''
 return '<details open><summary>我的草稿 · '+rows.length+'</summary><div id="draftList">'+rows.map(r=>'<a class="record" href="#q'+r.q+'?lang='+r.lang+(r.exam?'&versions=1':'')+'"><span>'+pad(r.q)+'　'+title(db.qs[r.q-1])+'<small>'+date(r.edited/1000)+(r.exam?' · 模考 '+r.exam:'')+'</small></span><b>'+(r.lang==='c'?'C':'C++')+' ›</b></a>').join('')+'</div></details>'
}

function resumePending(questions){
 const byUID=new Map(questions.map(p=>[String(p.uid),p]))
 for(const stamp of Object.keys(L)){
  const parts=/^draft:(\d+):(\d+):(c|cpp):edited$/.exec(stamp)
  if(!parts)continue
  const [,exam,uid,l]=parts,p=byUID.get(uid),key=stamp.slice(0,-7)
  if(p&&L[key]!=null)queueDraft(p,+exam,l,L[key],true,+L[stamp])
 }
}
