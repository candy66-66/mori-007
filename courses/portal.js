const Campus=(()=>{
function library(){
 return Promise.all(courseBooks.map(async book=>({...book,lessons:await book.catalog()})))
}
async function overview(rev,mode){
 const books=await library()
 if(rev!==revision)return
 if(mode==='notes'){
  const rows=books.flatMap(({slug,title,lessons,read})=>lessons
   .filter(t=>['memo','mark','done'].some(k=>read(k+t.id)))
   .map(t=>`<a class="campChapter" href="#${slug}/${t.id}"><i>${t.id}</i><span>${title} · ${esc(t.title)}<small>${esc(read('memo'+t.id))}</small></span><b>${read('mark'+t.id)?'★ ':''}${read('done'+t.id)?'✓':'›'}</b></a>`))
  app.innerHTML=`<div class="campTitle"><h1>阅读与笔记</h1><a class="primary" href="#history">算法提交与草稿 →</a></div><div class="campList">${rows.join('')||'还没有阅读笔记。每讲末尾可以记下问题。'}</div>`
  return
 }
 const q=db.qs.find(t=>!solved(t))||db.qs[0],ac=db.qs.filter(solved).length
 const courses=books.map(({slug,title,code,read,lessons})=>({
  slug,title,code,total:lessons.length,done:lessons.filter(t=>read('done'+t.id)).length,
  last:lessons.find(t=>t.id===read('last'))||lessons[0]
 }))
 const wall=(code,name,href,hint,n,total,label,links='')=>`
 <section class="wall"><i class="blade"></i>
  <canvas aria-hidden="true"></canvas>
  <div class="details">
   <small>${code}</small><h2><a href="${href}">${name}</a></h2>
   <p title="${esc(hint)}">${esc(hint)}</p>
   <div class="meter"><div><i style="width:${100*n/total}%"></i></div>${n} / ${total}</div>
   <div class="paths"><a href="${href}" aria-label="${label} · ${name}">${label}${icon('arrow')}</a>${links}</div>
  </div>
 </section>`
 const short={co:'计组',os:'系统',cn:'计网'}
 const stats=[`算法 ${ac} / ${db.qs.length} 题`,...courses.map(c=>`${short[c.slug]} ${c.done} / ${c.total} 讲`),`收藏 ${db.flags.length} 题`]
 app.innerHTML=`<div class="walls">
 ${wall('01 / ALGORITHMS','算法训练','#train','第 '+pad(q.id)+' 题 · '+q.title,ac,db.qs.length,'进入训练',`<a href="#q${q.id}">继续练习</a><a href="#topics">按专题</a>`)}
 ${courses.map(({slug,title,code,last,done,total},i)=>wall('0'+(i+2)+' / '+code,title,'#'+slug,'第 '+last.id+' 讲 · '+last.title,done,total,'继续阅读')).join('')}
 </div><footer class="stats"><span>${stats.map(s=>'<span>'+s+'</span>').join(' · ')}</span><button><kbd>Ctrl K</kbd> 搜索</button></footer>`
 Stage.enter(app,quickSearch)
}
async function quickSearch(){
 const rev=revision,books=await library()
 if(rev!==revision||modal.open||db.active)return
 const current=books.find(b=>location.hash.split('/')[0]==='#'+b.slug&&document.querySelector('.osMain'))
 pop(`<input class="lookup" aria-label="全站搜索" placeholder="搜索讲次、算法题或笔记">${current?'<button class="searchBook">在《'+current.title+'》中搜索全文</button>':''}<div class="matches"></div>`)
 const input=modal.querySelector('.lookup'),results=modal.querySelector('.matches')
 if(current)modal.querySelector('.searchBook').onclick=()=>{modal.close();current.find(input.value)}
 const items=[
  ['notes','阅读与笔记','学习记录 笔记汇总'],
  ...books.flatMap(({slug,title,code,lessons,read})=>lessons.map(t=>[
   slug+'/'+t.id,title+' · 第 '+t.id+' 讲 · '+t.title,
   [code,slug+t.id,slug==='cn'?'计网':slug==='co'?'计组':'系统',...Object.keys(t.terms||{}),read('memo'+t.id)].join(' ')
  ])),
  ...db.qs.map(t=>['q'+t.id,'第 '+pad(t.id)+' 题 · '+t.title,'算法训练'])
 ]
 const normalize=s=>s.toLowerCase().replace(/\s+/g,'')
 const index=items.map(([id,label,extra])=>({id,label,key:normalize(label+' '+extra)}))
 input.oninput=()=>{
  const query=normalize(input.value)
  results.innerHTML=index.filter(t=>t.key.includes(query)).map(t=>`<a href="#${t.id}">${esc(t.label)}</a>`).join('')||'没有匹配结果'
  results.scrollTop=0
 }
 results.onclick=e=>{if(e.target.closest('a'))modal.close()}
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)results.querySelector('a')?.click()}
 input.oninput()
 input.focus()
}
function training(h){
 const links=h==='history'?[['notes','阅读笔记'],['history','算法提交与草稿']]:[['train','顺序刷题'],['topics','专题练习'],['review','复习夹'],['exam','模拟考试']]
 app.insertAdjacentHTML('afterbegin','<div class="trainLinks">'+links.map(([k,title])=>`<a href="#${k}" class="${k===h?'current':''}">${title}</a>`).join('')+'</div>')
}
return {overview,training,quickSearch}
})()
