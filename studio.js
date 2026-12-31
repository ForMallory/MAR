'use strict'
const localKeys=[19,20,21,22,47,48,49]
const tones=['阴影','中间调','高光']
const extendedDefs=[
 ['局部高光','向左收敛选区亮部，向右增强亮部。观察云层边缘。'],
 ['局部阴影','向右抬起暗部，向左强化轮廓。避免暗部发灰。'],
 ['局部清晰度','向右加强局部反差，向左柔化。注意边缘光晕。'],
 ...['红','绿','蓝'].flatMap(ch=>tones.map(s=>[ch+'通道 · '+s,'上提增加'+ch+'色，下拉增加互补色。观察中性区域。'])),
 ...tones.flatMap(s=>[[s+'色相','沿色环选择颜色。'],[s+'强度','向右加强偏色，向左恢复原色。']]),
 ['水平校正','向右顺时针旋转，向左逆时针旋转。边缘会自动放大以避免黑边。']
]
let range=0,lesson=null,zoom=0,detailTimer,analysis=null,job=null
const curveStart=()=>[16,50,53,56][$('component').selectedIndex]
function upgradeState(old){
 if(old.length>50)return old
 const a=zero()
 old.slice(0,47).forEach((x,i)=>a[i]=x)
 for(let i=47;i<=49;i++)a[i+33]=old[i]??null
 if(a[82])a[82]={...a[82],items:a[82].items.map(m=>({...m,params:[...m.params,0,0,0]}))}
 return a
}
function inPanel(i,k){
 if(k===6)return Math.floor((i-23)/3)===band
 if(k===5)return i>=curveStart()&&i<curveStart()+3
 return k!==9||Math.floor((i-59)/2)===range
}
function toggleExtras(k){
 $('dropper').hidden=k!==1
 $('dropper').ariaPressed='false'
 $('wheels').hidden=k!==9
 if(k===5)curvePlot()
 if(k===9)wheelPlot()
}
function microContrast(d,i,w,h){
 const x=i/4%w,y=Math.floor(i/4/w)
 if(!x||x>=w-1||!y||y>=h-1)return 0
 const gray=j=>(d[j]+2*d[j+1]+d[j+2])/4
 return gray(i)-(gray(i-4)+gray(i+4)+gray(i-4*w)+gray(i+4*w))/4
}
function gradeTables(v){
 if(!v.slice(50,65).some(Boolean))return null
 const rgb=[50,53,56].map(i=>tone(v,i))
 const colors=tones.map((_,j)=>[0,1,2].map(k=>v[60+j*2]*.65*Math.cos(v[59+j*2]*Math.PI/180-2*Math.PI*k/3)))
 const lookup=rgb.map((_,k)=>Float32Array.from({length:256},(_,i)=>{
  const x=i/255
  return colors[0][k]*(1-x)**2+colors[1][k]*2*x*(1-x)+colors[2][k]*x*x
 }))
 return {rgb,lookup}
}
function applyGrade(d,i,g){
 const y=(54*d[i]+183*d[i+1]+19*d[i+2])>>8
 for(let k=0;k<3;k++)d[i+k]=g.rgb[k][d[i+k]]+g.lookup[k][y]
}
function wheelPlot(){
 const hue=values[59+range*2],power=values[60+range*2],angle=hue*Math.PI/180
 const dot=$('wheel').firstElementChild.style
 dot.left=50+power*.49*Math.cos(angle)+'%'
 dot.top=50+power*.49*Math.sin(angle)+'%'
 $('wheelVal').textContent=tones[range]+'　'+hue+'° · '+power+'%'
 Array.from($('ranges').children).forEach((b,i)=>b.ariaPressed=String(range===i))
}
function setupWheels(){
 $('component').onchange=()=>showGroup(5)
 Array.from($('ranges').children).forEach((b,i)=>b.onclick=()=>{range=i;showGroup(9)})
 $('wheelReset').onclick=()=>{values.fill(0,59+range*2,61+range*2);commit()}
 const wheel=$('wheel')
 function move(e){
  const r=wheel.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const index=59+range*2
  values[index]=Math.round((360+Math.atan2(y,x)*180/Math.PI)%360)%360
  values[index+1]=Math.min(100,Math.round(200*Math.hypot(x,y)/r.width))
  for(const i of [index,index+1])$('v'+i).value=$('f'+i).value=values[i]
  wheelPlot();cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)
 }
 wheel.onpointerdown=e=>{wheel.setPointerCapture(e.pointerId);move(e)}
 wheel.onpointermove=e=>{if(wheel.hasPointerCapture(e.pointerId))move(e)}
 wheel.onlostpointercapture=commit
 for(let i=59;i<=64;i++){
  const el=$('f'+i);el.min=0;el.max=i%2?359:100;el.value=0
  el.addEventListener('input',wheelPlot)
 }
 $('f65').min=-15;$('f65').max=15;$('f65').step=.1

}
// Mask coordinates stay in unrotated photo space.
function geometry(w,h,v=values){
 const angle=(v[66]*90+v[65])*Math.PI/180,tilt=Math.abs(v[65])*Math.PI/180
 return {angle,z:Math.cos(tilt)+Math.max(w/h,h/w)*Math.sin(tilt),
  width:v[66]%2?h:w,height:v[66]%2?w:h}
}
function orient(c,v){
 if(!v[65]&&!v[66])return c
 const g=geometry(c.width,c.height,v),out=document.createElement('canvas')
 out.width=g.width;out.height=g.height
 const ctx=out.getContext('2d')
 ctx.translate(out.width/2,out.height/2);ctx.rotate(g.angle);ctx.scale(g.z,g.z)
 ctx.drawImage(c,-c.width/2,-c.height/2)
 return out
}
function outputArea(){
 const g=geometry(source.width,source.height)
 return cropPixels(g.width,g.height)
}
function toOriginal(e,r){
 const g=geometry(base.width,base.height)
 const x=((e.clientX-r.left)/r.width-.5)*g.width/g.z,y=((e.clientY-r.top)/r.height-.5)*g.height/g.z
 const c=Math.cos(g.angle),s=Math.sin(g.angle)
 return [clamp(.5+(x*c+y*s)/base.width),clamp(.5+(y*c-x*s)/base.height)]
}
const staging=document.createElement('canvas')
function present(im){
 if(staging.width!==im.width||staging.height!==im.height){staging.width=im.width;staging.height=im.height}
 const ctx=staging.getContext('2d')
 function show(canvas,data){
  ctx.putImageData(data,0,0)
  const img=orient(staging,values)
  if(canvas.width!==img.width||canvas.height!==img.height){canvas.width=img.width;canvas.height=img.height}
  canvas.getContext('2d').drawImage(img,0,0)
 }
 show(view,im)
 if(source&&document.body.classList.contains('studio'))show(before,base)
 if(source&&document.body.classList.contains('studio'))layoutPhoto()
}
function setupView(){
 for(const [id,n] of [['cw',1],['ccw',3]])$(id).onclick=()=>{
  const r=values[81]
  if(r)values[81]={...r,x:n===1?1-r.y-r.h:r.y,y:n===1?r.x:1-r.x-r.w,w:r.h,h:r.w,ratio:6}
  values[66]=(values[66]+n)%4;commit()
 }
 $('dropper').onclick=()=>{
  comparing(false)
  const on=$('dropper').ariaPressed!=='true';$('dropper').ariaPressed=String(on)
  if(on)notify('请点击照片中的中性灰或白色区域')
 }
 setupViewport()
 for(const t of ['pointerdown','pointermove'])view.addEventListener(t,e=>{
  if(!before.hidden||!source)return
  const pt=toOriginal(e,view.getBoundingClientRect())

  if(t!=='pointerdown'||$('dropper').ariaPressed!=='true')return
  const x=Math.round(pt[0]*(base.width-1)),y=Math.round(pt[1]*(base.height-1))
  let rgb=[0,0,0],n=0
  for(let j=Math.max(y-2,0);j<=Math.min(y+2,base.height-1);j++)
   for(let i=Math.max(x-2,0);i<=Math.min(x+2,base.width-1);i++){
    for(let k=0;k<3;k++)rgb[k]+=base.data[4*(j*base.width+i)+k]
    n++
   }
  const [r,g,b]=rgb.map(v=>v/n)
  if(Math.max(r,g,b)>251||Math.min(r,g,b)<6)return notify('取样点可能剪切，请选择中灰区域')
  values[4]=clamp(Math.round((b-r)/1.04),-100,100)
  values[5]=clamp(Math.round((g-(r+b)/2)/.51),-100,100)
  $('dropper').ariaPressed='false';commit();notify('已按原图中性区域估算白平衡')
 })
}

