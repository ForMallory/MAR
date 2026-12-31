"use strict"
const $=id=>document.getElementById(id)
const guide=$('guide'),view=$('preview'),before=$('before'),save=$('save')
const defs=[
 ['曝光','提高会让整张照片更亮，降低能压暗画面。留意最亮处的纹理。'],
 ['对比度','提高能拉开明暗差距，降低会柔化反差。留意暗部是否连成一片。'],
 ['高光','提高会让亮处更耀眼，降低能压低亮部。已经纯白的细节无法恢复。'],
 ['阴影','提高能看清暗处，降低会加深轮廓。提得过多会显灰。'],
 ['色温','提高会偏暖黄，降低会偏冷蓝。观察白色物体的颜色。'],
 ['色调','提高会偏洋红，降低会偏绿。观察中性灰区域。'],
 ['饱和度','提高会让色彩浓烈，降低会更素雅。注意相邻颜色能否分辨。'],
 ['红通道','提高会偏红，降低会偏青。观察亮部是否出现偏色。'],
 ['绿通道','提高会偏绿，降低会偏洋红。观察中性灰区域。'],
 ['蓝通道','提高会偏蓝，降低会偏黄。观察阴影的冷暖变化。']
]
defs.push(...proDefs,...extendedDefs)
const scenes=[
 ['日常分享','Everyday Moments','让随手拍的照片更加自然好看',null],
 ['朋友圈','Social Sharing','让生活记录更有吸引力',12],
 ['PPT / 演示汇报','Presentation','干净、专业，适合展示',15],
 ['电影大片','Cinematic','营造电影般的光影与故事感',1],
 ['旅行风景','Travel & Landscape','留住旅途中令人心动的瞬间',2],
 ['人像写真','Portrait','突出人物，呈现自然细腻的质感',3],
 ['美食摄影','Food Photography','让食物看起来更加诱人',4],
 ['海报与封面','Creative Cover','打造具有视觉冲击力的画面',1],
 ['艺术创作','Artistic Expression','自由探索色彩与光影',6],
 ['AI 智能推荐','AI Recommendation','不知道怎么修，让 AI 帮你决定',null]
]
const zero=()=>[...Array(80).fill(0),null,null,null,null]
let source,base,values=zero(),historyList=[],position=0,target=-1,focus=-1,previous,version=0,frame,timer,busy=false
guide.checked=true // 每次打开网页默认开启，当前会话仍可随时关闭
function notify(s,duration=3200){
 clearTimeout(timer);$('status').textContent=s
 if(duration)timer=setTimeout(()=>$('status').textContent='',duration)
}
function image(canvas,img,limit){
 const scale=Math.min(1,limit/Math.max(img.width,img.height))
 canvas.width=Math.max(1,Math.round(img.width*scale))
 canvas.height=Math.max(1,Math.round(img.height*scale))
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(img,0,0,canvas.width,canvas.height)
 return ctx
}
// Use the same tone mapping for the preview and full size export.
function adjust(data,v,width,height,top=0,exporting=false){
 const [e,c,h,s,w,t,a,red,green,blue]=v,gain=2**(e/100),contrast=1+c/120,sat=1+a/100
 for(let i=0;i<data.length;i+=4){
  let r=data[i],g=data[i+1],b=data[i+2],y=(54*r+183*g+19*b)/256,l=y/255
  let offset=(y*gain-128)*contrast+128-y+(.85*h*l*l+.85*s*(1-l)*(1-l))
  if(v[10]||v[11])offset+=v[10]*l**4+v[11]*(1-l)**4
  let k=gain*contrast*sat
  if(v[12])k*=1+v[12]/100*(1-(Math.max(r,g,b)-Math.min(r,g,b))/255)
  data[i]=y+offset+(r-y)*k+w*.52+t*.17+red
  data[i+1]=y+offset+(g-y)*k-t*.34+green
  data[i+2]=y+offset+(b-y)*k-w*.52+t*.17+blue
 }
 advanced(data,v,width,height,top,exporting)
}
function draw(){
 const im=new ImageData(repairedPixels(base,values,repairStroke),base.width,base.height)
 adjust(im.data,values,im.width,im.height)

 const channels=Array.from({length:4},()=>new Uint32Array(256)),bins=channels[0],n=im.data.length/4,d=im.data
 let total=0
 for(let i=0;i<d.length;i+=4){
  const y=(54*d[i]+183*d[i+1]+19*d[i+2])>>8
  bins[y]++;total+=y;channels[1][d[i]]++;channels[2][d[i+1]]++;channels[3][d[i+2]]++
 }
 plot(channels,n)
 diagnostics(im,channels)
 present(im)
 const info={avg:Math.round(total/n),black:bins[0]*100/n,white:bins[255]*100/n}
 $('stats').innerHTML='<span>亮度均值</span><span>'+info.avg+' / 255</span><span>纯黑 / 纯白</span><span>'+info.black.toFixed(1)+'% / '+info.white.toFixed(1)+'%</span>'
 return info
}
function comparing(on){
 if(on)$('overlay').hidden=true
 $('split').hidden=before.hidden=!on
 if(base)updateMask()
 queueDetail()
 $('compare').setAttribute('aria-pressed',String(on))
}
$('compare').onclick=()=>comparing(before.hidden)
$('divider').oninput=e=>$('frame').style.setProperty('--at',e.target.value+'%')
$('locate').onclick=()=>{
 if(innerWidth<=980)collapse(true)
 if(focus>=50&&focus<59)$("component").selectedIndex=1+Math.floor((focus-50)/3)
 if(focus>=59&&focus<=64)range=Math.floor((focus-59)/2)
 if(focus>=23&&focus<47)band=Math.floor((focus-23)/3)
 showGroup(groupOf(focus))
 const slider=$('f'+focus)
 slider.focus({preventScroll:true})
 slider.parentElement.scrollIntoView({block:'center'})
}
function paintHints(){
 railButtons.forEach((b,i)=>b.classList.toggle('suggested',guide.checked&&focus>=0&&groupOf(focus)===i))
 $('locate').hidden=focus<0||!guide.checked
 if(focus>=0)$('locate').textContent='定位到「'+defs[focus][0]+'」'
 document.querySelectorAll('.control').forEach((row,i)=>{
  let active=i===focus&&guide.checked
  row.classList.toggle('active',active)
  row.querySelector('p').hidden=!active
 })
}
guide.onchange=()=>{
 // 指导模式只影响当前页面，不记忆关闭状态。
 paintHints();guideChanged()
}
function sync(){
 values=Object.assign(zero(),historyList[position])
 listLayers()
 curvePlot();wheelPlot()
 defs.forEach((_,i)=>{$('f'+i).value=values[i];$('v'+i).value=values[i]})
 $('undo').disabled=!position
 $('redo').disabled=position===historyList.length-1
 $('reset').disabled=!values.some(Boolean)
 draw()
}
function commit(){
 packLayer()
 if(values.some((x,i)=>x!==historyList[position][i])){
  historyList.splice(position+1,Infinity,values.slice());position++
 }
 sync()
}
defs.forEach(([name,help],i)=>{
 let row=document.createElement('div');row.className='control'
 row.innerHTML='<div class="row"><label for="f'+i+'">'+name+'</label><output id="v'+i+'" for="f'+i+'">0</output><button aria-label="复位'+name+'">复位</button></div><input id="f'+i+'" type="range" min="-100" max="100" value="0"><p hidden>建议调整 · '+help+'</p>'
 $('sliders').append(row)
 $('f'+i).oninput=e=>{
  values[i]=Number(e.target.value);if(i>=16&&i<=18||i>=50&&i<=58)curvePlot();if(i>=59&&i<=64)wheelPlot();$('v'+i).value=values[i]
  cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)
 }
 $('f'+i).onchange=commit
 row.querySelector('button').onclick=()=>{values[i]=0;commit()}
})
$('undo').onclick=()=>{position--;sync()}
$('redo').onclick=()=>{position++;sync()}
$('reset').onclick=()=>{values=zero();commit()}
let firstTip=""
let requestText=''
function put(s,user=false,hint=false,continuation=false){
 let p=document.createElement('p');p.textContent=s
 if(user)p.className='user'
 if(hint)p.className='advice'
 if(!user)p.classList.add(continuation?'replyStep':'replyStart')
 $('messages').append(p);$('messages').scrollTop=$('messages').scrollHeight
}
// Integration boundary: replace localAdvice with a validated server response.
function localAdvice(stats,q=''){
 if(/修复|污点|瑕疵|仿制|杂物|水印|灰尘/.test(q))return '修复画笔适合小污点和简单背景：自动修复借用相近纹理；手动仿制先选干净取样点，再短笔触涂抹。调整大小、羽化与不透明度，放大观察边缘；复杂遮挡不能保证还原。'
 let i=defs.map(([name],i)=>q.includes(name)?i:-1).sort((a,b)=>(defs[b]?.[0].length||0)-(defs[a]?.[0].length||0))[0]
 let down=/降低|减小|压暗|偏暗一点/.test(q)
 let reason='最近分析的画面平均亮度为 '+stats.avg+' / 255。'
 if(i<0){
  if(/冷|暖|黄|蓝/.test(q)){i=4;down=/冷|去黄/.test(q)}
  else if(/亮|暗/.test(q)){i=0;down=/太亮|压暗/.test(q)}
  else if(/颜色|鲜艳/.test(q))i=6
  else if(/电影|海报|冲击/.test(q))i=1
  else if(/人像|肤色/.test(q))i=3
  else if(/ppt|汇报|答辩/i.test(q))i=15
  else if(/朋友圈|美食/.test(q))i=12
  else if(q&&q!==requestText&&!/怎么|建议|下一步/.test(q))return '本地演示只能解释调整工具。试试问“高光怎么调？”'
  else if(scenes[target]?.[3]!=null){i=scenes[target][3];down=i===2}
  else if(stats.white>1||stats.avg>166){i=0;down=true}
  else if(stats.avg<105)i=3
  else i=1
 }
 firstTip=(down?"向左降低":"向右提高")+defs[i][0]+"。"+defs[i][1]
 focus=i;paintHints()
 return reason+'可以试试'+(down?'向左降低':'向右提高')+'「'+defs[i][0]+'」。'+defs[i][1]
}
function review(){
 let now=draw(),intro=''
 if(previous){
  intro='亮度均值从 '+previous.avg+' 变为 '+now.avg+'。'
  if(now.white>previous.white+.2)intro+='纯白区域增多，注意亮部层次。'
 }
 previous=now;version++
 $('version').textContent='本地复查版本 '+version+' · 调整仅在本机预览'
 if(lesson?.done&&guide.checked){
  focus=-1;paintHints();put(intro+'用「对比」观察调整是否符合你的目标。')
 }else put(intro+localAdvice(now,version===1?requestText:''),false,true)
}
$('chat').onsubmit=e=>{
 e.preventDefault()
 const field=e.target.querySelector('input'),q=field.value.trim()
 if(!q||mentor.controller)return
 put(q,true);field.value=''
 if(mentor.enabled)return askMentor('chat',q)
 if(wantsRepair(q))return applyAdvice(localRepairPlan(),'chat')
 put(localAdvice(previous,q));if(!$("lesson").hidden)highlightLesson(false)
}
function edit(manual){

 requestText=$('brief').elements.intent.value.trim()
 $('replace').hidden=false;$('info').hidden=true;comparing(false);$('goal').hidden=true;$('edit').hidden=false;save.disabled=false
 $('messages').replaceChildren();version=0;previous=null;focus=-1;paintHints()
 if(manual){previous=draw();put('已进入自由调整，可询问任一滑杆的作用。');$('version').textContent='本地原图 · 尚未复查'}
 else{put([scenes[target]?.[0],requestText].filter(Boolean).join(' · ')||'根据照片推荐',true);if(mentor.enabled)previous=draw();else review()}

 notify('');document.body.classList.add('studio')
 $('bench').hidden=$('tools').hidden=false
 showGroup(-1);home();collapse(innerWidth<1150);requestAnimationFrame(layoutPhoto)
 $(win.classList.contains('mini')?'bubble':'move').focus({preventScroll:true});window.scrollTo(0,0)
 if(mentor.enabled&&!manual){displayStep(false);askMentor('analyze')}else startLesson(manual)
}
function syncStart(){
 const ready=target>=0||$('brief').elements.intent.value.trim().length>0
 $('analyze').disabled=!ready
 return ready
}
$('brief').elements.intent.addEventListener('input',syncStart)
$('brief').onsubmit=e=>{e.preventDefault();if(syncStart())transition(()=>edit(false))}
$('check').onclick=()=>{
 if(!source||mentor.controller)return
 collapse(false)
 put('复查当前效果，请给出接下来的调整建议。',true)
 if(mentor.enabled){
  const question=guide.checked?'复查当前画面并给出下一阶段建议。':'自由调整模式：根据本次提交的照片和调整参数，说明现有效果，并建议接下来最值得调整的工具、方向、理由和停止依据。无需完成以前的指导步骤，也不强制定位工具；如已达目标，说明可以保留或导出。'
  return askMentor('review',question)
 }
 review()
 $('move').focus({preventScroll:true});notify('已根据当前预览复查 · 本地建议')
}
function prepare(img){
 clearStudio()
 cancelAnimationFrame(frame);selected=-1;$('overlay').hidden=true
 let ctx=image(before,img,1440)
 base=ctx.getImageData(0,0,before.width,before.height)
 view.width=before.width;view.height=before.height
 historyList=[zero()];position=0;sync()
 $('divider').value=50;$('divider').oninput({target:$('divider')})
}
function openImage(img){
 exported=null;$('replace').hidden=true
 $('pixel').textContent='在照片上取色'
 resetDisplays();$('channel').selectedIndex=0

 document.body.classList.remove('studio')
 $('bench').hidden=$('tools').hidden=true
 $('chat').reset();$('messages').replaceChildren()
 prepare(img);source=img;comparing(false)
 $('start').hidden=$('edit').hidden=save.disabled=true
 $('goal').hidden=$('prevPage').hidden=false
 document.body.classList.add('editing')
 $('brief').reset();requestText='';choose(-1);browseScene(0)
 $('goal').querySelector('h2').focus({preventScroll:true});window.scrollTo(0,0)
 notify('')
}
const wipe=$('wipe')
wipe.oninput=()=>{
 $('portrait').style.setProperty('--cut',wipe.value+'%')
 $('portrait').style.setProperty('--nudge','clamp(calc(24px - '+wipe.value+'vw), 0px, calc('+(100-wipe.value)+'vw - 24px))')
 wipe.setAttribute('aria-valuetext','彩色占 '+wipe.value+'%')
}
function initial(){
 clearStudio()
 values=zero();historyList=[];position=0;base=null
 wipe.value=wipe.defaultValue;wipe.oninput()
}
let sampleScene
function examplePhoto(){return sampleScene??=lake()}
function needsExport(){
 return document.body.classList.contains('studio')&&exported!==historyList[position]
}
function leave(action){
 if(busy||changing||$('output').open)return
 if(!needsExport())return transition(action)
 afterExport=action
 showOutput()
}
$('prevPage').onclick=()=>leave(()=>{
 if(!document.body.classList.contains('studio'))return returnHome()
 const intent=$('brief').elements.intent.value,sceneIndex=target,current=browsing
 openImage(source)
 choose(sceneIndex);browseScene(current);$('brief').elements.intent.value=intent
 syncStart()
})
$('back').onclick=()=>source?leave(returnHome):window.scrollTo(0,0)
$('replace').onclick=()=>$('file').click()
window.addEventListener('beforeunload',e=>{
 if(needsExport()){e.preventDefault();e.returnValue=true}
})
function returnHome(){
 $('info').hidden=true
 resetDisplays()
 exported=null;source=null;focus=-1;previous=null;version=0;cancelAnimationFrame(frame)
 document.body.classList.remove('studio','editing')
 $('prevPage').hidden=$('goal').hidden=$('edit').hidden=$('tools').hidden=$('bench').hidden=$('replace').hidden=save.disabled=true
 $('start').hidden=false
 $('messages').replaceChildren();$('chat').reset();$('brief').reset()
 initial();notify('');$('add').focus();window.scrollTo(0,0)
}
$('sample').onclick=()=>transition(()=>openImage(examplePhoto()))
$('add').onclick=()=>$('file').click()
async function loadFile(file){
 if(!file||busy||$('output').open)return
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>30*1024*1024)return notify('请选择 30 MB 以内的 JPG、PNG 或 WebP 图片')
 busy=true;notify('正在读取照片…',0)
 let url=URL.createObjectURL(file)
 try{
  let img=new Image();img.src=url;await img.decode();img.width=img.naturalWidth;img.height=img.naturalHeight
  if(img.width*img.height>40000000)throw Error()
  notify('');busy=false;leave(()=>openImage(img))
 }catch{notify('无法读取，请选择完好的 4000 万像素以内图片')}
 finally{URL.revokeObjectURL(url);busy=false}
}
$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''}
window.ondragover=e=>e.preventDefault()
window.ondrop=e=>{e.preventDefault();loadFile(e.dataTransfer.files[0])}
save.onclick=()=>showOutput()
function showOutput(){
 $('title').textContent=afterExport?'离开前导出照片？':'导出照片'
 $('exitNote').hidden=$('skipExport').hidden=!afterExport
 $('download').textContent=afterExport?'导出并离开':'下载照片'
 $('cancel').textContent=afterExport?'继续编辑':'返回编辑'
 if($('solo').ariaPressed==='true'){setSolo(false);draw()}
 $('result').textContent=''
 const box=outputArea()
 let max=Math.max(box.w,box.h)
 $('size').replaceChildren(...[max,2048,1280].filter((x,i)=>!i||x<max).map((x,i)=>new Option(i?'长边 '+x+' px':box.w+' × '+box.h,x)))
 $('output').showModal()
}
$('format').onchange=()=>$('qualityRow').hidden=$('format').value==='PNG'
function closeOutput(proceed=false){
 const action=afterExport
 afterExport=null
 $('output').close()
 if(proceed&&action)transition(action)
}
$('skipExport').onclick=()=>closeOutput(true)
$('cancel').onclick=()=>closeOutput()
$('output').oncancel=e=>{e.preventDefault();if(!busy)closeOutput()}
$('download').onclick=async()=>{
 if(busy)return
 busy=$('skipExport').disabled=$('download').disabled=$('cancel').disabled=true
 $('result').textContent='正在渲染照片…'
 let c=document.createElement('canvas')
 try{
  await new Promise(r=>setTimeout(r,40))

  const box=outputArea()
  const limit=+$('size').value
  const scale=Math.min(1,limit/Math.max(box.w,box.h))
  let ctx=image(c,source,Math.max(source.width,source.height)*scale)
  paintRepairs(ctx,c.width,c.height,0,values,source)
  // Preserve an unmodified neighbor row across detail-filter tile boundaries.
  let prior
  for(let y=0;y<c.height;y+=256){
   const start=Math.max(0,y-1),h=Math.min(256,c.height-y)
   const im=ctx.getImageData(0,start,c.width,Math.min(c.height,y+h+1)-start)
   if(prior)im.data.set(prior)
   prior=im.data.slice((y+h-start-1)*c.width*4,(y+h-start)*c.width*4)
   adjust(im.data,values,c.width,c.height,start,true)
   ctx.putImageData(im,0,start,0,y-start,c.width,h)
   if(y%1024===0)await new Promise(r=>setTimeout(r,0))
  }
  c=orient(c,values)
  if(values[81]){
   const cropped=document.createElement('canvas')
   cropped.width=Math.max(1,Math.round(box.w*scale))
   cropped.height=Math.max(1,Math.round(box.h*scale))
   const area=cropPixels(c.width,c.height)
   cropped.getContext('2d').drawImage(c,area.x,area.y,area.w,area.h,0,0,cropped.width,cropped.height)
   c.width=0;c=cropped
  }
  let ext=$('format').value.toLowerCase()
  let blob=await new Promise(r=>c.toBlob(r,'image/'+ext,parseInt($('quality').value)/100))
  let link=document.createElement('a')
  link.download='MAR-'+Date.now()+'.'+ext;link.href=URL.createObjectURL(blob)
  exported=historyList[position]
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  $('result').textContent='已生成 '+c.width+' × '+c.height+' 图片，已请求下载。'
  if(afterExport)closeOutput(true)
 }catch{exported=null;$('result').textContent='导出失败，请尝试较小尺寸。'}
 finally{c.width=0;busy=$('skipExport').disabled=$('download').disabled=$('cancel').disabled=false}
}


