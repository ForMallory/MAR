"use strict"
const hues=[0,30,60,120,180,225,270,315], names=['红','橙','黄','绿','青','蓝','紫','洋红']
const proDefs=[
 ['白色色阶','提高拉亮白场，降低压暗最亮的部分。注意亮部剪切。'],
 ['黑色色阶','提高抬升黑场，降低压深最暗的部分。'],
 ['自然饱和度','提高优先增强淡色，降低优先淡化低饱和色彩。'],
 ['暗角','提高压暗边缘，降低提亮边缘。'],
 ['颗粒','提高增加颗粒感，降低减弱颗粒或改为暗颗粒。'],
 ['锐化 / 柔化','提高增强相邻像素反差，降低柔化纹理。'],
 ...['暗调','中间调','亮调'].map(s=>[s+'曲线','向上提亮，向下压暗，注意保持曲线平顺。']),
 ...['曝光','对比度','色温','饱和度'].map(s=>['局部'+s,'只调整蒙版区域。'+({曝光:'增加提亮，减少压暗。',对比度:'增加反差，降低使明暗靠近。',色温:'增加偏暖，减少偏冷。',饱和度:'增加更鲜艳，减少更素雅。'})[s]]),
 ...names.flatMap(s=>[['色相','增减沿色环向两个方向偏移。'],['饱和度','增加更浓，降低更淡。'],['明度','增加提亮，降低压暗。']].map(([k,h])=>[s+'色'+k,h]))
]
const proGroups=[
 ['局部','M4 19l4-1L21 5l-3-3L5 15zm-1 2h14M12 3H3v9'],
 ['曲线','M3 2v19h19M4 18C17 18 7 5 21 4'],
 ['HSL','M12 2a10 10 0 1 0 .1 0M12 2v6m9 9-5-3m-8 0-5 3M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
 ['细节','M12 2l10 19H2zM12 10l5 9H7z']
]
proGroups.push(['裁剪','M6 3v15h15M3 6h15v15'])
let band=0,stroke=null,solo=false
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const layers=v=>v[80]||[]
// Rebuild normalized strokes at the requested output resolution, including export strips.
function mask(v,w,h,top,rows,live=false){
 const c=document.createElement('canvas')
 c.width=w;c.height=rows
 const ctx=c.getContext('2d')
 ctx.translate(0,-top)
 for(const item of live&&stroke?[...layers(v),stroke]:layers(v)){
  const {type,points,size,feather}=item
  if(type===6){
   ctx.globalCompositeOperation='source-over'
   ctx.drawImage(segCanvas(item),0,0,w,h)
   continue
  }
  if(type===5){
   ctx.globalCompositeOperation='source-over'
   ctx.drawImage(similarRegion(item),0,0,w,h)
   continue
  }
  if(type===4){
   ctx.globalCompositeOperation='xor';ctx.fillStyle='black';ctx.fillRect(0,top,w,rows);continue
  }
  ctx.globalCompositeOperation=type===1?'destination-out':'source-over'
  const [x,y]=points[0],end=points[points.length-1],X=x*w,Y=y*h
  const radius=size*Math.min(w,h)
  function circle(a,b,r){
   if(b+r<top||b-r>top+rows)return
   const brush=ctx.createRadialGradient(a,b,0,a,b,r)
   brush.addColorStop(1-feather,'black');brush.addColorStop(1,'transparent')
   ctx.fillStyle=brush;ctx.fillRect(a-r,b-r,2*r,2*r)
  }
  if(type===2)circle(X,Y,Math.max(1,Math.hypot(X-end[0]*w,Y-end[1]*h)))
  else if(type===3){
   const grad=ctx.createLinearGradient(X,Y,end[0]*w,end[1]*h)
   grad.addColorStop(0,'black');grad.addColorStop(1,'transparent')
   ctx.fillStyle=grad;ctx.fillRect(0,top,w,rows)
  }else{
   circle(X,Y,radius)
   for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j]
    const count=Math.ceil(Math.hypot((b[0]-a[0])*w,(b[1]-a[1])*h)/(radius*.26))
    for(let k=1;k<=count;k++)circle((a[0]+(b[0]-a[0])*k/count)*w,(a[1]+(b[1]-a[1])*k/count)*h,radius)
   }
  }
 }
 return ctx.getImageData(0,0,w,rows)
}
// Cache alpha by immutable stroke list. Limit retained previews on mobile.
const alphaCache=new Map()
function previewMask(strokes=values[80]){
 // Keep one byte per pixel, avoiding repeated rasterization while moving sliders.
 if(!alphaCache.has(strokes)){
  if(alphaCache.size>=12)alphaCache.delete(alphaCache.keys().next().value)
  const rgba=mask({80:strokes},base.width,base.height,0,base.height).data
  const alpha=new Uint8Array(rgba.length/4)
  for(let j=0;j<alpha.length;j++)alpha[j]=rgba[4*j+3]
  alphaCache.set(strokes,alpha)
 }
 return alphaCache.get(strokes)
}
function tone(v,offset=16){
 const points=[0,64+v[offset],128+v[offset+1],192+v[offset+2],255]
 return Uint8ClampedArray.from({length:256},(_,x)=>{
  const j=x>>6
  return points[j]+(points[j+1]-points[j])*(x%64)/(j===3?63:64)
 })
}
// Interpolate neighboring hue bands to avoid abrupt transitions.
function mixer(d,i,v){
 let r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b),delta=hi-lo
 if(!delta)return
 let l=(hi+lo)/2,s=delta/(1-Math.abs(2*l-1))
 let h=((hi===r?(g-b)/delta:hi===g?2+(b-r)/delta:4+(r-g)/delta)*60+360)%360
 let j=0
 while(hues[j+1]<=h)j++
 const t=(h-hues[j])/((hues[j+1]||360)-hues[j])
 const val=k=>(1-t)*v[23+j*3+k]+t*v[23+((j+1)%8)*3+k]
 h=(h+360+val(0)*.5)%360
 l=clamp(l+val(2)*Math.min(1,s*5)/250)
 s=clamp(s*(1+val(1)/100))
 const a=s*Math.min(l,1-l)
 for(let k=0;k<3;k++){
  const m=(h/30+12-4*k)%12
  d[i+k]=255*(l-a*clamp(Math.min(m-3,9-m),-1,1))
 }
}
function advanced(d,v,w,h,top,exporting){
 if(!v[82]&&!v.slice(13,65).some(Boolean))return
 const lut=v.slice(16,19).some(Boolean)?tone(v):null
 const mix=v.slice(23,47).some(Boolean)

 const rows=d.length/(4*w)

 const raw=v[15]||layerItems(v).some(x=>x.params[6])?d.slice():null
 const grade=gradeTables(v)
 for(let i=0;i<d.length;i+=4){
  const p=i/4,x=p%w,y=Math.floor(p/w)
  if(v[15]&&x&&x<w-1&&y&&y<rows-1){
   for(let k=i;k<i+3;k++)d[k]+=v[15]/100*(raw[k]-(raw[k-4]+raw[k+4]+raw[k-w*4]+raw[k+w*4])/4)
  }
  if(lut)for(let k=i;k<i+3;k++)d[k]=lut[d[k]]
  if(mix)mixer(d,i,v)
  if(grade)applyGrade(d,i,grade)
  if(v[13]||v[14]){
   const rad=((x+.5)/w-.5)**2+((top+y+.5)/h-.5)**2
   const noise=(((Math.imul((top+y)*w+x,1664525)>>>8)%257)/256-.5)
   const offset=-v[13]*rad*2+v[14]*(noise+(v[14]<0?.5:0))*.68
   for(let k=i;k<i+3;k++)d[k]+=offset
  }
 }
 // Composite in creation order. Solo and colored overlays are preview-only.
 const active=v[82]?.index||0
 const items=layerItems(v)
 items.forEach((item,j)=>{
  if(!item.visible||!item.strength||!item.paths?.length||!item.params.some(Boolean))return
  if(!exporting&&solo&&j!==active)return
  const alpha=exporting?mask({80:item.paths},w,h,top,rows).data:previewMask(item.paths)
  const [exposure,contrast,temp,saturation,hi=0,lo=0,clarity=0]=item.params
  const amount=item.strength/25500
  for(let i=0;i<d.length;i+=4){
   const coverage=alpha[exporting?i+3:i>>2]
   if(!coverage)continue
   const m=coverage*amount,L=(54*d[i]+183*d[i+1]+19*d[i+2])/256
   const localTone=hi*(L/255)**2+lo*(1-L/255)**2
   const detail=clarity?microContrast(raw,i,w,rows):0
   for(let k=0;k<3;k++)d[i+k]+=m*(exposure+localTone+detail*clarity/50+(L-128)*contrast/100+(1-k)*temp*.6+(d[i+k]-L)*saturation/100)
  }
 })
}