const masks={sky:'天空',person:'人物',subject:'主体'}
const bitmaps=new WeakMap()
// Smooth the native segmentation alpha, not each output strip; immutable cached
// results are shared by preview, local adjustments and full-resolution export.
function featherSmartAlpha(alpha,w,h,amount){
 const sigma=Math.min(w,h)*.025*clamp(Number(amount)||0,0,100)/100
 if(sigma<.15)return alpha
 const radius=Math.ceil(3*sigma),kernel=[]
 for(let k=-radius;k<=radius;k++)kernel.push(Math.exp(-k*k/(2*sigma*sigma)))
 const sum=kernel.reduce((a,b)=>a+b,0)
 const tmp=new Float32Array(w*h),out=new Uint8ClampedArray(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let v=0
  for(let k=-radius;k<=radius;k++)v+=alpha[y*w+clamp(x+k,0,w-1)]*kernel[k+radius]
  tmp[y*w+x]=v/sum
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let v=0
  for(let k=-radius;k<=radius;k++)v+=tmp[clamp(y+k,0,h-1)*w+x]*kernel[k+radius]
  out[y*w+x]=Math.round(v/sum)
 }
 return out
}
function segCanvas(item){
 if(bitmaps.has(item))return bitmaps.get(item)
 const c=document.createElement('canvas')
 c.width=item.width;c.height=item.height
 const ctx=c.getContext('2d'),im=ctx.createImageData(c.width,c.height)
 featherSmartAlpha(item.alpha,item.width,item.height,item.smartFeather).forEach((a,i)=>im.data[4*i+3]=a)
 ctx.putImageData(im,0,0);bitmaps.set(item,c)
 return c
}
function stopJob(){
 if(job){clearTimeout(job.timeout);job.controller.abort();job=null}
 for(const id of [...Object.keys(masks),'regions'])$(id).disabled=false
}
function clearStudio(){
 resetMentor();resetRepair()
 stopJob();analysis=lesson=null;$('adopt').onclick=null
 $('lesson').hidden=$('detail').hidden=$('adopt').hidden=true
 $('loupe').ariaPressed='false';zoom=0;clearTimeout(detailTimer);view.style.width=view.style.height='';$('canvasSpace').style.padding='';document.body.classList.remove('railOnly');$('togglePanel').ariaExpanded='true';$('togglePanel').title=$('togglePanel').ariaLabel='收起调整面板'
 $('modelState').textContent='模型由服务器托管，照片缩略图发往服务器分析'
 $('regions').textContent='分析分区 · 服务器 CPU'
 document.querySelectorAll('.guidedTool').forEach(b=>b.classList.remove('guidedTool'))
}
function segment(kind){
 if(job)return
 if(!window.isSecureContext||!mentor.mask){
  fallbackBrush()
  return notify('智能选区需要安全连接和服务器模型，请使用手动画笔')
 }
 if(analysis)return useRegions(kind)
 if(!confirm('将把当前照片缩小并重新编码为 512×512 RGB 像素发送到本站服务器进行智能选区。原始文件及 EXIF 不会发送。继续吗？'))return fallbackBrush()
 function fail(reason){
  fallbackBrush()
  console.warn(reason);stopJob()
  $('regions').textContent='重新分析分区'
  $('modelState').textContent=reason.status===429?'服务器繁忙，请稍后重新分析':
   reason.name==='AbortError'?'分析超时，请稍后重试':'服务器模型未就绪或推理失败，请稍后重试或用画笔选区'
  notify($('modelState').textContent)
 }
 try{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d');ctx.drawImage(source,0,0,512,512)
  const rgba=ctx.getImageData(0,0,512,512).data,rgb=new Uint8ClampedArray(512*512*3)
  for(let i=0,j=0;i<rgba.length;i+=4){rgb[j++]=rgba[i];rgb[j++]=rgba[i+1];rgb[j++]=rgba[i+2]}
  const controller=new AbortController()
  job={controller,timeout:setTimeout(()=>controller.abort(),80000)}
  for(const id of [...Object.keys(masks),'regions'])$(id).disabled=true
  $('regions').textContent=$('modelState').textContent='正在由服务器分析…'
  fetch('/api/mask',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:rgb,signal:controller.signal})
   .then(async response=>{
    if(!response.ok)throw Object.assign(Error('mask endpoint '+response.status),{status:response.status})
    const width=Number(response.headers.get('X-Mask-Width')),height=Number(response.headers.get('X-Mask-Height'))
    const labels=new Uint8Array(await response.arrayBuffer())
    if(!width||!height||labels.length!==width*height)throw Error('invalid mask response')
    return {labels,width,height}
   }).then(data=>{
   if(!job||job.controller!==controller)return
   stopJob();analysis=data
   $('regions').textContent='重新查看分区建议'
   $('modelState').textContent='服务器 CPU 识别完成 · 主体为中心加权估算'
   useRegions(kind)
   }).catch(e=>{if(job?.controller===controller)fail(e)})
 }catch(e){fail(e)}
}
function regions(){
 const {labels,width,height}=analysis
 const counts=new Map(),background=new Set([0,1,2,3,4,5,6,9,11,13,16,17,26,29,32,46,52,54,60,68,94])
 labels.forEach((k,i)=>{
  if(!background.has(k)){
   const d=Math.hypot(i%width/width-.5,Math.floor(i/width)/height-.5)
   counts.set(k,(counts.get(k)||0)+1.1-d)
  }
 })
 const subject=[...counts].sort((a,b)=>b[1]-a[1])[0]?.[0]
 const result={}
 for(const [key,id] of Object.entries({sky:2,person:12,subject})){
  const alpha=Uint8ClampedArray.from(labels,k=>k===id?255:0)
  if(alpha.filter(Boolean).length>=labels.length*.003)result[key]={type:6,width,height,alpha,key}
 }
 return result
}
function adjustedPreview(){
 const data=repairedPixels(base,values)
 adjust(data,values,base.width,base.height,0,true)
 return data
}
function regionMean(path,data=adjustedPreview()){
 let total=0,count=0
 path.alpha.forEach((a,i)=>{
  if(!a)return
  const x=Math.floor((i%path.width+.5)*base.width/path.width)
  const y=Math.floor((Math.floor(i/path.width)+.5)*base.height/path.height)
  const j=(x+y*base.width)*4
  total+=(54*data[j]+183*data[j+1]+19*data[j+2])/256;count++
 })
 return Math.round(total/count)
}
function useRegions(kind){
 const parts=regions()
 if(kind){
  if(!parts[kind]){fallbackBrush();return notify('未可靠识别到'+masks[kind]+'，请用画笔或渐变手动选区')}
  const items=layerItems()
  if(items.length===1&&!items[0].paths&&!items[0].params.some(Boolean))items.pop()
  if(items.length>=12)return notify('最多可用 12 个蒙版')
  if(stroke)return notify('请结束当前笔画后再试')
  $('reveal').checked=true;setSolo(false)
  $('mode').selectedIndex=0;$('mode').onchange()
  items.push({...emptyLayer(masks[kind]),paths:[parts[kind]]})
  setLayer(items,items.length-1)
  $('stack').scrollTop=$('stack').scrollHeight
  notify('请检查红色选区，可用画笔补选或擦除')
  return
 }
 $('adopt').onclick=null
 const preview=adjustedPreview()
 const sky=parts.sky&&regionMean(parts.sky,preview),person=parts.person&&regionMean(parts.person,preview)
 const key=sky>=185?'sky':person<104?'person':parts.subject?'subject':parts.person?'person':parts.sky?'sky':null
 $('adopt').hidden=true
 if(!key)return put('没有找到可靠分区。可用局部画笔单独选择需要调整的区域。')
 const mean=key==='sky'?sky:key==='person'?person:regionMean(parts[key],preview)
 const index=mean>=185?47:mean<104?48:49
 const why=index===47?'亮度偏高，向左降低局部高光，收敛亮部':index===48?'偏暗，向右提高局部阴影，显出暗部层次':'亮度适中，可轻微提高局部清晰度，突出纹理'
 const protect=key==='sky'&&person!=null?'人物区域均值 '+person+(person>=104&&person<185?'，亮度基本适中':'')+'。检查天空边缘，避免改变肤色。':'检查选区边缘，避免波及背景或相邻物体。'
 put(masks[key]+'区域平均亮度 '+mean+'/255，'+why+'。'+protect)
 $('adopt').textContent='创建'+masks[key]+'蒙版 · 定位工具'
 $('adopt').hidden=!guide.checked
 $('adopt').onclick=()=>{
  if(regionMean(parts[key])!==mean)return useRegions()
  lesson={title:masks[key]+'局部调整',steps:[key,index],at:0,key,mean}
  $('adopt').hidden=true;$('adopt').onclick=null;displayStep(true)
 }
}