// Plan and edit are separate stages. No photo or text is sent to a server.
const groups=[
 ['光线','M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0'],
 ['白平衡','M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0M12 9v9m6-13h3m-3 4h2'],
 ['色彩','M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M14 15a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0M21 15a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0'],
 ['RGB','M3 6h4m4 0h10M3 12h10m4 0h4M3 18h6m4 0h8M7 4h4v4H7zM13 10h4v4h-4zM9 16h4v4H9z']
]
groups.push(...proGroups,['色轮','M12 2a10 10 0 1 1-10 10A10 10 0 0 1 12 2M12 2v10L3 17m9-5 9 5'],['修复','M4 20l3-1L20 6l-3-3L4 16zm8-10 4 4M3 6h4M5 4v4m12 12h4m-2-2v4'])
let selected=-1
function groupOf(i){return i===65?8:i>=59?9:i>=50?5:i>=47?4: i<4?0:i<6?1:i===6?2:i<10?3:i<12?0:i===12?2:i<16?7:i<19?5:i<23?4:6}
function foldPanel(folded){
 document.body.classList.toggle('railOnly',folded)
 const toggle=$('togglePanel')
 toggle.ariaExpanded=String(!folded)
 toggle.title=toggle.ariaLabel=folded?'展开调整面板':'收起调整面板'
 if(source&&document.body.classList.contains('studio'))layoutPhoto()
}
$('togglePanel').onclick=()=>foldPanel(!document.body.classList.contains('railOnly'))
function showGroup(k){
 if(k>=0&&document.body.classList.contains('railOnly'))foldPanel(false)
 if(k>=0&&innerWidth<=980)collapse(true)
 selected=k
 panelMode(k)
 $('toolTitle').textContent=k<0?'调整工具':groups[k][0]
 $('hint').hidden=k>=0;$('fold').hidden=k<0
 railButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)))
 document.querySelectorAll('.control').forEach((row,i)=>row.hidden=groupOf(i)!==k||!inPanel(i,k))
 $('panel').scrollTop=0
}
const railButtons=[]
// Crop is a framing tool: place it first without changing tool/group IDs.
;[8,REPAIR_GROUP,...groups.map((_,i)=>i).filter(i=>i!==8&&i!==REPAIR_GROUP)].forEach(i=>{
 const [name,path]=groups[i]
 const b=document.createElement('button');b.dataset.group=String(i);railButtons[i]=b
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+name
 b.setAttribute('aria-label',name);b.title=name;b.onclick=()=>showGroup(selected===i&&!document.body.classList.contains('railOnly')?-1:i)
 $('rail').append(b)
})
$('fold').onclick=()=>{let i=selected;showGroup(-1);railButtons[i]?.focus()}
$('channel').onchange=draw
function plot(channels,n){
 const ctx=$('hist').getContext('2d'),pick=$('channel').selectedIndex
 const colors=['#d7dce5','#ff676a','#60dc98','#59a4ff']
 ctx.clearRect(0,0,512,200)
 ctx.fillStyle='#44474d'
 for(let x=0;x<513;x+=128)ctx.fillRect(x,0,1,200)
 for(let y=0;y<200;y+=50)ctx.fillRect(0,y,512,1)
 let list=pick?[pick-1]:[1,2,3]
 const max=Math.max(...list.map(i=>Math.max(...channels[i])))
 ctx.save();ctx.globalCompositeOperation='screen'
 for(let j of list){
  ctx.beginPath();ctx.moveTo(0,200)
  channels[j].forEach((v,i)=>ctx.lineTo(2*i,199-194*Math.sqrt(v/max)))
  ctx.strokeStyle=colors[j];ctx.lineWidth=2;ctx.stroke()
  ctx.lineTo(512,200);ctx.fillStyle=colors[j]+'80';ctx.fill()
 }
 ctx.restore()
 $('means').innerHTML=channels.slice(1).map((bin,i)=>'<span style="--channel-color:'+colors[i+1]+'">'+'RGB'[i]+' '+Math.round(bin.reduce((s,v,x)=>s+v*x,0)/n)+'</span>').join('')
}
const win=$('edit'),handle=$('move')
let drag=null
function place(x,y){
 win.style.left=Math.max(0,Math.min(innerWidth-win.offsetWidth,x))+'px'
 win.style.top=Math.max(0,Math.min(innerHeight-win.offsetHeight,y))+'px'
 win.style.right=win.style.bottom='auto'
}
function collapse(on){
 $('talk').hidden=on
 win.classList.toggle('mini',on)
 $('minimize').setAttribute('aria-expanded',String(!on))
 if(win.style.left&&!win.classList.contains('mini'))place(win.offsetLeft,win.offsetTop)
}
function home(){
 win.removeAttribute('style');win.classList.remove('sized')

}
$('dock').onclick=()=>{home();collapse(false)}
$('minimize').onclick=()=>{collapse(true);$('bubble').focus({preventScroll:true})}
$('bubble').onclick=()=>{collapse(false);handle.focus()}
const grip=$('sizeChat')
function resizeChat(w,h){
 win.classList.add('sized')
 win.style.width=clamp(w,Math.min(242,innerWidth),innerWidth)+'px'
 win.style.height=clamp(h,Math.min(175,innerHeight),innerHeight)+'px'
 place(win.offsetLeft,win.offsetTop)
}
let sizing
grip.onpointerdown=e=>{
 sizing=[e.clientX,e.clientY,win.offsetWidth,win.offsetHeight,win.offsetLeft,win.offsetTop]
 grip.setPointerCapture(e.pointerId)
}
grip.onpointermove=e=>{
 if(!sizing)return
 const [x,y,w,h,left,top]=sizing
 resizeChat(w+x-e.clientX,h+e.clientY-y)
 place(left+w-win.offsetWidth,top)
}
grip.onlostpointercapture=()=>sizing=null
grip.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 resizeChat(win.offsetWidth+20*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),win.offsetHeight+20*((e.key==='ArrowDown')-(e.key==='ArrowUp')))
}
handle.onpointerdown=e=>{
 if(e.button!==0)return
 drag=[e.clientX-win.offsetLeft,e.clientY-win.offsetTop]
 handle.setPointerCapture(e.pointerId)
}
handle.onpointermove=e=>{if(drag)place(e.clientX-drag[0],e.clientY-drag[1])}
handle.onlostpointercapture=()=>drag=null
handle.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 place(win.offsetLeft+20*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),win.offsetTop+20*((e.key==='ArrowDown')-(e.key==='ArrowUp')))
}
window.addEventListener('resize',()=>{if(win.style.left&&!win.classList.contains('mini'))place(win.offsetLeft,win.offsetTop)})
const githubURL='https://github.com/ForMallory/MAR' // Project source repository.
if(githubURL){$('github').href=githubURL;$('github').removeAttribute('aria-disabled');$('github').textContent='GitHub ↗'}
bootPro();bootStudio();setupRepair();initial();setupMentor()