function diagnostics(im,bins){
 $('mono').textContent=values[6]===-100?'恢复饱和度':'转为黑白'
 const type=$('scope').selectedIndex,d=im.data,n=d.length/4
 $('channel').hidden=!!type
 const title=['直方图','横向位置与亮度，顶部为白','中心为中性，离中心越远色度越高'][type]
 $('hist').setAttribute('aria-label',title)
 document.querySelector('.axis').hidden=!!type
 const clip=$('clip').ariaPressed==='true'
 let highlights=0,shadows=0
 const hits=type?new Uint32Array(512*200):null
 for(let i=0;i<d.length;i+=4){
  const r=d[i],g=d[i+1],b=d[i+2],L=(54*r+183*g+19*b)/256
  if(type&&(i/4+Math.floor(i/4/im.width))%5===0){
   const x=type===1?Math.floor(i/4%im.width*512/im.width):Math.round(256+(b-L)*.43)
   const y=type===1?199-Math.round(L*199/255):Math.round(100-(r-L)*.48)
   hits[y*512+x]++
  }
  let high=r===255||g===255||b===255,low=!r||!g||!b
  highlights+=high;shadows+=low
  if(clip&&(high||low)){d[i]=high?255:0;d[i+1]=high?46:140;d[i+2]=high?66:255}
 }
 if(clip)view.getContext('2d').putImageData(im,0,0)
 $('scopeNote').hidden=!type
 $('scopeNote').textContent=type?title:''
 for(const [id,label,count] of [['shadowClip','暗',shadows],['lightClip','亮',highlights]]){
  const percent=(100*count/n).toFixed(1)
  $(id).textContent=label+' '+percent+'%'
  $(id).classList.toggle('hasClip',Number(percent)>0)
 }
 if(type){
  const ctx=$('hist').getContext('2d')
  ctx.clearRect(0,0,512,200)
  ctx.strokeStyle='#495566';ctx.beginPath()
  if(type===1)for(let i=0;i<=4;i++){ctx.moveTo(0,50*i);ctx.lineTo(512,50*i)}
  else{
   for(let r of [32,64,96]){ctx.moveTo(256+r,100);ctx.arc(256,100,r,0,2*Math.PI)}
   ctx.moveTo(256,0);ctx.lineTo(256,200);ctx.moveTo(150,100);ctx.lineTo(362,100)
  }
  ctx.stroke();ctx.fillStyle='#8cebd4'
  hits.forEach((count,i)=>{if(count){ctx.globalAlpha=Math.min(1,.19+Math.log2(count)*.13);ctx.fillRect(i%512,i>>9,1,1)}})
  ctx.globalAlpha=1
 }
 updateMask()
}
function updateMask(){
 drawCrop();updateRepairUI()
 const o=$('overlay')
 o.hidden=selected!==4||!before.hidden||activeLayer().visible===false
 if(o.hidden)return
 o.width=view.width;o.height=view.height
 if(!$('reveal').checked&&!stroke)return
 const ctx=o.getContext('2d')
 const tmp=document.createElement('canvas')
 tmp.width=base.width;tmp.height=base.height
 tmp.getContext('2d').putImageData(mask(values,base.width,base.height,0,base.height,!!stroke),0,0)
 const rotated=orient(tmp,values)
 o.width=rotated.width;o.height=rotated.height
 ctx.drawImage(rotated,0,0)
 ctx.globalCompositeOperation='source-in';ctx.fillStyle='#ff375f88';ctx.fillRect(0,0,o.width,o.height)
}
function curvePlot(){
 const ctx=$('curve').getContext('2d'),lut=tone(values,curveStart())
 ctx.clearRect(0,0,256,256)
 ctx.strokeStyle='#505762';ctx.beginPath()
 for(let i=0;i<=256;i+=64){ctx.moveTo(i,0);ctx.lineTo(i,256);ctx.moveTo(0,i);ctx.lineTo(256,i)}
 ctx.moveTo(0,255);ctx.lineTo(255,0);ctx.stroke()
 ctx.beginPath();ctx.strokeStyle=['#96c7ff','#ff8181','#71df9b','#80adff'][$('component').selectedIndex];ctx.lineWidth=2
 lut.forEach((y,x)=>ctx.lineTo(x,255-y));ctx.stroke()
 for(let i=64;i<=192;i+=64){ctx.beginPath();ctx.fillStyle='#fff';ctx.arc(i,255-lut[i],6,0,7);ctx.fill()}
}
function panelMode(k){
 toggleExtras(k)
 if(k!==4&&solo){setSolo(false);draw()}
 if(k===4)listLayers()
 $('local').hidden=k!==4;$('curves').hidden=k!==5;$('mix').hidden=k!==6
 $('cropUI').hidden=k!==8;$('mono').hidden=k!==2;$('repairUI').hidden=k!==REPAIR_GROUP
 if(k===4||k===8||k===REPAIR_GROUP)comparing(false)
 updateMask()
 Array.from($('swatches').children).forEach((b,i)=>b.ariaPressed=String(i===band))
}
function resetDisplays(){
 alphaCache.clear();regionCache.clear();setSolo(false);stroke=null;band=0
 $('scope').selectedIndex=$('mode').selectedIndex=0
 $('clip').ariaPressed=$('grid').ariaPressed='false'
 $('frame').classList.remove('gridlines')
 $('reveal').checked=true;$('mode').onchange()
}
function bootPro(){
 setupLayers()
 setupCrop()
 $('scope').onchange=draw
 for(let id of ['grid','clip'])$(id).onclick=()=>{
  const on=$(id).ariaPressed!=='true'
  $(id).ariaPressed=String(on)
  if(id==='grid')$('frame').classList.toggle('gridlines',on)
  else draw()
 }
 hues.forEach((h,i)=>{
  const b=document.createElement('button')
  b.style.setProperty('--swatch','hsl('+h+' 82% 58%)')
  b.title=names[i];b.setAttribute('aria-label',names[i]+'色')
  b.onclick=()=>{band=i;showGroup(6)}
  $('swatches').append(b)
 })
 $('mixReset').onclick=()=>{values.fill(0,23,47);commit()}
 $('curveReset').onclick=()=>{values.fill(0,curveStart(),curveStart()+3);commit()}
 const curve=$('curve')
 let point=null
 function shift(e){
  const rect=curve.getBoundingClientRect()
  if(point===null)point=clamp(Math.round((e.clientX-rect.left)*4/rect.width),1,3)
  const el=$('f'+(curveStart()-1+point))
  el.value=Math.round(clamp((1-(e.clientY-rect.top)/rect.height)*255-64*point,-100,100))
  el.dispatchEvent(new Event('input'))
 }
 curve.onpointerdown=e=>{curve.setPointerCapture(e.pointerId);shift(e)}
 curve.onpointermove=e=>{if(point!==null)shift(e)}
 curve.onlostpointercapture=()=>{point=null;commit()}
 const o=$('overlay')
 for(const id of ['soft','radius']){
  const readout=document.createElement('output')
  $(id).before(readout)
  $(id).oninput=()=>readout.textContent=' '+$(id).value+'%'
  $(id).oninput()
 }
 $('mode').onchange=()=>{
  $('maskTip').textContent=['拖动涂抹，再调下方参数。','拖动擦除部分选区。','从中心向外拖动设置半径。','从全效位置拖到零效果位置。','点选天空或墙面，扩展相邻近似颜色。容差作用于下一次点选，可用擦除修边。'][$('mode').selectedIndex]
  $('radius').parentElement.hidden=$('mode').selectedIndex>1
  $('soft').parentElement.hidden=$('mode').selectedIndex>=3
  $('tolLabel').hidden=$('mode').selectedIndex!==4
 }
 $('invert').onclick=()=>{values[80]=[...layers(values),{type:4}];commit()}
 $('clearMask').onclick=()=>{values[80]=null;commit()}
 $('reveal').onchange=updateMask
 function addPoint(e){
  const r=o.getBoundingClientRect()
  const point=toOriginal(e,r)
  if(stroke.type>=2&&stroke.points.length>1)stroke.points[1]=point
  else stroke.points.push(point)
  cancelAnimationFrame(frame);frame=requestAnimationFrame(updateMask)
 }
 o.onpointerdown=e=>{
  if(stroke||e.button!==0)return
  if($('mode').selectedIndex===4){
   const r=o.getBoundingClientRect()
   const point=toOriginal(e,r)
   values[80]=[...layers(values),{type:5,points:[point],tol:+$('tol').value}]
   $('reveal').checked=true;commit();return
  }
  o.setPointerCapture(e.pointerId)
  stroke={type:$('mode').selectedIndex,points:[],size:+$('radius').value/100,feather:+$('soft').value/100}
  $('reveal').checked=true;addPoint(e)
 }
 o.onpointermove=e=>{if(stroke&&o.hasPointerCapture(e.pointerId))addPoint(e)}
 o.onlostpointercapture=()=>{
  if(!stroke)return
  values[80]=[...layers(values),stroke];stroke=null;commit()
 }
 for(const i of localKeys)$('f'+i).addEventListener('input',()=>{
  $('reveal').checked=false
  if(!values[80])notify('请先在照片上画出选区')
 })
}