function startLesson(manual){
 if(!manual&&/修复|污点|瑕疵|仿制|杂物|水印|灰尘/.test(requestText)&&!/不要|不用|别|不想/.test(requestText)){
  const plan=localRepairPlan();lesson={title:plan.title,steps:['repair'],at:0,tips:[plan.steps[0].tip],tools:['repair.brush']};displayStep(true);return
 }
 const first=focus<0||localKeys.includes(focus)?0:focus
 const color=first>=4&&first<=9||first===12
 const order=color?[4,5,12]:[0,2,3]
 lesson={firstTip:first===focus?firstTip:'',title:color?'平衡色彩':'梳理明暗',steps:[...new Set([first,...order])],at:0,manual}
 displayStep(!manual)
}
function highlightLesson(locate){
 const step=lesson.steps[lesson.at],smart=typeof step==='string'
 focus=smart?-1:step;paintHints()
 $('locate').hidden=true
 document.querySelectorAll('.guidedTool').forEach(b=>b.classList.remove('guidedTool'))
 const el=$(smart?step:'f'+step)
 if(smart)el.classList.add('guidedTool')
 if(step==='repair')railButtons[REPAIR_GROUP]?.classList.add('suggested')
 if(!locate)return
 if(step>=23&&step<47)band=Math.floor((step-23)/3)
 if(step>=50&&step<59)$('component').selectedIndex=1+Math.floor((step-50)/3)
 if(step>=59&&step<=64)range=Math.floor((step-59)/2)
 showGroup(step==='repair'?REPAIR_GROUP:smart?4:groupOf(step))
 if(lesson.key||lesson.brush){$('reveal').checked=smart;updateMask()}
 el.focus({preventScroll:true})
 const panel=$('panel'),y=el.getBoundingClientRect().top
 if(innerWidth>980)panel.scrollTop+=y-panel.getBoundingClientRect().top-panel.clientHeight*.45
 else window.scrollBy(0,y-$('viewer').getBoundingClientRect().bottom-85)
}
function displayStep(locate){
 $('continueStage').hidden=mentor.enabled||!guide.checked||!lesson?.done||lesson.title==='检查细节'
 const active=guide.checked&&lesson&&!lesson.manual&&!lesson.done
 $('lesson').hidden=!active
 $('check').hidden=!!active
 if(!active){
  document.querySelectorAll('.guidedTool').forEach(b=>b.classList.remove('guidedTool'))
  return
 }
 const {title,at,steps}=lesson,step=steps[at],last=at===steps.length-1
 const tips={
  1:'轻推向右拉开明暗，注意暗部是否连成一片。',15:'轻推向右增强细节，用 100% 检查边缘。',13:'向右微调，压暗边缘突出主体。',
  0:previous?.avg>166||previous?.white>1?'向左降低曝光，观察亮部层次。':'小幅向右提亮，留意白色区域是否失去纹理。',
  2:'向左降低高光，观察亮部层次。',3:'向右提亮阴影，暗部发灰时回退。',
  4:/冷|去黄/.test(requestText)?'向左降低色温，观察冷色变化。':'向右提高色温，留意白色是否过黄。',
  5:'偏绿就向右，偏洋红就向左，以中性灰为参照。',12:'轻推向右增强淡色，留意肤色。',
  47:'向左压低选区高光，观察边缘与亮部层次。',48:'向右提亮选区暗部，避免发灰。',49:'轻推向右增强纹理，避免出现光晕。'
 }
 const text=lesson.tips?.[at]??(at===0&&lesson.firstTip?lesson.firstTip:step==='mode'?'用画笔涂抹天空，避开人物。红色代表选区，可切换擦除修边。':step==='repair'?'选用修复画笔，先用适当大小短涂小瑕疵；边缘自然时停止。':typeof step==='string'?'点击「'+masks[step]+'」，检查红色选区，可用画笔修正。':defs[step][0]+' · '+(tips[step]||defs[step][1]))
 $('stepText').textContent=title+'　'+(at+1)+' / '+steps.length+'　'+text
 $('prevStep').disabled=!at;$('nextStep').hidden=last;$('finishStep').hidden=!last
 highlightLesson(locate)
}
function guideChanged(){
 if(!lesson){if(document.body.classList.contains('studio'))displayStep(false);return}
 if(guide.checked&&lesson.manual){lesson.manual=false}
 $('adopt').hidden=!guide.checked||!analysis||!$('adopt').onclick||!!lesson.key
 displayStep(true)
}
function readyForLocal(){
 if(lesson.brush){
  if(activeLayer().visible&&layers(values).some(p=>[0,2,3,5,6].includes(p.type)))return true
  notify('请先在目标区域画出选区');return false
 }
 if(!lesson.key||activeLayer().visible&&layers(values).some(p=>p.key===lesson.key))return true
 notify('请先创建或选中可见的'+masks[lesson.key]+'蒙版')
 return false
}
function bootStudio(){
 setupView();setupWheels()
 $('continueStage').onclick=()=>{
  lesson=lesson.title==='平衡色彩'?{title:'检查细节',steps:[15,13],at:0}:{title:'平衡色彩',steps:[4,5,12],at:0}
  displayStep(true)
 }
 for(const id of Object.keys(masks))$(id).onclick=()=>segment(id)
 $('regions').onclick=()=>segment(null)
 $('prevStep').onclick=()=>{lesson.at--;displayStep(true)}
 $('goStep').onclick=()=>displayStep(true)
 $('nextStep').onclick=()=>{if(readyForLocal()){lesson.at++;displayStep(true)}}
 $('finishStep').onclick=()=>{
  if(!readyForLocal())return
  const path=lesson.key&&layers(values).find(p=>p.key===lesson.key)
  $('reveal').checked=false
  lesson.done=true;displayStep(false)
  setSolo(false)
  if(mentor.enabled)return askMentor('review')
  review()
  if(path)put(masks[lesson.key]+'原选区平均亮度从 '+lesson.mean+' 变为 '+regionMean(path)+'。用「对比」检查边缘与相邻区域。')
  collapse(false);$('move').focus({preventScroll:true});notify('本阶段已完成 · 已在本机复查')
 }
}