function inspectPixel(e){
 if(!document.body.classList.contains('studio')||!before.hidden)return
 const r=view.getBoundingClientRect()
 const x=Math.floor((e.clientX-r.left)*view.width/r.width)
 const y=Math.floor((e.clientY-r.top)*view.height/r.height)
 const [red,green,blue]=view.getContext('2d').getImageData(x,y,1,1).data
 $('pixel').textContent='取样  R '+red+'  G '+green+'  B '+blue
}
view.onpointerdown=view.onpointermove=inspectPixel
view.onpointerleave=()=>{$('pixel').textContent='在照片上取色'}

let changing=false,exported=null,afterExport=null
async function transition(action){
 if(changing)return
 if(!document.body.classList.contains('studio')||!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches)return action()
 changing=true
 try{await document.startViewTransition(action).updateCallbackDone}
 finally{changing=false}
}
// Browsing never commits a direction.
const reel=$('reel'),shots=$('shots')
let browsing=0,swipe=null,lastWheel=-Infinity
const cards=scenes.map(([name,en,description],i)=>{
 const b=document.createElement('button')
 b.type='button';b.className='shot'
 b.style.setProperty('--photo',i%5*25+'% '+(i<5?0:100)+'%')
 b.innerHTML='<span lang="en">'+en+'</span><b>'+name+'</b><small>'+description+'</small>'
 b.onclick=()=>{browseScene(i);choose(target===i?-1:i)}
 shots.append(b)
 return b
})
function choose(i){
 target=i
 syncStart()
 cards.forEach((card,n)=>card.ariaPressed=String(n===i))
 $('clearShot').hidden=i<0
 $('clearShot').textContent=i<0?'':'已选 · '+scenes[i][0]+'  ×'
 $('clearShot').ariaLabel='取消选择'+(scenes[i]?.[0]||'')
}
function paintReel(offset=0){
 cards.forEach((card,i)=>{
  const d=((i-browsing+15)%10)-5+offset,a=Math.abs(d)
  card.style.setProperty('--x',Math.sign(d)*(Math.min(1,a)*94+Math.max(0,a-1)*72)+'%')
  card.style.setProperty('--s',Math.max(.54,1-a*.17))
  card.style.setProperty('--angle',clamp(-d*19,-35,35)+'deg')
  card.style.zIndex=10-Math.round(a*2)
  card.style.opacity=a>3?0:Math.max(.14,1-a*.29)
  card.style.pointerEvents=a>3?'none':'auto'
 })
}
function browseScene(i){
 browsing=(i+10)%10
 cards.forEach((b,n)=>{b.tabIndex=n===browsing?0:-1})
 paintReel()
 $('browse').textContent=String(browsing+1).padStart(2,'0')+' / 10'
 if(shots.contains(document.activeElement))cards[browsing].focus({preventScroll:true})
}
$('clearShot').onclick=()=>{choose(-1);browseScene(browsing);cards[browsing].focus({preventScroll:true})}
$('prevShot').onclick=()=>browseScene(browsing-1)
$('nextShot').onclick=()=>browseScene(browsing+1)
reel.onkeydown=e=>{
 const index={ArrowLeft:browsing-1,ArrowRight:browsing+1,Home:0,End:9}[e.key]
 if(index!==undefined){e.preventDefault();browseScene(index);cards[browsing].focus({preventScroll:true})}
}
reel.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||swipe)return
 const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
 if(!delta)return
 e.preventDefault()
 if(e.timeStamp-lastWheel<240)return
 lastWheel=e.timeStamp;browseScene(browsing+Math.sign(delta))
},{passive:false})
shots.onpointerdown=e=>{
 if(e.button||!e.isPrimary)return
 e.target.setPointerCapture(e.pointerId)
 swipe={id:e.pointerId,x:e.clientX,dx:0}
}
shots.onpointermove=e=>{
 if(swipe?.id!==e.pointerId)return
 const dx=e.clientX-swipe.x
 if(!swipe.dx&&Math.abs(dx)<7)return
 shots.setPointerCapture(e.pointerId);shots.classList.add('sliding')
 swipe.dx=dx;paintReel(clamp(dx/cards[0].offsetWidth,-1,1))
}
shots.onpointerup=shots.onpointercancel=e=>{
 if(swipe?.id!==e.pointerId)return
 const dx=swipe.dx;swipe=null;shots.classList.remove('sliding')
 if(dx)browseScene(browsing-(Math.abs(dx)>28&&e.type==='pointerup'?Math.sign(dx):0))
}