// Store framing independently so changing the crop never moves existing brush strokes.
function cropPixels(w,h){
 const r=values[81]
 if(!r)return {x:0,y:0,w,h}
 const W=clamp(Math.round(r.w*w),1,w),H=clamp(Math.round(r.h*h),1,h)
 return {x:clamp(Math.round(r.x*w),0,w-W),y:clamp(Math.round(r.y*h),0,h-H),w:W,h:H}
}
function drawCrop(){
 const box=$('cropBox'),r=values[81]
 box.hidden=(!r&&selected!==8)||!before.hidden
 if(box.hidden)return
 $('ratio').selectedIndex=r?.ratio??6
 $('extent').value=r?.extent??100
 $('cropPercent').value=$('extent').value+'%'
 const size=outputArea()
 $('cropDims').textContent=size.w+' × '+size.h+' px'
 for(let [field,key] of [['left','x'],['top','y'],['width','w'],['height','h']])
  box.style[field]=100*(r?.[key]??(key==='x'||key==='y'?0:1))+'%'
 box.classList.toggle('moving',selected===8)
 box.tabIndex=selected===8?0:-1
 $('uncrop').disabled=!r
}
function setupCrop(){
 $('mono').onclick=()=>{values[6]=values[6]===-100?0:-100;commit()}
 const box=$('cropBox'),free=6
 const full=()=>({x:0,y:0,w:1,h:1,ratio:free,extent:100})
 function normalizedAspect(ratio,r){
  if(ratio===free)return r.w/r.h
  if(!ratio)return 1
  const [a,b]=$('ratio').options[ratio].value.split(':').map(Number)
  const g=geometry(source.width,source.height)
  return a*g.height/(b*g.width)
 }
 function store(r){
  const extent=Math.round(100*Math.max(r.w,r.h))
  values[81]={...r,extent}
  drawCrop()
 }
 function scaleFrame(){
  const r=values[81]||full(),ratio=$('ratio').selectedIndex,extent=+$('extent').value/100
  const aspect=normalizedAspect(ratio,r)
  const w=Math.min(1,aspect)*extent,h=Math.min(1,1/aspect)*extent
  store({x:clamp(r.x+(r.w-w)/2,0,1-w),y:clamp(r.y+(r.h-h)/2,0,1-h),w,h,ratio})
 }
 $('extent').oninput=scaleFrame;$('extent').onchange=commit
 $('ratio').onchange=()=>{
  const r=values[81]||full(),ratio=$('ratio').selectedIndex
  if(ratio===free)store({...r,ratio})
  else { $('extent').value=r.extent;scaleFrame() }
  commit()
 }
 $('uncrop').onclick=()=>{values[81]=null;commit()}
 $('applyCrop').onclick=()=>{commit();showGroup(-1)}
 let origin=null
 function move(r,x,y){
  store({...r,x:clamp(r.x+x,0,1-r.w),y:clamp(r.y+y,0,1-r.h)})
 }
 // Resize relative to the opposite corner, in normalized image coordinates.
 function resize(r,corner,dx,dy){
  const west=corner.endsWith('w'),north=corner.startsWith('n')
  const x=west?r.x+r.w:r.x,y=north?r.y+r.h:r.y
  const maxW=west?x:1-x,maxH=north?y:1-y
  const g=geometry(source.width,source.height)
  const minW=Math.min(maxW,Math.max(2/g.width,.01)),minH=Math.min(maxH,Math.max(2/g.height,.01))
  let w=clamp(r.w+(west?-dx:dx),minW,maxW),h=clamp(r.h+(north?-dy:dy),minH,maxH)
  if(r.ratio!==free){
   const a=normalizedAspect(r.ratio,r)
   const useWidth=Math.abs(dx)*g.width>=Math.abs(dy)*g.height
   const max=Math.min(maxW,maxH*a),min=Math.min(max,Math.max(minW,minH*a))
   w=clamp(useWidth?w:h*a,min,max);h=w/a
  }
  store({...r,x:west?x-w:x,y:north?y-h:y,w,h})
 }
 box.onpointerdown=e=>{
  if(selected!==8||e.button!==0||!e.isPrimary)return
  const r=values[81]||full(),corner=e.target.dataset.corner
  if(!corner&&!values[81])return
  e.preventDefault();box.focus({preventScroll:true})
  box.setPointerCapture(e.pointerId)
  origin={r,corner,x:e.clientX,y:e.clientY,changed:false}
 }
 box.onpointermove=e=>{
  if(!origin)return
  const rect=view.getBoundingClientRect()
  const dx=(e.clientX-origin.x)/rect.width,dy=(e.clientY-origin.y)/rect.height
  if(!dx&&!dy&&!origin.changed)return
  origin.changed=true
  if(origin.corner)resize(origin.r,origin.corner,dx,dy)
  else move(origin.r,dx,dy)
 }
 box.onlostpointercapture=()=>{const changed=origin?.changed;origin=null;if(changed)commit()}
 box.onkeydown=e=>{
  if(selected!==8||!e.key.startsWith('Arrow'))return
  e.preventDefault()
  const r=values[81]||full()
  const x=.01*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),y=.01*((e.key==='ArrowDown')-(e.key==='ArrowUp'))
  if(e.shiftKey)resize(r,'se',x,y)
  else if(values[81])move(r,x,y)
  else return
  commit()
 }
}

