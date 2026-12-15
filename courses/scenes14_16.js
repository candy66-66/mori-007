(()=>{
const hex=(n,w=4)=>'0x'+n.toString(16).toUpperCase().padStart(w,'0')
function install(name,actions,fault,render,addr=0){
 function factory(root,k){
  const input=root.querySelector('[data-va]')
  let s
  function reset(){
   s={a:addr,key:0,n:0,ways:1,A:0,B:0}
   if(input)input.value=hex(addr,addr>65535?8:4)
  }
  reset()
  function bind(seek){
   function act(i){
    s.key=i
    if(name==='cache_assoc'){
     if(i<3)s.ways=[1,2,8][i]
     if(i===3)s.n=s.n%8+1
     if(i===4)s.n=0
     if(i<0){s.ways=1;s.n=4}
    }
    if(name==='page_share'){if(i===2)s.A++;if(i===3)s.B++}
    if(input){
     const v=(addr===0x4050?[addr,0x53ff]:[addr,0x403aff,0x404abc,0x803abc,0xc03abc])[i]
     if(v!=null)s.a=v
     if(i<0)s.a=addr===0x4050?0x5400:addr
     input.value=hex(s.a,addr>65535?8:4)
    }
    seek(0)
   }
   root.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>act(+b.dataset.act))
   if(input)input.onchange=()=>{
    const v=input.value.trim().replace(/^0x/i,'')
    if(!/^[a-f0-9]+$/i.test(v)||v.length>(addr>65535?8:4)){input.value=hex(s.a);return}
    s.a=parseInt(v,16);act(99)
   }
  }
  function draw(t,lab,less){
   const {bg,glass,label,path,C,Y,R,W,M,focus,spring,alarm,rect}=k
   const p=Math.min(5.9999,t/(lab?1:3)),i=Math.floor(p),u=p-i
   bg(100+i*115,195,C)
   function box(x,y,w,title,value,c=C,on=false,v=u){
    const dy=on&&!less?12*(1-spring(v*2)):0
    glass(x-w/2,y-34+dy,w,68,c,on?.98:.4)
    label(title,x,y-12+dy,on?c:M,15)
    label(String(value),x,y+12+dy,on?c:W,17)
    if(on)focus(x,y+dy,w+6,74,Math.sin(Math.PI*v)*.75,c)
   }
   function end(msg,bad=false,v=u){
    if(bad){alarm(v);rect(0,0,800,440,R+'15',0)}
    rect(18,382,764,44,'#102037')
    label(msg,400,404,bad?R:C,17)
    return msg
   }
   const beam=(x,y,X,Z,c=C,v=u)=>path(x,y,X,Z,c,v*1.45,-15)
   const msg=render({...k,box,end,beam,p,i,u,lab,s:lab?s:{a:addr},bad:lab&&s.key<0})
   if(lab)root.querySelector('canvas').setAttribute('aria-label',msg)
   return msg
  }
  return {reset,bind,draw,take:reset,start:()=>0,duration:()=>6,marks:()=>[0,1,2,3,4,5,6]}
 }
 factory.controls=()=> (addr?'<label>十六进制地址 <input data-va size="11" maxlength="10"></label>':'')+
 actions.map((a,i)=>'<button data-act="'+i+'">'+a+'</button>').join('')+
 '<button class="nFault" data-act="-1">'+fault+'</button>'
 NightLab.register(name,factory)
}

install('seg_vs_page',['4050','53FF','分配四段','释放 B、D','分页模式'],'偏移超出段界限 Limit',
({s,lab,i,u,p,box,label,glass,beam,end,C,Y,R,W,M,rect})=>{
 const d=s.a>>14,o=s.a&16383,b=[16384,18432,61440,0],l=[2048,5120,4096,12288],fail=o>=l[d]
 const mode=lab?s.key:i===5?4:p>=3.6?3:2
 const page=mode===4,holes=mode===3||page
 box(115,72,198,'虚拟地址 · 16 位',hex(s.a),C,i===0)
 box(115,174,198,'段号 2 位 / 偏移 14 位',d.toString(2).padStart(2,'0')+'  |  '+hex(o),Y,i===1)
 beam(115,106,115,140,Y,p)
 label('段号       Base        Limit',390,28,M,16)
 b.forEach((v,j)=>{
  let y=69+j*50,c=d===j?Y:M
  glass(264,y-21,250,42,c,.7)
  label(j+'      '+hex(v)+'      '+hex(l[j]),389,y,c,16)
 })
 beam(214,174,264,69+50*d,Y,p-1)
 const c=fail?R:C
 box(267,309,488,hex(o)+(fail?' ≥ ':' < ')+hex(l[d]),p<2?'检查 offset < limit':fail?'SEGFAULT':hex(b[d])+' + '+hex(o)+' = '+hex(b[d]+o),c,i===2)
 beam(389,242,389,275,c,p-2)
 if(fail&&p>=2.65)beam(264,69+50*d,214,174,R,p-2.65)
 label('独立分配示例 · 每格 4 KiB',654,28,W,16)
 for(let j=0;j<8;j++){
  const y=62+j*39,h=j%4>=2,q=[2,3,6].indexOf(j),v=(lab?p:p-5)*3-q*.55
  const used=page&&q>=0&&v>.65
  const a=used?'新页 '+q:holes&&h?'空闲':'段 '+'ABCD'[j>>1]
  rect(556,y-16,210,32,used?'#11584c':h&&holes?'#302c23':'#17324a')
  label(j+'       '+a,661,y,used?C:h&&holes?Y:W,16)
  if(page&&q>=0)beam(515,275,557,y,C,v)
 }
 return end(fail&&p>=2?'SEGFAULT · 偏移达到界限，拒绝访问':page?'分页 · 三页落入框 2、3、6，框 7 空闲':holes?'外部碎片 · 共 16 KiB 空闲，最长 8 KiB，无法放入 12 KiB':'四个连续段各占两格，释放 B 和 D 后观察空洞',fail&&p>=2,p-2)
},0x4050)

install('page_share',['A 取指','B 取指','写 A 数据','写 B 数据','比较栈'],'共享代码可写，A 篡改',
({s,lab,bad,i,p,u,box,label,beam,end,C,Y,R,M})=>{
 const a=bad?(p<2?0:1):lab?s.key:i,dirty=bad&&p>=1
 label('进程 A · 页表',123,29,C,18);label('物理页框',400,29,Y,18);label('进程 B · 页表',677,29,C,18)
 for(let j=0;j<5;j++){
  const y=79+j*65,c=j===0?dirty?R:Y:C
  const data=[dirty?'被改写':'ADD',lab?10+s.A:i>=2?11:10,lab?20+s.B:20,'SP A','SP B']
  label('框 '+[42,5,6,9,10][j]+'   '+data[j],400,y,c,17)
 }
 for(let b=0;b<2;b++)for(let j=0;j<3;j++){
  const x=b?677:123,y=91+j*111,f=j?2*j-1+b:0,on=a===(j===0?b:j===1?2+b:4)||a===5&&!j
  const c=j?C:bad?R:Y
  box(x,y,195,['代码 VPN '+(b?3:0),'数据','栈'][j],(j?'RW':bad&&!b?'RWX':'RX')+' → '+[42,5,6,9,10][f],c,on)
  const X=b?579:221,Z=b?478:322
  if(bad&&b&&!j)beam(Z,79,X,y,R,p-2)
  else beam(X,y,Z,79+65*f,c,on?(bad?p:u):-1)
 }
 return end(bad?p<2?'A 获得写许可，覆盖框 42':'B 取到被污染指令 · 只读映射无法防住其他写者':a===2||a===3?'数据框 5 与 6 独立，写入只影响一方':'代码共享节省 4 KiB · 数据与栈各自独立',bad&&p>=2,p-2)
})

install('multilevel_pt',['示例','同页','相邻页','换目录','空目录项'],'漏掉掩码，直接加 PTE',
({s,i,p,u,box,label,beam,end,C,Y,R,M,W,bad})=>{
 const d=s.a>>>22,j=s.a>>>12&1023,o=s.a&4095,empty=d!==1&&d!==2
 const table=d===1?32768:36864,frame=39+j+(d===2?1024:0),base=frame*4096
 ;[d,j,o].forEach((v,n)=>box(142+n*258,54,237,['目录 10 位 · '+d,'表项 10 位 · '+j,'偏移 12 位 · '+hex(o,3)][n],v.toString(2).padStart(n===2?12:10,'0'),[Y,C,W][n],i===[1,3,5][n]))
 label(hex(s.a,8)+'     /     根页 + 两张二级表 = 12 KiB',400,116,M,17)
 const rows=[['CR3','0x1000'],['目录 + '+d+' × 4',hex(4096+d*4)],['二级表 + '+j+' × 4',hex(table+4*j)],['PTE',hex(base+7,8)]]
 rows.forEach(([title,v],n)=>{
  if(empty&&n>1)return
  const x=98+201*n
  box(x,191,174,title,v,n===1?Y:C,i===Math.min(4,n+1))
  if(n)beam(x-114,191,x-87,191,C,p-(n===3?3.5:n))
 })
 if(empty)return end('目录项不在场 · 无下级表，停止遍历',p>=2,p-2)
 label('PDE = '+hex(table+7,8),284,254,Y,16)
 label('PPN '+hex(frame,2)+'   |   007 · P / W / U',603,254,bad?R:C,16)
 const c=bad?R:C
 box(400,323,440,hex(base+(bad?7:0))+' + '+hex(o,3),p<5?'等待拼接':hex(base+o+(bad?7:0)),c,i===5)
 beam(700,225,620,323,c,p-4);beam(658,88,572,289,Y,p-5)
 return end(bad&&p>=5?'读错数据 · 比正确地址 '+hex(base+o)+' 多 7 字节':['先取出三段位域','CR3 提供目录物理页首','读目录项，清低 12 位','二级表下标乘 4','分离页框号与权限','页首与偏移拼成物理地址'][i],bad&&p>=5,p-5)
},0x403abc)

install('cache_assoc',['直接映射','2 路组相联','全相联','送入下一块','清空'],'强制直接映射冲突',
({s,lab,i,u,p,box,label,beam,end,C,Y,R,M,W,glass})=>{
 const ways=lab?s.ways:i===5?2:1,groups=8/ways,n=lab?s.n:Math.min(i,4)
 const slots=Array(8).fill(null),hits=[]
 let slot=-1,total=0
 for(let j=0;j<n;j++){
  const block=j%2*8,start=block%groups*ways
  slot=slots.indexOf(block)
  hits.push(slot>=0)
  if(slot>=0)total++
  else{
   slot=start
   while(slot<start+ways-1&&slots[slot]!=null)slot++
   slots[slot]=block
  }
 }
 const conflict=n>2&&!hits[n-1],tone=conflict?R:hits[n-1]?C:Y
 label(groups+' 组 × '+ways+' 路    /    访问序列',400,28,W,18)
 for(let j=0;j<8;j++){
  const x=85+j*90,c=j>=n?M:hits[j]?C:j<2?Y:R
  label(String(j%2*8),x,65,c,24)
  label(j>=n?'待取':hits[j]?'命中':j<2?'冷失':'冲突',x,94,c,15)
  if(j%ways===0)glass(x-43,150,90*ways-4,102,j===0?tone:M,.68)
  label('组 '+Math.floor(j/ways),x,174,M,14)
  label(slots[j]===null?'—':'块 '+slots[j],x,216,j===slot?tone:W,19)
 }
 if(n)beam(85+90*(n-1),110,85+90*slot,198,tone,lab?p:u)
 box(145,321,230,'命中 / 访问',total+' / '+n,tone,true,lab?p:u)
 box(400,321,232,'EAT · 平均访问时间',n?(1+40*(n-total)/n).toFixed(2)+' ns':'—',tone,true,lab?p:u)
 box(655,321,230,'查询 + 缺失附加','1 ns + 40 ns',Y)
 return end(!n?'从空缓存开始，先送入块 0':conflict?'冲突缺失 · 组 0 的唯一位置反复被替换':hits[n-1]?'命中 · 块 0 和 8 都留在组 0':'冷缺失 · 首次访问该块',conflict,lab?p:u)
})

install('tlb_fault_pipeline',['驻留命中','未命中但驻留','文件缺页','写只读代码'],'切进程未清 TLB 且无 ASID',
({s,lab,p,box,label,beam,end,C,Y,R,M,W,bad})=>{
 const mode=bad?4:lab?s.key:p<1?0:p<3?1:p<5?2:3
 const z=lab?p:mode===0?p*6:mode===1?(p-1)*3:mode===2?(p-3)*3:(p-5)*6
 const rows=[
 ['CPU · B 读','TLB · 命中','ASID 23 匹配','R 允许','框 8','返回数据'],
 ['CPU · B 读','TLB · 未命中','遍历页表','P=1 · R','回填 TLB','框 8 · 返回'],
 ['CPU · B 读','TLB · 未命中','页表 P=0','内核 · 文件页','阻塞读盘','装表并重试'],
 ['CPU · B 写','TLB · 命中','ASID 23 匹配','W=0 · 异常','代码只读','SIGSEGV'],
 ['CPU · B 读','TLB 未清空','跳过 ASID','误中 A · R','框 42','泄露 A 数据']
 ][mode]
 const a=Math.floor(z),v=z-a,fail=mode>=3&&a>=3
 label(bad?'A → B    /    旧记录 VPN 4 → 框 42':'B   /   ASID 23   ·   VPN 4   ·   偏移 0x050',400,38,bad?R:W,19)
 const xy=[[132,121],[400,121],[668,121],[668,263],[400,263],[132,263]]
 rows.forEach((r,j)=>{
  const [x,y]=xy[j],c=j>a?M:mode>=3&&j>=3?R:mode===2&&j>=2?Y:C
  box(x,y,212,'0'+(j+1),r,c,j===a,v)
  if(j){
   const [X,Z]=xy[j-1],dx=Math.sign(x-X)*107,dy=Math.sign(y-Z)*35
   beam(X+dx,Z+dy,x-dx,y-dy,c,z-j+.35)
  }
 })
 if(mode===2&&a===5)beam(132,228,132,156,C,v)
 label('读盘 '+(mode===2&&a>=4?1:0)+' 次     ·     '+rows[a],400,347,fail?R:C,19)
 return end(['身份和读权限匹配，绕过页表','只需查表，无需读盘','文件缓存也未命中，装表后回到原 LOAD','真正的只读代码，内核拒绝写入','安全警报 · B 读到 A 的机密数据'][mode],fail,z-3)
})

install('cow_magic',['fork 共享','子进程读','子进程写 73'],'父子共用可写页，不做 COW',
({s,lab,p,box,label,beam,end,C,Y,R,M,W,bad})=>{
 const z=!lab?p:bad?p:s.key===0?Math.min(.999,p):s.key===1?Math.min(1.999,p):p
 const a=Math.floor(z),v=z-a,split=!bad&&a>=4,written=bad?z>=2.7:z>=5.62
 const c=bad?R:C
 label(bad?'共享写入 · 无副本':'fork   /   私有数据页   /   已复制 '+(split?4096:0)+' B',400,32,bad?R:W,18)
 box(155,107,242,'父页表 · VPN 4',bad?'RW → 42':'R → 42',c,a===0,v)
 box(645,107,242,'子页表 · VPN 4',bad?'RW → 42':split?'RW → 8':'R → 42',a===2?Y:c,a===2||a===4,v)
 box(155,281,242,'物理框 42',bad&&written?'73 · 已污染':'19',c,bad&&written,v)
 box(645,281,242,'物理框 8',bad||a<3?'未分配':written?'73':z<3.7?'复制中':'19',split?C:Y,a===3||a===5,v)
 beam(155,142,155,246,c,z)
 if(split)beam(645,142,645,246,C,z-5)
 else beam(610,142,192,246,c,bad?z-2:z-1)
 if(!bad&&a===3)beam(276,281,524,281,Y,v)
 if(!bad&&a===2)box(400,193,192,'只读保护','异常 → 内核',Y,true,v)
 label(split?'子 TLB 旧项已失效':bad?'写许可未撤销':'共享框 42 · 两个引用',400,350,c,17)
 return end(bad?(written?'父进程读到 73 · 原值已损坏':'子进程可直接修改共享框'):['只复制映射，数据页仍只有一份','子进程读取 19，无需复制','写 73 遇到只读权限，保存故障指令','分配框 8，克隆整页','子映射可写，刷新 TLB · 两框仍是 19',written?'写入成功 · 父 19，子 73':'原 STORE 重试'][a],bad&&written,z-2.7)
})
})()