function layoutPhoto(){
 if(!source||!document.body.classList.contains('studio'))return
 const box=$('viewport'),g=geometry(source.width,source.height)
 const scale=zoom||Math.min(box.offsetWidth/g.width,box.offsetHeight/g.height)
 if(!scale)return
 const space=$('canvasSpace')
 const padding=zoom?box.clientHeight+'px '+box.clientWidth+'px':''
 const resized=space.style.padding!==padding
 space.style.padding=padding
 view.style.width=Math.round(g.width*scale)+'px'
 view.style.height=Math.round(g.height*scale)+'px'
 $('scale').value=Math.round(scale*100)+'%'
 $('fit').ariaPressed=String(!zoom)
 $('loupe').ariaPressed=String(zoom===1)
 box.classList.toggle('pan',!!zoom)
 if(resized&&zoom)box.scrollTo((box.scrollWidth-box.clientWidth)/2,(box.scrollHeight-box.clientHeight)/2)
 queueDetail()
}
function queueDetail(){
 clearTimeout(detailTimer);$('detail').hidden=true
 if(!zoom||!source||!before.hidden||$('clip').ariaPressed==='true'||solo||repairStroke)return
 detailTimer=setTimeout(renderDetail,160)
}
// Render visible source strips at native resolution after scrolling settles.
function renderDetail(){
 const W=source.width,H=source.height,g=geometry(W,H)
 if(g.width<=view.width||zoom<.5)return
 const box=$('viewport').getBoundingClientRect(),r=view.getBoundingClientRect()
 const left=Math.max(0,Math.floor(box.left-r.left)),top=Math.max(0,Math.floor(box.top-r.top))
 const w=Math.ceil(Math.min(box.right,r.right)-r.left-left),h=Math.ceil(Math.min(box.bottom,r.bottom)-r.top-top)
 if(w<=0||h<=0)return
 const tile=$('detail'),canvas=document.createElement('canvas')
 tile.width=Math.ceil(w/zoom);tile.height=Math.ceil(h/zoom)
 Object.assign(tile.style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px'})
 const ctx=tile.getContext('2d')
 ctx.translate((r.width/2-left)/zoom,(r.height/2-top)/zoom)
 ctx.rotate(g.angle);ctx.scale(g.z,g.z);ctx.translate(-W/2,-H/2)
 const ys=[left,left+w].flatMap(x=>[top,top+h].map(y=>toOriginal({clientX:x+r.left,clientY:y+r.top},r)[1]*H))
 canvas.width=W;canvas.height=130
 const c=canvas.getContext('2d',{willReadFrequently:true})
 for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y+=128){
  const start=Math.max(0,y-1),n=Math.min(H-y,128),rows=Math.min(H,y+n+1)-start
  c.fillStyle='white';c.fillRect(0,0,W,rows);c.drawImage(source,0,-start)
  paintRepairs(c,W,H,start,values,source)
  const pixels=c.getImageData(0,0,W,rows)
  adjust(pixels.data,values,W,H,start,true);c.putImageData(pixels,0,0)
  ctx.drawImage(canvas,0,y-start,W,n,0,y,W,n)
 }
 tile.hidden=false
}
function setupViewport(){
 const box=$('viewport')
 new ResizeObserver(layoutPhoto).observe(box)
 box.onscroll=queueDetail
 function change(n,event){
  const r=view.getBoundingClientRect(),b=box.getBoundingClientRect()
  const x=event?.clientX??b.left+b.width/2,y=event?.clientY??b.top+b.height/2
  const u=(x-r.left)/r.width,v=(y-r.top)/r.height
  zoom=n;layoutPhoto()
  if(!n)return
  const next=view.getBoundingClientRect()
  box.scrollBy(next.left+u*next.width-x,next.top+v*next.height-y)
 }
 function multiply(k,event){
  const current=zoom||view.clientWidth/geometry(source.width,source.height).width
  change(clamp(current*k,.005,Math.max(8,box.clientWidth/source.width*2)),event)
 }
 $('fit').onclick=()=>change(0)
 $('loupe').onclick=()=>change(1)
 for(const [id,k] of [['plus',1.25],['minus',.8]])$(id).onclick=()=>multiply(k)
 const editing=()=>document.body.classList.contains('studio')&&!$('output').open
 box.addEventListener('wheel',e=>{
  if(!editing()||!e.deltaY||pan||stroke||repairStroke)return
  e.preventDefault()
  const unit=e.deltaMode===1?16:e.deltaMode===2?box.clientHeight:1
  multiply(Math.exp(-clamp(e.deltaY*unit,-240,240)*.002),e)
 },{passive:false})
 let pan,hand=false
 function release(){
  hand=false;box.classList.remove('hand')
  if(pan?.space){box.releasePointerCapture(pan.id);pan=null}
 }
 window.addEventListener('keydown',e=>{
  if(e.code!=='Space'||!editing()||e.ctrlKey||e.metaKey||e.altKey||stroke||repairStroke)return
  if(e.target.matches('textarea,select,input:not([type=range]),[contenteditable=true]'))return
  if(e.target.closest('button')&&!box.matches(':hover'))return
  e.preventDefault();hand=true;box.classList.add('hand')
 })
 window.addEventListener('keyup',e=>{if(e.code==='Space')release()})
 window.addEventListener('blur',release)
 box.addEventListener('pointerdown',e=>{
  if(!editing()||e.button||pan||(!hand&&(!zoom||e.target!==view||$('dropper').ariaPressed==='true')))return
  e.preventDefault();e.stopPropagation()
  if(!zoom)change(view.clientWidth/geometry(source.width,source.height).width)
  pan={id:e.pointerId,space:hand,x:e.clientX+box.scrollLeft,y:e.clientY+box.scrollTop}
  box.setPointerCapture(e.pointerId)
 },true)
 box.onpointermove=e=>{if(pan?.id===e.pointerId)box.scrollTo(pan.x-e.clientX,pan.y-e.clientY)}
 box.onlostpointercapture=e=>{if(pan?.id===e.pointerId)pan=null}
}
