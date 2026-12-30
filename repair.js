'use strict'
// Non-destructive, normalized photo-space clone/spot repair. No network/model.
const REPAIR_GROUP=10,REPAIR_SLOT=83,MAX_REPAIR_DABS=1800
let repairStroke=null,repairSample=null,repairPicking=false,repairPreviewCanvas=null,repairStampCanvas=null
const repairItems=v=>v[REPAIR_SLOT]||[]
const repairCount=v=>repairItems(v).reduce((n,s)=>n+s.dabs.length,0)
const repairClamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
function sampleCenter(p,r,w,h){
 return [repairClamp(p[0],r/w,1-r/w),repairClamp(p[1],r/h,1-r/h)]
}
function repairRadius(size,w,h){return Math.max(.75,Math.min(w,h)*size/2)}
// Choose a nearby source with similar boundary colour. Sample outside the
// target disk; the ring comparison is an approximation, not generative inpaint.
function repairAutoSource(data,w,h,p,size){
 const r=repairRadius(size,w,h),cx=p[0]*w,cy=p[1]*h
 const ring=[]
 for(let i=0;i<12;i++){
  let a=2*Math.PI*i/12,dx=Math.cos(a)*r*1.18,dy=Math.sin(a)*r*1.18
  const x=Math.round(cx+dx),y=Math.round(cy+dy)
  if(x>=0&&x<w&&y>=0&&y<h)ring.push([dx,dy,(x+y*w)*4])
 }
 let best=null,bestScore=Infinity
 for(const scale of [2.3,3.5,5])for(let i=0;i<8;i++){
  const a=2*Math.PI*i/8,x=cx+Math.cos(a)*r*scale,y=cy+Math.sin(a)*r*scale
  if(x-r<0||x+r>w-1||y-r<0||y+r>h-1)continue
  let sum=0,n=0
  for(const [dx,dy,j] of ring){
   const xx=Math.round(x+dx),yy=Math.round(y+dy)
   if(xx<0||xx>=w||yy<0||yy>=h)continue
   const k=(xx+yy*w)*4
   for(let c=0;c<3;c++)sum+=Math.abs(data[j+c]-data[k+c])
   n+=3
  }
  if(!n)continue
  const score=sum/n+scale*.25
  if(score<bestScore){bestScore=score;best=[x/w,y/h]}
 }
 return best
}
// Stable interpolated dabs, independent of pointer event frequency and zoom.
function repairPathPoints(last,p,size,w,h,limit){
 const dx=(p[0]-last[0])*w,dy=(p[1]-last[1])*h,d=Math.hypot(dx,dy)
 const spacing=Math.max(1,repairRadius(size,w,h)*.65)
 if(d<spacing)return []
 const n=Math.min(limit,Math.ceil(d/spacing))
 return Array.from({length:n},(_,i)=>[last[0]+(p[0]-last[0])*(i+1)/n,last[1]+(p[1]-last[1])*(i+1)/n])
}
function repairRect(dab,size,w,h,imgW,imgH){
 const diameter=Math.min(Math.min(w,h),Math.max(2,Math.ceil(2*repairRadius(size,w,h))))
 const half=diameter/2
 const [sx,sy]=sampleCenter([dab.sx,dab.sy],half,w,h)
 return {x:dab.x*w-half,y:dab.y*h-half,d:diameter,
         sx:(sx*w-half)*imgW/w,sy:(sy*h-half)*imgH/h,
         sw:diameter*imgW/w,sh:diameter*imgH/h}
}
// A source patch is sampled from the original image and soft-composited.
// The same normalized dabs are rendered into preview, 100% strips and export.
function paintRepairs(ctx,w,h,top,v,img,live=null){
 const strokes=live?[...repairItems(v),live]:repairItems(v)
 if(!img||!strokes.length)return
 const stamp=repairStampCanvas??=(document.createElement('canvas'))
 for(const stroke of strokes)for(const dab of stroke.dabs){
  const b=repairRect(dab,stroke.size,w,h,img.width,img.height)
  if(b.y+b.d<=top||b.y>=top+ctx.canvas.height)continue
  if(stamp.width!==b.d||stamp.height!==b.d){stamp.width=stamp.height=b.d}
  const c=stamp.getContext('2d')
  c.globalCompositeOperation='source-over';c.clearRect(0,0,b.d,b.d)
  c.fillStyle='#fff';c.fillRect(0,0,b.d,b.d)
  c.drawImage(img,b.sx,b.sy,b.sw,b.sh,0,0,b.d,b.d)
  const r=b.d/2,g=c.createRadialGradient(r,r,0,r,r,r)
  g.addColorStop(0,'rgba(0,0,0,1)')
  g.addColorStop(Math.min(.999,1-stroke.feather),'rgba(0,0,0,1)')
  g.addColorStop(1,'rgba(0,0,0,0)')
  c.globalCompositeOperation='destination-in';c.fillStyle=g;c.fillRect(0,0,b.d,b.d)
  c.globalCompositeOperation='source-over'
  ctx.save();ctx.globalAlpha=stroke.opacity;ctx.drawImage(stamp,b.x,b.y-top,b.d,b.d);ctx.restore()
 }
}
function repairedPixels(im,v,live=null){
 if(!repairItems(v).length&&!live)return new Uint8ClampedArray(im.data)
 const c=repairPreviewCanvas??=(document.createElement('canvas'))
 if(c.width!==im.width||c.height!==im.height){c.width=im.width;c.height=im.height}
 const ctx=c.getContext('2d',{willReadFrequently:true})
 ctx.putImageData(im,0,0);paintRepairs(ctx,c.width,c.height,0,v,source,live)
 return ctx.getImageData(0,0,c.width,c.height).data
}
function originalToRepairView(p){
 const g=geometry(base.width,base.height),x=(p[0]-.5)*base.width*g.z,y=(p[1]-.5)*base.height*g.z
 const c=Math.cos(g.angle),s=Math.sin(g.angle)
 return [.5+(x*c-y*s)/g.width,.5+(x*s+y*c)/g.height]
}
function refreshRepairControls(){
 const auto=$('repairMode').value==='auto'
 $('repair').ariaPressed=String(auto)
 $('repairClone').ariaPressed=String(!auto)
 $('repairSample').ariaPressed=String(repairPicking)
 $('repairSample').disabled=auto
 $('repairStatus').textContent=auto?'自动寻找邻近、色调相近的取样区域。':repairPicking?'请点击一块干净区域作为取样点。':repairSample?'已取样，点击或涂抹目标区域；Alt / Option 或取样按钮可重新选点。':'先点击取样点，再点击或涂抹修复区域。'
 $('repairSizeValue').value=$('repairSize').value+'%'
 $('repairFeatherValue').value=$('repairFeather').value+'%'
 $('repairOpacityValue').value=$('repairOpacity').value+'%'
 $('repairCount').textContent=repairItems(values).length+' 笔修复'
 $('repairClear').disabled=!repairItems(values).length
 const marker=$('repairSourceMark')
 marker.hidden=auto||!repairSample||!base||selected!==REPAIR_GROUP||!before.hidden
 if(!marker.hidden){
  const [x,y]=originalToRepairView(repairSample)
  marker.style.left=100*x+'%';marker.style.top=100*y+'%'
 }
}
function updateRepairUI(){
 const on=selected===REPAIR_GROUP&&!!source&&before.hidden&&document.body.classList.contains('studio')
 $('repairOverlay').hidden=!on
 if(!on)$('repairCursor').hidden=true
 refreshRepairControls()
}
function resetRepair(){
 repairStroke=null;repairSample=null;repairPicking=false
 if(repairPreviewCanvas)repairPreviewCanvas.width=0
 if(repairStampCanvas)repairStampCanvas.width=0
 $('repairMode').value='auto';$('repairSize').value=3;$('repairFeather').value=65;$('repairOpacity').value=100
 $('repairOverlay').hidden=$('repairCursor').hidden=$('repairSourceMark').hidden=true
}
function wantsRepair(q){
 return /修复|污点|瑕疵|仿制|杂物|水印|灰尘/.test(q)&&/打开|进入|开始|定位|带我|切换|帮我|去掉|移除|消除|去水印/.test(q)&&!/不要|不用|别|为什么|是否|不想|是什么/.test(q)
}
function localRepairPlan(){
 return {title:'局部修复',answer:'本地引导 · 如果图中确有小污点或简单背景杂物，可以用修复画笔。自动模式借用邻近纹理；复杂边缘请手动取样。',refs:[],
  steps:[{tool:'repair.brush',index:'repair',direction:'select',tip:'打开修复画笔，选择略大于瑕疵的笔刷，短涂；若自动取样不合适，选择干净区域再手动仿制。放大检查边缘，出现重复纹理或残影就撤销。'}]}
}
function setupRepair(){
 const overlay=$('repairOverlay'),cursor=$('repairCursor'),mode=$('repairMode')
 function choose(v){mode.value=v;repairPicking=false;refreshRepairControls()}
 $('repair').onclick=()=>choose('auto')
 $('repairClone').onclick=()=>choose('clone')
 $('repairSample').onclick=()=>{repairPicking=!repairPicking;refreshRepairControls()}
 for(const id of ['repairSize','repairFeather','repairOpacity'])$(id).oninput=refreshRepairControls
 $('repairClear').onclick=()=>{values[REPAIR_SLOT]=null;commit()}
 function moveCursor(e){
  if(!source||overlay.hidden)return
  const rect=view.getBoundingClientRect(),g=geometry(source.width,source.height)
  const d=+$('repairSize').value/100*Math.min(source.width,source.height)*g.z*rect.width/g.width
  Object.assign(cursor.style,{left:e.clientX-rect.left+'px',top:e.clientY-rect.top+'px',width:Math.max(2,d)+'px',height:Math.max(2,d)+'px'})
  cursor.hidden=false
 }
 function newDab(p,stroke){
  if(stroke.dabs.length>=stroke.limit)return false
  let s=stroke.offset?sampleCenter([p[0]+stroke.offset[0],p[1]+stroke.offset[1]],repairRadius(stroke.size,base.width,base.height),base.width,base.height):
   repairAutoSource(base.data,base.width,base.height,p,stroke.size)
  if(!s)return false
  stroke.dabs.push({x:p[0],y:p[1],sx:s[0],sy:s[1]})
  stroke.last=p;return true
 }
 function queue(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 overlay.onpointerdown=e=>{
  if(overlay.hidden||e.button!==0||repairStroke||busy||!source)return
  const p=toOriginal(e,view.getBoundingClientRect())
  if(repairPicking||e.altKey){repairSample=p;choose('clone');refreshRepairControls();return}
  if(mode.value==='clone'&&!repairSample){repairPicking=true;refreshRepairControls();notify('先选择干净的取样点');return}
  const remaining=MAX_REPAIR_DABS-repairCount(values)
  if(remaining<=0){notify('修复笔刷达到当前图片的处理上限，可撤销部分修复');return}
  const s={size:+$('repairSize').value/100,feather:+$('repairFeather').value/100,opacity:+$('repairOpacity').value/100,
           offset:mode.value==='clone'?[repairSample[0]-p[0],repairSample[1]-p[1]]:null,dabs:[],last:p,limit:remaining}
  if(!newDab(p,s)){notify('未找到合适邻近区域，请使用手动取样');return}
  e.preventDefault();repairStroke=s;overlay.setPointerCapture(e.pointerId)
  moveCursor(e);queue()
 }
 overlay.onpointermove=e=>{
  moveCursor(e)
  if(!repairStroke||!overlay.hasPointerCapture(e.pointerId))return
  let p=toOriginal(e,view.getBoundingClientRect())
  const points=repairPathPoints(repairStroke.last,p,repairStroke.size,base.width,base.height,repairStroke.limit-repairStroke.dabs.length)
  let changed=false
  for(const point of points)changed=newDab(point,repairStroke)||changed
  if(changed)queue()
 }
 overlay.onpointerleave=()=>{cursor.hidden=true}
 overlay.onlostpointercapture=()=>{
  if(!repairStroke)return
  const {size,feather,opacity,dabs}=repairStroke
  repairStroke=null
  if(dabs.length){values[REPAIR_SLOT]=[...repairItems(values),{size,feather,opacity,dabs}];cancelAnimationFrame(frame);commit()}
 }
 refreshRepairControls()
}
