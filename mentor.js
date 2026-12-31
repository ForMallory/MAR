'use strict'
// Only a configured, secure origin can opt a new session into cloud teaching.
const mentor={enabled:false,controller:null,stats:null,smart:true,history:[],memory:[]}
async function setupMentor(){
 $('smart').hidden=true
 if(location.protocol==='file:'||!isSecureContext)return
 try{
  const res=await fetch('/api/config',{cache:'no-store'})
  if(!res.ok)return
  const config=await res.json()
  mentor.mask=config.mask===true
  $('smart').hidden=!mentor.mask
  if(!config.cloud||source)return
  mentor.enabled=true
  $('privacy').hidden=false
  document.querySelector('#start .meta').textContent='JPG、PNG 或 WebP · 云端分析使用缩略图'
 }catch{/* Static deployments retain local lessons. */}
}
function resetMentor(){
 mentor.controller?.abort()
 mentor.controller=null;mentor.stats=null;mentor.smart=true;mentor.history=[];mentor.memory=[]
 mentorBusy(false)
 $('provider').textContent=mentor.enabled?'智谱 AI · 云端教学':'本地演示 · 操作建议'
}
function mentorBusy(on){
 for(const el of [$('chat').querySelector('button'),$('check'),$('continueStage'),$('regions'),$('adopt')])el.disabled=on
 $('talk').setAttribute('aria-busy',String(on))
 $('check').textContent=on&&mentor.requestKind==='review'?'正在复查…':'复查当前效果'
}
function snapshotForTeaching(){
 // Render the actual crop, without grids, clipping overlays or selection tint.
 const c=document.createElement('canvas')
 c.width=base.width;c.height=base.height
 c.getContext('2d').putImageData(new ImageData(adjustedPreview(),base.width,base.height),0,0)
 const rotated=orient(c,values),r=cropPixels(rotated.width,rotated.height)
 const small=document.createElement('canvas'),scale=Math.min(1,1024/Math.max(r.w,r.h))
 small.width=Math.max(1,Math.round(r.w*scale));small.height=Math.max(1,Math.round(r.h*scale))
 const ctx=small.getContext('2d')
 ctx.drawImage(rotated,r.x,r.y,r.w,r.h,0,0,small.width,small.height)
 const pixels=ctx.getImageData(0,0,small.width,small.height).data
 const bins=Array(16).fill(0),rgb=[0,0,0],n=pixels.length/4
 let sum=0,black=0,white=0,high=0,low=0
 for(let i=0;i<pixels.length;i+=4){
  const a=pixels[i],b=pixels[i+1],d=pixels[i+2],y=(54*a+183*b+19*d)>>8
  rgb[0]+=a;rgb[1]+=b;rgb[2]+=d;sum+=y;bins[y>>4]++
  black+=y===0;white+=y===255;high+=Math.max(a,b,d)===255;low+=Math.min(a,b,d)===0
 }
 const pct=v=>+(100*v/n).toFixed(2)
 const stats={avg:Math.round(sum/n),rgb:rgb.map(v=>Math.round(v/n)),black:pct(black),white:pct(white),
  highClip:pct(high),lowClip:pct(low),histogramPercent:bins.map(pct)}
 if(analysis&&!values[81]&&!values[65]){
  const parts=regions(),data=adjustedPreview()
  stats.regionMean=Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,regionMean(v,data)]))
 }
 return {image:small.toDataURL('image/jpeg',.82),stats}
}
function fallbackBrush(){
 mentor.smart=false
 if(!lesson?.key||lesson.done)return
 lesson.key=null;lesson.brush=true;lesson.steps[0]='mode';lesson.at=0
 lesson.tips=['用画笔涂抹目标区域，避开相邻主体。',...(lesson.tips?.slice(1)||[defs[lesson.steps[1]][1]])]
 prepareBrush();displayStep(true)
}
function prepareBrush(){
 if(layers(values).length||!activeLayer().visible||localKeys.some(i=>values[i])){
  if(layerItems().length>=12)return notify('请先腾出一个蒙版位置')
  $('addLayer').click()
 }
 $('mode').selectedIndex=0;$('mode').onchange()
}
function applyAdvice(result,kind,independent=!guide.checked){
 const steps=result.steps.map(s=>s.index)
 if(steps.some(i=>typeof i==='number'?!Number.isInteger(i)||!defs[i]:!['sky','person','subject','mode','repair'].includes(i)))throw Error()
 const tips=result.steps.map(s=>s.direction==='select'?s.tip:defs[s.index][0]+' · '+(s.direction==='up'?'向右提高':'向左降低')+'。'+s.tip)
 put(result.answer,false,kind!=='chat')
 tips.forEach((tip,i)=>put('第'+(i+1)+'步 · '+tip,false,independent||kind!=='chat',true))
 if(result.refs.length){
  const group=document.createElement('details'),head=document.createElement('summary')
  head.textContent='参考知识 · '+result.refs.length;group.append(head)
  for(const ref of result.refs){
   const [name,url]=ref.source
   const link=document.createElement(url.startsWith('https://')?'a':'span')
   if(link.tagName==='A'){link.href=url;link.target='_blank';link.rel='noopener noreferrer'}
   link.textContent=ref.id+' '+ref.title+' · '+name;group.append(link)
  }
  $('messages').append(group)
 }
 $('messages').scrollTop=$('messages').scrollHeight
 if(kind==='chat'&&!steps.length)return
 if(kind!=='chat'){
  version++;$('version').textContent='云端分析 · 第 '+version+' 版'
 }
 if(!independent&&(lesson?.key||lesson?.brush)){$('reveal').checked=false;updateMask()}
 document.querySelectorAll('.guidedTool').forEach(b=>b.classList.remove('guidedTool'))
 focus=-1;paintHints()
 if(!steps.length){
  lesson={done:true,title:'检查细节'};focus=-1;paintHints();displayStep(false);return
 }
 const key=['sky','person','subject','mode'].includes(steps[0])?steps[0]:null
 lesson={title:result.title,steps,at:0,key:key==='mode'?null:key,brush:key==='mode',
  tips,tools:result.steps.map(s=>s.tool),manual:independent}
 if(lesson.brush&&!independent&&guide.checked)prepareBrush()
 displayStep(!independent)
}
async function askMentor(kind,question=''){
 if(mentor.controller)return
 const controller=new AbortController(),stamp=historyList[position],independent=!guide.checked,submitted=values.slice()
 mentor.requestKind=kind;mentor.controller=controller;mentorBusy(true)
 $('provider').textContent='智谱 AI · 正在分析…'
 const timeout=setTimeout(()=>controller.abort(),70000)
 try{
  const snapshot=kind==='chat'?{stats:mentor.stats||previous}:snapshotForTeaching()
  const history=mentor.history.slice(-8)
  const statsBefore=mentor.stats?{...mentor.stats}:null
  const progress=lesson?.steps?{title:lesson.title,done:!!lesson.done,step:lesson.at+1,
   current:lesson.tools?.[lesson.at]||lesson.steps[lesson.at],tip:lesson.tips?.[lesson.at],
   plan:lesson.tools||lesson.steps}:null
  const adjustments=Object.fromEntries(defs.flatMap(([name],i)=>values[i]?[[name,values[i]]]:[]))
  const maskSettings=layerItems().filter(m=>m.paths?.length).map(m=>[m.visible,m.params,m.strength,
   m.paths.filter(p=>p.type===6).map(p=>({key:p.key,feather:p.smartFeather||0}))])
  const body={kind,question,scene:scenes[target]?.[0]||'',intent:requestText,history,progress,memory:mentor.memory,stage:lesson?.title||'',
   adjustments:{current:adjustments,lastStats:mentor.stats,rotation:values[66],masks:maskSettings},
   smart:mentor.smart&&!!mentor.mask,...snapshot}
  const response=await fetch('/api/teach',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal})
  if(!response.ok){
   const failure=await response.json().catch(()=>({}))
   throw Error(failure.status===401?'密钥验证失败':failure.status===429||response.status===429?'服务繁忙':'云端暂不可用')
  }
  const data=await response.json()
  if(mentor.controller!==controller)return
  if((kind!=='chat'||data.steps.length)&&(historyList[position]!==stamp||values.some((v,i)=>v!==submitted[i])||progress?.step!==(lesson?.steps?lesson.at+1:undefined))){
   put('你在等待时调整了画面或切换了步骤，已保留当前进度。请重新提问或复查。')
   $('provider').textContent='智谱 AI · 等待复查'
   return
  }
  applyAdvice(data,kind,independent||!guide.checked)
  if(kind!=='chat')mentor.stats=snapshot.stats
  mentor.history.push(['用户',question.slice(0,450)||(kind==='review'?'复查当前阶段':'分析照片')],['助手',data.answer.slice(0,450)])
  mentor.history=mentor.history.slice(-8)
  if(kind!=='chat'||data.steps.length){
   mentor.memory.push({from:progress?.title,completed:!!progress?.done,request:question.slice(0,160),
    observation:data.answer.slice(0,320),stage:data.title,
    steps:data.steps.map(s=>({tool:s.tool,index:s.index,direction:s.direction,tip:s.tip.slice(0,140)})),
    adjustments,maskSettings,statsBefore,statsAfter:kind==='chat'?null:snapshot.stats})
   // Text-only plans must not crowd out the latest actual photo comparisons.
   const chats=mentor.memory.filter(m=>!m.statsAfter).slice(-2)
   const photos=mentor.memory.filter(m=>m.statsAfter).slice(-(5-chats.length))
   const retained=new Set([...photos,...chats])
   mentor.memory=mentor.memory.filter(m=>retained.has(m))
  }
  $('provider').textContent=data.policy==='review_guard'?'智谱 AI · 建议已校验':'智谱 AI · '+(data.model||'云端教学')
 }catch(err){
  if(mentor.controller!==controller)return
  const reason=['密钥验证失败','服务繁忙','云端暂不可用'].includes(err.message)?err.message:'云端未返回有效建议'
  $('provider').textContent=reason+' · 本地演示'
  if(kind==='review'&&lesson?.tips&&!independent&&guide.checked){
   $('provider').textContent=reason+' · 可重试'
   lesson.done=false;displayStep(false)
   put('复查未完成，已保留当前阶段和全部调整。稍后可再次提交。')
   return
  }
  if(kind==='review'&&(independent||!guide.checked)){
   put('云端复查未成功，以下是根据当前画面统计生成的本地建议。可稍后重新复查。')
   review();return
  }
  if(kind==='chat'&&wantsRepair(question)){applyAdvice(localRepairPlan(),kind);return}
  if(kind==='chat'&&/进入|切换|开始|直接调|带我/.test(question)&&/色彩|颜色|调色/.test(question)&&!/不要|不用|别|为什么|是否|不想/.test(question)){
   const down=/太艳|降低|减淡|淡一点|低饱和/.test(question)||values[12]>=100
   applyAdvice({title:'色彩优化',answer:'本地引导 · 先试自然饱和度，它对偏淡的颜色影响更大，便于保留原有的色彩层次。',refs:[],
    steps:[{index:12,tool:'color.vibrance',direction:down?'down':'up',
     tip:down?'轻轻往回收，让颜色柔和些。层次分明就停，画面发灰就回退。':'小幅增强偏淡的颜色，观察主体与背景的差别。颜色能分开就停，细节糊成色块就回退。'}]},kind)
   return
  }
  if(kind==='chat'){put(localAdvice(previous,question));if(!$('lesson').hidden)highlightLesson(false)}
  else{lesson=null;previous=null;focus=-1;review();startLesson(false)}
 }finally{
  clearTimeout(timeout)
  if(mentor.controller===controller){mentor.controller=null;mentor.requestKind=null;mentorBusy(false)}
 }
}
