const $=s=>document.querySelector(s), app=$('#app'),modal=$('#modal'),L=localStorage
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),pad=n=>String(n).padStart(3,'0'),date=t=>new Date(t*1000).toLocaleString('zh-CN',{hour12:false})
const stages=['C 转 C++ 快速入门','CSP 第一题基础','CSP 第二题模拟','链表与二叉树','机考基础巩固','机考算法进阶','CSP 第三题综合','第四、五题选练','算法专题选练','力扣基础专项','四五题强化']
const icons={globe:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM2.5 12h19M12 2.5c-5.6 4.2-5.6 14.8 0 19 5.6-4.2 5.6-14.8 0-19Z',chip:'M5 5H19V19H5ZM9 9H15V15H9ZM8 2V5M12 2V5M16 2V5M8 19V22M12 19V22M16 19V22M2 8H5M2 12H5M2 16H5M19 8H22M19 12H22M19 16H22',grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',book:'M12 6Q6 2 2 5V20Q6 17 12 21Q18 17 22 20V5Q18 2 12 6V21',star:'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',time:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L15 14',history:'M3 11A9 9 0 1 1 5 18M3 5V11H9M12 7V12L15 14',arrow:'M4 12H20M13 5L20 12L13 19',search:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21',check:'M4 12L10 18L21 6',pause:'M8 5V19M16 5V19'}
function icon(k){return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`}
document.querySelectorAll('nav a').forEach((a,i)=>a.innerHTML=icon(['grid','star','chip','book','globe','history'][i])+a.innerHTML)
let T,db,stage=0,pg=0,search='',filter='',editor,current,lang=L.language||'cpp',job,timer,revision=0
function toast(s){clearTimeout(T);$('#toast').textContent=s;$('#toast').className='on';T=setTimeout(()=>$('#toast').className='',3000)}
function pop(html){modal.innerHTML=`<form method="dialog"><button aria-label="关闭">×</button></form>`+html;modal.showModal()}
const api=(()=>{
 const get=(k,initial)=>JSON.parse(L.getItem('mori:'+k)??JSON.stringify(initial))
 const put=(k,v)=>L.setItem('mori:'+k,JSON.stringify(v))
 const fetchJSON=async name=>{
  const r=await fetch('bank/'+name+'.json')
  if(!r.ok)throw Error('题库载入失败，请刷新重试')
  return r.json()
 }
 const catalog=fetchJSON('catalog')
 const bank=new Map()
 const versions=q=>get('versions:'+q,[])
 const now=()=>Math.floor(Date.now()/1000)
 return async (op,d={})=>{
  const qs=await catalog,flags=get('stars',[]),best=get('done',{}),exams=get('exams',[])
  let active=exams.find(e=>!e.ended&&e.deadline>now())||null
  const state=()=>({active,flags,best,count:Object.keys(best).length})
  const q=d.q
  if(op==='init')return {qs,...state()}
  if(op==='start'){
   if(active)return state()
   const pick=rows=>rows[Math.floor(Math.random()*rows.length)].id
   let ids,minutes=240,title='CSP 计时练习'
   if(d.mode==='past'||d.mode==='csp'){
    ids=[1,2,3,4,5].map(j=>pick(qs.filter(p=>d.mode==='past'?p.pid===d.period+'-'+j:p.pid.endsWith('-'+j)&&!p.pid.startsWith('201312'))))
    if(d.mode==='past')title=periodLabel(d.period)
   }else if(d.mode==='advanced'){
    ids=['第四题强化','第五题强化'].map(t=>pick(qs.filter(p=>p.tags.includes(t))))
    minutes=120;title='四五题强化'
   }else{
    const pool=qs.filter(p=>p.multi&&[1,2,3,4,9].includes(p.stage))
    ids=Array.from({length:Math.max(1,Math.min(10,d.n||3))},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0].id)
    minutes=Math.max(1,Math.min(300,d.minutes||120));title='机考训练'
   }
   active={id:Date.now(),deadline:now()+minutes*60,ids,title,done:[]}
   exams.unshift(active);put('exams',exams)
  }else if(op==='end'){
   if(active)active.ended=true
   active=null;put('exams',exams)
  }else if(op==='flag'){
   if(flags.includes(q))flags.splice(flags.indexOf(q),1);else flags.push(q)
   put('stars',flags)
  }else if(op==='done'){
   if(active){
    const a=active.done
    if(a.includes(q))a.splice(a.indexOf(q),1);else a.push(q)
    put('exams',exams)
   }else{
    if(best[q])delete best[q];else best[q]=100
    put('done',best)
   }
  }else if(op==='open'){
   const n=Math.floor((q-1)/40)
   if(!bank.has(n))bank.set(n,await fetchJSON(n))
   const snapshots={}
   for(const v of versions(q))if(v.exam===(active?.id||0))snapshots[v.lang]??=v
   return {...bank.get(n)[(q-1)%40],snapshots}
  }else if(op==='save'){
   const rows=versions(q),same=v=>v.exam===d.exam&&v.lang===d.lang
   const old=rows.find(same)
   if(old?.edited>d.edited)return {stale:true}
   if(old?.src===d.src)rows.splice(rows.indexOf(old),1)
   rows.unshift({...d,id:Date.now()*1000+Math.floor(Math.random()*1000)})
   let n=0
   put('versions:'+q,rows.filter(v=>!same(v)||++n<=40))
   return {edited:d.edited}
  }else if(op==='versions')return versions(q).filter(v=>!active||active.id===v.exam).map(v=>({...v,size:v.src.length}))
  else if(op==='snapshot')return versions(q).find(v=>v.id===d.rid)
  else if(op==='history'){
   const drafts=qs.map(p=>versions(p.id)[0]).filter(Boolean).sort((a,b)=>b.edited-a.edited)
   return {drafts,exams}
  }else throw Error('此功能仅在离线版中提供')
  return state()
 }
})()
window.onunhandledrejection=e=>toast(e.reason?.message||'请刷新页面重试')
let focusTag='',topicQuery='',onlyNew=false,onlyMulti=false,pastYear='',pastSlot='',pastScored=false,pastIDs=[],topicOrder=[],homeY=0,tagY=0
const solved=p=>db.best[p.id]===100,flag=p=>db.flags.includes(p.id),source=p=>p.pid.startsWith('CSES')?'CSES '+p.pid.slice(4):p.pid.startsWith('LC')?'力扣 '+p.pid.slice(2):p.pid.startsWith('P')?'洛谷 '+p.pid:(p.pid.startsWith('201312')?'模拟卷 ':'CCF CSP ')+p.pid
function mark(p){let b=db.best[p.id];return b===100?`<em class="green">已完成</em>`:b!=null?`<em>${p.multi?b+' 分':'待重试'}</em>`:'<span class="muted">未开始</span>'}
function title(p){return esc(p.title.replace(/^\[[^\]]+\]\s*/,'').replace(/^【[^】]+】/,''))}
function link(p){return `<a class="row" href="#q${p.id}${focusTag?"?tag="+encodeURIComponent(focusTag):""}"><small>${pad(p.id)}</small><div><strong>${title(p)} ${flag(p)?'★':''}</strong><small>${source(p)} · ${p.multi?p.count+' 个测试点':'样例练习'} · ${p.basic===2?'双语子任务解':p.basic?'双语解 · C 版限小数据':p.hand?'手写双解':'已有双语解'}</small></div><span class="topic">${esc(focusTag||p.tags[0])}</span>${mark(p)}<b>›</b></a>`}
function home(review){
 focusTag=''
 const a=db.qs,n=a.filter(solved).length,ac=a.filter(q=>q.multi&&solved(q)).length,p=a.find(q=>!solved(q)&&q.stage<7)||a.find(q=>!solved(q))||a[0]
 app.innerHTML=`${review?'<h1>复习夹</h1><p>收藏的题和提交后还没通过的题都在这里。</p>':`<section class="hero"><div class="goal"><i></i> 2027 年 9 月　·　CSP 300 分计划</div>
 <h1>${n?'今天，接着练吧！':'从 A + B 开始吧！'}</h1><p>第 ${pad(p.id)} 题　/　${esc(p.group)}　·　${p.num} / ${p.total}</p>
 <a href="#q${p.id}" class="primary">${n?'继续练习':'开始第一题'} ${icon('arrow')}</a><a class="mockExam" href="#exam">${icon('time')} 模拟考试</a><canvas class="complexity" aria-hidden="true"></canvas><div class="trainMeter"><i style="width:${100*n/a.length}%"></i></div></section>`}
 <div class="shelf"><aside><div class="sidehead"><b>学习路线</b><small>${n} / ${a.length}</small></div><progress max="${a.length}" value="${n}"></progress><div class="breakdown">多点通过 ${ac}　·　样例通过 ${n-ac}</div>
 ${stages.map((s,i)=>{let b=a.filter(x=>x.stage===i);return `<button class="stage ${stage===i?'sel':''}" data-s="${i}"><i>${String(i+1).padStart(2,'0')}</i><div>${s}<small>${pad(b[0].id)} – ${pad(b.at(-1).id)}　·　${b.filter(solved).length}/${b.length} 题</small></div></button>`}).join('')}</aside>
 <section class="list"><div class="between"><h2 id="book"></h2><label class="search">${icon('search')}<input placeholder="题号、题名、知识点" value="${esc(search)}"></label></div>
 <div class="jump"><form id="jump">直达第 <input type="number" min="1" max="${a.length}" placeholder="题号" required> 题 <button>前往 ↗</button></form><a href="#history">我的草稿与记录 ›</a><a href="#topics">按知识点选题 ›</a></div><div class="filters">${['全部','未开始','待重试','已完成','多点评测','CSP 历年卷','手写双解','四五题强化'].map((s,i)=>`<button data-f="${i}">${s}</button>`).join('')}</div><div id="cspTools" class="examopts" hidden></div><div class="challenge" hidden></div><div id="rows"></div></section></div>`
 if(!review)Stage.train(app.querySelector('.complexity'))
 Campus.training(review?'review':'train')
 $('#jump').onsubmit=e=>{e.preventDefault();location.hash='q'+$('#jump input').value}
 const tools=$('#cspTools')
 tools.innerHTML='<select id="round" aria-label="选择认证场次"><option value="">所有场次</option>'+periods().map(y=>'<option value="'+y+'">'+periodLabel(y)+'</option>').join('')+'</select><select id="slot" aria-label="选择卷内题号"><option value="">所有题位</option>'+Array.from('一二三四五',(x,j)=>'<option value="'+(j+1)+'">第'+x+'题</option>').join('')+'</select><label><input type="checkbox" id="pastScored"> 只练多点题</label>'
 $('#round').value=pastYear;$('#slot').value=pastSlot;$('#pastScored').checked=pastScored
 tools.onchange=list
 function list(){
 let b=a.filter(q=>(review?flag(q)||db.best[q.id]!=null&&!solved(q):search||filter>=5||q.stage===stage)&&(!search||(pad(q.id)+' '+q.title+' '+q.group+' '+q.pid+' '+q.tags.join(' ')).toLowerCase().includes(search.toLowerCase()))&&[true,db.best[q.id]==null,db.best[q.id]!=null&&!solved(q),solved(q),q.multi,q.pid.includes('-'),q.hand,q.stage===10][+filter])
 tools.hidden=filter!=5
 const challenge=$('.challenge')
 challenge.hidden=review||!(filter==7||(!search&&filter<5&&[7,10].includes(stage)))
 if(!challenge.hidden)challenge.innerHTML='<b>第四、五题专项</b><p>先练单项算法，再做历年整题。强化题选自 CSES，分组按训练目标划分。</p>'+chips(['第四题强化','第五题强化','区间数据结构','树上算法','高级图论','进阶动态规划','CSP 第四题','CSP 第五题'])
 if(filter==5){
  const y=pastYear=$('#round').value,j=pastSlot=$('#slot').value
  pastScored=$('#pastScored').checked
  b=b.filter(q=>(!y||q.pid.startsWith(y))&&(!j||q.pid.endsWith('-'+j))&&(!pastScored||q.multi))
  if(y)b.sort((x,y)=>x.pid.localeCompare(y.pid))
 }
 pastIDs=b.map(x=>x.id)
 document.querySelectorAll('[data-f]').forEach(e=>e.classList.toggle('sel',e.dataset.f==+filter))
 $('#book').textContent=review?'回顾练习':search||filter>=5?'全册检索 · '+b.length:stages[stage]
 
 $('#rows').innerHTML=b.map(link).join('')||'<p class="empty">这里还没有题目。</p>'

 }
 $('.search input').oninput=e=>{pg=0;search=e.target.value.trim();list()}
 document.querySelectorAll('[data-s]').forEach(e=>e.onclick=()=>{pg=0;search=filter='';stage=+e.dataset.s;if(review)location.hash='train';else {home(false);$('.shelf').scrollIntoView()}})
 document.querySelectorAll('[data-f]').forEach(e=>e.onclick=()=>{pg=0;filter=e.dataset.f;list()});list()
}
function md(t){
 let parts=[]
 // Keep shell variables and packet diagrams inside code out of the math renderer.
 let raw=t.replace(/```[\s\S]*?```|`[^`\n]*`|\$\$([\s\S]+?)\$\$|\$([^\n$]+?)\$/g,(s,a,b)=>{
  if(s.startsWith('`'))return s
  parts.push(katex.renderToString(a||b,{displayMode:!!a,throwOnError:false,trust:false}))
  return 'KATEXPLACE'+(parts.length-1)+'END'
 })
 return DOMPurify.sanitize(marked.parse(raw),{FORBID_TAGS:['img','style','form','input','iframe','button'],FORBID_ATTR:['style','id']}).replace(/KATEXPLACE(\d+)END/g,(_,n)=>parts[n]||'')
}
const skeleton=l=>l==='cpp'?'#include <iostream>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n':'#include <stdio.h>\n\nint main(void) {\n    \n    return 0;\n}\n'
function result(a,p){
 let s={CE:'编译错误',RE:'运行错误',WA:'答案错误',TLE:'时间超限',MLE:'内存超限',OLE:'输出超限',AC:'全部通过',SAMPLE:'样例通过',OK:'运行完成'}
 let d=a.detail
 return `<div class="between"><b class="${['OK','AC','SAMPLE'].includes(a.status)?'green':'red'}">${s[a.status]} · ${a.status}</b>${a.ms!=null?a.ms+' ms · '+a.mb+' MB':p.multi?a.score+' / 100 分':'仅验证样例'}</div>`+
 (a.actual!=null?`<pre>${esc(a.actual)||'（没有输出）'}${esc(a.stderr)}</pre>`:'')+
 (a.info?`<pre>${esc(a.info)}</pre>`:'')+(a.points?.length?`<table><tr><th>测试点</th><th>结果</th><th>用时</th><th>峰值内存</th><th>得分</th></tr>${a.points.map((v,i)=>`<tr><td>#${i+1}</td><td class="${v.status==='AC'?'green':'red'}">${v.status}</td><td>${v.ms} ms</td><td>${v.mb} MB</td><td>${p.multi?v.earn+' / '+v.value:'—'}</td></tr>`).join('')}</table>`:'')+
 (d?`<details open><summary>首个失败点 #${d.number} · 退出码 ${d.exit}</summary>输入<pre>${esc(d.input)}</pre>期望<pre>${esc(d.expected)}</pre>实际<pre>${esc(d.actual)||'（没有输出）'}${esc(d.stderr)}</pre></details>`:'')
}

async function practice(id,rev){
 await flushAll();if(rev!==revision)return
 let p=await api('open',{q:id});if(rev!==revision)return
 current=p;let ex=db.active,ids=ex?.ids||(!focusTag&&filter>=5&&pastIDs.includes(id)?pastIDs:focusTag&&topicOrder.includes(id)?topicOrder:db.qs.filter(x=>!focusTag||x.tags.includes(focusTag)).sort((a,b)=>/^CSP [0-9]{6}$/.test(focusTag)?a.pid.localeCompare(b.pid):focusTag?focusTag==='手写双解'?a.id-b.id:Number(b.stage===3)-Number(a.stage===3):0).map(x=>x.id)),i=ids.indexOf(id),next=ids[i+1]
 const tail=focusTag?'?tag='+encodeURIComponent(focusTag):''
 app.innerHTML=`<div class="between subnav"><a href="${ex?'#exam':focusTag?'#topics/'+encodeURIComponent(focusTag):'#train'}">‹　${ex?'返回试卷':focusTag?'返回'+focusTag:'返回练习册'}</a><span id="clock">${ex?'':focusTag?focusTag+'　·　'+(i+1)+' / '+ids.length:p.group+'　·　第 '+p.num+' / '+p.total+' 题'}</span><div>${i>0?`<a href="#q${ids[i-1]}${tail}">上一题</a>　`:''}${next?`<a href="#q${next}${tail}">下一题 ›</a>`:''}</div></div>
 <div class="studio"><section class="paper"><div class="tabs"><button class="sel">题目</button>${ex?'':`<button>知识点</button><button>题解</button><button>练习记录</button><button id="star" title="收藏">${flag(p)?'★':'☆'}</button>`}</div><article id="statement"></article></section>
 <section class="paper editor"><div class="between edhead"><button id="myCode">我的代码</button><small id="saved">自动保存</small><select id="lang"><option value="cpp">C++17</option><option value="c">C17</option></select></div><div id="code"></div><div class="action"><button id="sample">填入样例</button><button id="run">复制代码</button><button id="submit" class="primary">标记完成</button></div>
 <section class="console"><b>自测输入</b><textarea id="input" spellcheck="false"></textarea><div id="output">可复制代码在本地编译，本站不运行访客提交的程序。</div></section></section></div>`
 if(ex)countdown()
 function tab(j){
 let box=$('#statement');box.scrollTop=0
 document.querySelectorAll('.tabs button:not(#star)').forEach((e,k)=>e.classList.toggle('sel',j===k))
 if(j===0)box.innerHTML=`<div class="origin"><a target="_blank" rel="noopener" href="${esc(p.url)}">${source(p)} · 查看原题 ↗</a>　·　${p.sec} s　/　${p.mem} MB</div><h2>${pad(id)}　${title(p)}</h2>
 <p class="note">浏览器练习 · 进度仅保存在本机${ex?'':'　·　'+(p.partial?'C / C++ 子任务解':p.cPartial?'C / C++ 双解，C 版限小数据':'C / C++ 双解')}</p>
 ${p.tip&&!ex?`<details class="hint" ${id<=30?'open':''}><summary>这组练什么</summary>${esc(p.tip)}</details>`:''}${!ex?chips(p.tags.filter(t=>t!=="双语参考解")):''}${md(p.desc)}
 ${(p.samples||[p.sample]).map(([x,y],i)=>'<h3>样例输入 '+(i+1)+'</h3><pre>'+esc(x)+'</pre><h3>样例输出 '+(i+1)+'</h3><pre>'+esc(y)+'</pre>').join('')}`
 if(j===1){let sameGroup=db.qs.filter(t=>focusTag?t.tags.includes(focusTag):t.stage===p.stage&&t.group===p.group);box.innerHTML=`<h2>${esc(focusTag||p.group)}</h2><p>${esc(p.tip)}</p>${sameGroup.map(link).join('')}`}
 if(j===2){
 box.innerHTML=`<h2>解题思路</h2><p id="scope" class="note" hidden></p>${md(p.idea)}${p.cost?'<p>时间复杂度 O('+esc(p.cost.split('，')[0])+')'+esc(p.cost.slice(p.cost.split('，')[0].length))+'</p>':''}<div class="between"><h3>参考代码</h3><select aria-label="参考解语言" id="answerlang"><option value="cpp">C++17</option>${p.c?'<option value="c">C17</option>':''}</select><button id="copy">复制</button></div><small>${p.c?'双语参考解':'仅提供 C++ 参考解'}${p.credit?' · '+esc(p.credit):''}${p.partial?' · 基础解法，较大数据可能超时':''}</small><pre id="answer"></pre>`
 let sel=$('#answerlang');sel.value=p[lang]?lang:'cpp';sel.onchange=()=>{
  const c=sel.value==='c',scope=$('#scope')
  scope.hidden=!(c&&p.cNote||p.cPartial)
  scope.textContent=c?(p.cPartial?'C17 子任务解，仅适合小数据。':'C17 思路　')+(p.cNote||''):'本题的 C17 版仅适合小数据。'
  $('#answer').textContent=p[sel.value]
 };sel.onchange()
 $('#copy').onclick=async()=>{await navigator.clipboard.writeText(p[sel.value]);toast('已复制代码')}
 }
 if(j===3)historyList(box,id)
 }
 tab(0)
 document.querySelectorAll('.tabs button:not(#star)').forEach((e,k)=>e.onclick=()=>tab(k))
 if(!ex)$('#star').onclick=async()=>{Object.assign(db,await api('flag',{q:id}));$('#star').textContent=flag(p)?'★':'☆'}
 const options=new URLSearchParams(location.hash.split('?')[1])
 const preferred=options.get('lang')||L['language:'+(ex?.id||0)+':'+p.uid]||Object.entries(p.snapshots||{}).sort((a,b)=>b[1].edited-a[1].edited)[0]?.[0]
 if(['c','cpp'].includes(preferred))lang=preferred
 function switchCode(){
 $('#lang').value=lang
 const initial=cachedDraft(p,ex?.id||0,lang)
 $('#saved').textContent=initial==null?'自动保存':'已恢复草稿'
 $('#code').innerHTML=''
 editor=CodeMirror($('#code'),{mode:lang==='cpp'?'text/x-c++src':'text/x-csrc',value:initial??p['starter'+lang]??skeleton(lang),lineNumbers:true,indentUnit:4,tabSize:4,autoCloseBrackets:true,matchBrackets:true,extraKeys:{Tab:cm=>cm.replaceSelection('    '),'Ctrl-Enter':()=>$('#run').click(),'Ctrl-S':()=>{save(true).then(ok=>{if(ok)toast('已存本机')})}}})
 editor.on('change',()=>save())
 }
 function choose(l){
  flushAll()
  lang=L.language=L['language:'+(ex?.id||0)+':'+p.uid]=l
  switchCode()
 }
 switchCode();$('#lang').onchange=e=>choose(e.target.value)
 $('#myCode').onclick=()=>versionsFor(p,(l,src)=>{choose(l);editor.setValue(src);save(true)})
 if(options.has('versions')&&!ex)$('#myCode').onclick()
 if(options.has('lang')){
  L['language:'+(ex?.id||0)+':'+p.uid]=lang
  history.replaceState(null,'','#q'+id)
 }
 $('#input').value=p.sample[0];$('#sample').onclick=()=>$('#input').value=p.sample[0]
 $('#run').onclick=async()=>{await navigator.clipboard.writeText(editor.getValue());toast('已复制代码，可在本地编译')}
 const button=$('#submit')
 const refreshDone=()=>button.textContent=(db.active?db.active.done.includes(id):solved(p))?'撤销完成':'标记完成'
 refreshDone()
 button.onclick=async()=>{
  await save(true)
  Object.assign(db,await api('done',{q:id}))
  refreshDone()
  toast('已更新本机进度')
 }

}
function countdown(){
 const show=()=>{let t=Math.max(0,db.active.deadline-Math.floor(Date.now()/1000));if(!t){clearInterval(timer);location.reload();return}$('#clock').textContent='剩余 '+[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(x=>String(x).padStart(2,'0')).join(':')}
 timer=setInterval(show,1000);show()
}
async function historyList(el,q){
 await flushAll()
 const {exams,drafts}=await api('history')
 const done=db.qs.filter(solved)
 el.innerHTML='<h2>练习记录</h2><p>完成状态由自己标记，草稿与记录仅保存在此浏览器。</p>'+
 recentDrafts(drafts.filter(v=>!q||v.q===q))+
 (q?'':exams.map(e=>'<details><summary>'+esc(e.title)+' · 已完成 '+e.done.length+' / '+e.ids.length+'</summary>'+e.ids.map(i=>link(db.qs[i-1])).join('')+'</details>').join('')+
 '<h3>已完成 · '+done.length+'</h3>'+done.map(link).join(''))
}
function periods(){return [...new Set(db.qs.filter(p=>p.pid.includes('-')).map(p=>p.pid.slice(0,6)))].sort().reverse()}
function periodLabel(y){return y==='201312'?'2013 模拟卷':y.slice(0,4)+' 年 '+y.slice(4)+' 月'}
function exam(){
 let e=db.active
 if(e){
 app.innerHTML=`<section class="paper panel"><div class="between"><h2>${e.title}</h2><b id="clock"></b><button id="end">结束考试</button></div><p>本场完成　${e.done.length} / ${e.ids.length}</p>${e.ids.map((id,i)=>`<a class="record" href="#q${id}"><span>${i+1}.　${title(db.qs[id-1])}</span><b>${e.done.includes(id)?"已完成":"继续作答"} ›</b></a>`).join('')}</section>`
 countdown();$('#end').onclick=async()=>{if(confirm('确认交卷？本场记录会保留。')){clearInterval(timer);await flushAll();Object.assign(db,await api('end'));location.hash='history'}};return}
 app.innerHTML=`<section class="paper panel"><h1>模拟考试</h1><p>计时自练，按题标记完成。计时期间隐藏题解，关闭网页后计时继续。</p><h3>CCF CSP · 4 小时</h3><p>每场 5 题。代码可复制到自己的编译器中运行，进度仅保存在本浏览器。</p><select id="period" aria-label="认证场次">${periods().map(y=>'<option value="'+y+'">'+periodLabel(y)+'</option>').join('')}</select> <button class="primary" data-mode="past">按场次开考</button> <button data-mode="csp">随机真题组卷</button><hr><h3>四五题强化 · 2 小时</h3><p>从 CSES 强化题中按第四、第五题训练目标各抽一题。</p><button data-mode="advanced" class="primary">开始强化练习</button><hr><h3>保研机考 · 自选训练</h3><p>从有多点数据的基础与进阶题抽取，不对应特定院校的评分标准。</p><div class="examopts"><input id="minutes" type="number" value="120" min="1" max="300"> 分钟 <input id="n" type="number" value="3" min="1" max="10"> 题 <button data-mode="school" class="primary">开始机考</button></div></section>`
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=async()=>{await flushAll();Object.assign(db,await api('start',{mode:b.dataset.mode,period:$('#period').value,n:+$('#n').value,minutes:+$('#minutes').value}));exam()})
}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!e.altKey&&!e.shiftKey&&db&&!db.active){
  e.preventDefault()
  e.stopPropagation()
  if(!modal.open)Campus.quickSearch()
 }
},true)
async function route(){
 Stage.stop()
 flushAll()
 clearInterval(timer);editor=current=null;let rev=++revision;let [h,params]=location.hash.slice(1).split('?'),i=+h.slice(1);focusTag=new URLSearchParams(params).get('tag')||'';if(db.active||!db.qs[i-1]?.tags.includes(focusTag))focusTag='';if(h.startsWith('topics/')){focusTag=decodeURIComponent(h.slice(7));h='topics'}
 if(h==='papers'){history.replaceState(history.state,'','#');h=''}
 if(db.active&&!db.active.ids.includes(i)){h='exam';focusTag=''}
 if(h==='catalog'){
  h='os'
  history.replaceState(history.state,'','#os')
 }
 const [section,lecture]=h.split('/'),book=courseBooks.find(b=>b.slug===section)
 const tab=!h?'':book?.slug||(['notes','history'].includes(h)?'notes':'train')
 document.querySelectorAll('nav a').forEach(a=>{
  const active=a.getAttribute('href')==='#'+tab
  a.classList.toggle('active',active)
  if(active)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 window.scrollTo(0,0);document.body.classList.toggle('writing',/^q\d+$/.test(h))
 document.body.classList.toggle('reading',!!book)
 courseBooks.forEach(b=>b.leave())
 document.title=book?.title||({'':'首页',train:'算法训练',topics:'专题练习',review:'复习夹',notes:'阅读与笔记',history:'做题记录',exam:'模拟考试'})[h]||db.qs[i-1]?.title||'算法训练'
 if(!h||h==='notes')return Campus.overview(rev,h)
 if(book)return book.open(lecture,rev)
 if(h==='topics'){topicsPage();Campus.training(h);if(focusTag)window.scrollTo(0,tagY)}
 else if(h==='exam'){exam();if(!db.active)Campus.training(h)}
 else if(h==='history'){app.innerHTML='<section class="paper panel"></section>';historyList($('.panel'));Campus.training(h)}
 else if(/^q\d+$/.test(h)&&db.qs[i-1])practice(i,rev)
 else {home(h==='review');if(h==='train'&&homeY)window.scrollTo(0,homeY)}
}
api('init').then(async d=>{db=d;resumePending(d.qs);await flushAll();stage=(d.qs.find(q=>!solved(q))||d.qs[0]).stage;window.onhashchange=route;route()})


const areas=[
 ['第四、五题强化','四五题强化 第四题强化 第五题强化 区间数据结构 树上算法 高级图论 进阶动态规划'],
 ['手写题解与基础专项','手写双解 力扣专项 双指针与滑动窗口 字符串与栈 滑动窗口'],
 ['语言与基础','C++ 入门 STL 模拟 枚举 数学 排序 字符串 高精度 进制 素数判断'.replace('C++ 入门','C++_入门')],
 ['线性结构','链表 双指针 栈 队列 单调栈 单调队列 堆与优先队列 哈希'],
 ['树与递归','二叉树 二叉树递归 树的遍历 递归 树 树形DP 字典树 平衡树 树状数组 线段树 懒标记 最近公共祖先 树上差分 换根DP 树链剖分 点分治'],
 ['常用技巧','前缀和 差分 二分 贪心 离散化 位运算 分治'],
 ['搜索与图论','搜索 DFS BFS 图论 并查集 最短路 生成树 拓扑排序 分层图 K短路 正环判定 强连通分量 网络流'],
 ['动态规划','递推 动态规划 背包 记忆化搜索 区间DP 状态压缩 轮廓线DP 数位DP'],
 
 ['历年认证','CSP_真题 CSP_第一题 CSP_第二题 CSP_第三题 CSP_第四题 CSP_第五题']
]
function chips(tags){return `<div class="chips">${tags.map(t=>`<a href="#topics/${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</div>`}
function topicsPage(){
 let all=db.qs,names=[...new Set(all.flatMap(p=>p.tags))].filter(t=>t!=="双语参考解"),pool=t=>all.filter(p=>p.tags.includes(t))
 if(!names.includes(focusTag))focusTag=''
 if(focusTag){
 let rows=pool(focusTag).sort((a,b)=>/^CSP [0-9]{6}$/.test(focusTag)?a.pid.localeCompare(b.pid):focusTag==='手写双解'?a.id-b.id:Number(b.stage===3)-Number(a.stage===3))
 app.innerHTML=`<section class="paper panel topicPage"><div class="between"><a href="#topics">‹ 所有专题</a><label><input type="checkbox" id="only" ${onlyNew?'checked':''}> 只看未完成</label><label><input id="multi" type="checkbox" ${onlyMulti?'checked':''}> 只练多点题</label></div><h1>${esc(focusTag)}</h1><p>已练完 ${rows.filter(solved).length} / ${rows.length} 题　·　${rows.filter(x=>x.multi).length} 道多点评测</p><div id="topiclist"></div></section>`
 function show(){
 const list=rows.filter(p=>(!onlyNew||!solved(p))&&(!onlyMulti||p.multi));topicOrder=list.map(p=>p.id)
 $('#topiclist').innerHTML=list.map(link).join('')||'<p>没有符合筛选条件的题目，试试取消筛选。</p>'
 }
 $('#multi').onchange=e=>{onlyMulti=e.target.checked;show()};$('#only').onchange=e=>{onlyNew=e.target.checked;show()};show()
 return
 }
 app.innerHTML=`<section class="paper panel topicPage"><div class="between"><h1>专题练习</h1><label class="search">${icon('search')}<input placeholder="找标签，例如链表" value="${esc(topicQuery)}"></label></div><p>选一个知识点，连续练完同一组题。数字表示已完成 / 总题数。</p><div id="groups"></div></section>`
 function show(){
 let used=new Set()
 function group(name,names){
 let tags=names.filter(t=>pool(t).length&&t.toLowerCase().includes(topicQuery.toLowerCase()))
 if(!tags.length)return ''
 return `<h3>${esc(name)}</h3><div class="taggrid">${tags.map(t=>{used.add(t);let a=pool(t);return `<a href="#topics/${encodeURIComponent(t)}"><b>${esc(t)}</b><small>${a.filter(solved).length} / ${a.length}</small></a>`}).join('')}</div>`
 }
 let html=areas.map(([name,t])=>group(name,t.split(' ').map(k=>k.replace('_',' ')))).join('')
 html+=group('按场次练习 · 43 场认证与 1 套模拟卷',periods().map(y=>'CSP '+y))
 html+=group('更多考点',names.filter(t=>!used.has(t)&&(topicQuery||pool(t).length>=3)))
 $('#groups').innerHTML=html||'<p>暂时没有这个标签。</p>'
 }
 $('.search input').oninput=e=>{topicQuery=e.target.value.trim();show()};show()
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a)return
 if(a.hash.startsWith('#topics/')&&!a.closest('.subnav')){tagY=0;topicOrder=[]}
 if(a.classList.contains('row')||a.closest('.hero')){
  if(location.hash.startsWith('#topics/'))tagY=window.scrollY
  else if(location.hash==='#train')homeY=window.scrollY
 }
 if(a.closest('nav')||a.classList.contains('logo')){homeY=0;tagY=0;topicQuery='';filter=search=''}
})