// Local controls and slot 80 mirror the selected layer for old drafts and the existing controls.
// Never mutate a layer or stroke referenced by an earlier undo snapshot.
function emptyLayer(name='蒙版 1'){
 return {name,visible:true,strength:100,paths:null,params:Array(7).fill(0)}
}
function layerItems(v=values){
 const items=v[82]?.items.slice()||[emptyLayer()]
 const i=v[82]?.index||0
 items[i]={...items[i],paths:v[80],params:localKeys.map(k=>v[k])}
 return items
}
function activeLayer(){return values[82]?.items[values[82].index]||emptyLayer()}
function packLayer(){
 const state=values[82]
 if(!state)return
 const item=activeLayer()
 if(item.paths!==values[80]||item.params.some((x,i)=>x!==values[localKeys[i]])){
  values[82]={index:state.index,items:layerItems()}
 }
}
function setSolo(on){
 solo=on
 $('solo').ariaPressed=String(on)
 $('solo').textContent=on?'显示全部':'仅看当前'
}
function setLayer(items,index,selection=false){
 if(stroke)return
 const item=items[index]
 values[82]={items,index}
 values[80]=item.paths
 localKeys.forEach((k,i)=>values[k]=item.params[i]||0)
 if(selection){
  historyList[position]=values.slice()
  sync()
 }else commit()
}
function listLayers(){
 const index=values[82]?.index||0,items=layerItems()
 const stack=$('stack')
 const focused=document.activeElement
 const key=focused?.dataset.key
 const scroll=stack.scrollTop
 stack.replaceChildren()
 $('maskCount').textContent=items.length+' / 12 蒙版'
 items.forEach((item,i)=>{
  const row=document.createElement('div')
  const pick=document.createElement('button'),eye=document.createElement('button')
  row.className='maskRow'
  pick.ariaPressed=String(i===index)
  pick.title=item.name
  pick.dataset.key='pick'+i
  pick.textContent=item.name
  pick.onclick=()=>{setLayer(layerItems(),i,true);$('reveal').checked=true;updateMask()}
  eye.dataset.key='eye'+i
  eye.ariaPressed=String(item.visible)
  eye.setAttribute('aria-label',(item.visible?'隐藏':'显示')+item.name)
  eye.textContent=item.visible?'可见':'隐藏'
  eye.onclick=()=>{
   const next=layerItems()
   next[i]={...next[i],visible:!next[i].visible}
   setLayer(next,index)
  }
  row.append(pick,eye);stack.append(row)
 })
 stack.scrollTop=scroll
 if(key)stack.querySelector('[data-key="'+key+'"]')?.focus({preventScroll:true})
 $('strength').value=items[index].strength
 $('intensity').value=items[index].strength+'%'
 const smart=items[index].paths?.find(p=>p.type===6)
 $('smartFeatherRow').hidden=!smart
 $('smartFeather').value=smart?.smartFeather||0
 $('smartFeatherValue').value=$('smartFeather').value+'%'
 $('local').classList.toggle('layerOff',!items[index].visible)
 $('addLayer').disabled=$('copyLayer').disabled=items.length>=12
}
function setupLayers(){
 $('tol').oninput=()=>$('tolVal').value=$('tol').value
 function add(copy){
  const items=layerItems()
  const current=items[values[82]?.index||0]
  let n=1
  while(items.some(m=>m.name==='蒙版 '+n))n++
  items.push(copy?{...current,name:current.name.slice(0,20)+' 副本',visible:true}:emptyLayer('蒙版 '+n))
  $('mode').selectedIndex=0;$('mode').onchange()
  $('reveal').checked=true
  setLayer(items,items.length-1)
  $('stack').scrollTop=$('stack').scrollHeight
 }
 $('addLayer').onclick=()=>add(false)
 $('copyLayer').onclick=()=>add(true)
 $('renameLayer').onclick=()=>{
  const items=layerItems(),i=values[82]?.index||0
  const name=prompt('蒙版名称，例如天空、人物或背景',items[i].name)?.trim()
  if(!name)return
  items[i]={...items[i],name:name.slice(0,24)}
  setLayer(items,i)
 }
 $('deleteLayer').onclick=()=>{
  const items=layerItems(),i=values[82]?.index||0
  items.splice(i,1)
  if(!items.length)items.push(emptyLayer())
  setLayer(items,Math.min(i,items.length-1))
  notify('已删除，可撤销')
 }
 $('neutral').onclick=()=>{
  const items=layerItems(),i=values[82]?.index||0
  items[i]={...items[i],params:Array(7).fill(0),strength:100}
  setLayer(items,i)
 }
 $('strength').oninput=()=>{
  const items=layerItems(),index=values[82]?.index||0
  items[index]={...items[index],strength:+$('strength').value}
  values[82]={items,index}
  $('intensity').value=$('strength').value+'%'
  $('reveal').checked=false
  cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)
 }
 $('strength').onchange=commit
 $('smartFeather').oninput=()=>{
  if(stroke)return
  const amount=+$('smartFeather').value
  values[80]=layers(values).map(p=>p.type===6?{...p,smartFeather:amount}:p)
  $('smartFeatherValue').value=amount+'%'
  cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)
 }
 $('smartFeather').onchange=commit
 $('solo').onclick=()=>{setSolo(!solo);$('reveal').checked=false;draw()}
}
// Flood fill uses the original preview, so later edits don't change the region.
const regionCache=new Map()
function similarRegion(item){
 if(regionCache.has(item))return regionCache.get(item)
 const {width:w,height:h,data:d}=base
 const [u,v]=item.points[0]
 const start=clamp(Math.floor(v*h),0,h-1)*w+clamp(Math.floor(u*w),0,w-1)
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const ctx=c.getContext('2d'),result=ctx.createImageData(w,h)
 const queue=new Int32Array(w*h),seen=new Uint8Array(w*h)
 let tail=0
 function visit(p){
  if(seen[p])return
  seen[p]=1
  let delta=0
  for(let k=0;k<3;k++)delta+=(d[4*p+k]-d[4*start+k])**2
  if(delta>item.tol**2)return
  queue[tail++]=p
  result.data[p*4+3]=255*clamp(4*(1-Math.sqrt(delta)/item.tol))
 }
 visit(start)
 for(let j=0;j<tail;j++){
  const p=queue[j]
  if(p%w)visit(p-1)
  if(p%w<w-1)visit(p+1)
  if(p>=w)visit(p-w)
  if(p<w*(h-1))visit(p+w)
 }
 ctx.putImageData(result,0,0)
 if(regionCache.size>=4)regionCache.delete(regionCache.keys().next().value)
 regionCache.set(item,c)
 return c
}
