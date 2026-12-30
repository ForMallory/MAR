// Original, deterministic practice illustration. No external resources.
function lake(){
 const c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=1600;c.height=1300
 let seed=487
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const sky=g.createLinearGradient(0,0,0,850)
 ;['#6499b5','#f9cba9','#ffab6b','#ffd79d'].forEach((s,i)=>sky.addColorStop([0,.51,.78,1][i],s))
 fill(sky,0,0,1600,1300)
 for(let i=0;i<480;i++){
  let x=rand()*1700,y=rand()*520
  fill('#ffe0b818',x,y,rand()*250,rand()*3)
 }
 g.fillStyle='#fff7cf';g.beginPath();g.arc(1060,424,98,0,7);g.fill()
 // Fractal ridgelines fading into haze
 function ridge(points,color,trees){
  let last=0
  for(let x=0;x<1600;x++){
   let k=x/1600*(points.length-1),j=Math.floor(k)
   last=last*.94+(rand()-.5)*5
   let y=points[j]+(points[j+1]-points[j])*(k-j)+last
   for(let n=1;n<8;n++)y+=Math.sin(x*.026*n*n+j*0+n*points[0])*16/n
   fill(color,x,Math.round(y),1,870)
   if(trees&&rand()<.24){
    let h=rand()*trees*(.2+Math.abs(900-x)/900)
    for(let i=1;i<h;i++)fill(color,x-i*.12*rand(),y-h+i,i*.23*rand()+1,2)
   }
  }
 }
 ridge([440,335,516,417,510,596,548,476,530,380,450],'#d18872')
 ridge([340,428,487,588,565,656,620,656,555,475,378],'#ad6e66')
 ridge([285,395,522,592,692,741,693,592,571,420],'#645b68',16)
 ridge([410,531,641,712,775,800,743,702,638,510],'#324759',45)
 ridge([485,617,730,792,820,830,800,770,725,655],'#142f40',98)
 const horizon=841
 for(let y=horizon;y<1300;y++){
  let d=y-horizon
  g.drawImage(c,0,horizon-1-d,1600,1,(rand()-.5)*d*.12,y,1600,1)
  fill('#20526a72',0,y,1600,1)
  for(let i=0;i<28;i++)fill(rand()<.5?'#ffd2a32a':'#102b3e30',rand()*1600,y,rand()*d*.22+2,1)
  if(rand()<.87)fill('#ffce8970',1060+(rand()-.6)*(d*.6+20),y,rand()*54,2)
 }
 function poly(color,...a){
  g.fillStyle=color;g.beginPath()
  for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1])
  g.closePath();g.fill()
 }
 poly('#122633',975,1010,1141,1006,1116,1027,1000,1027)
 fill('#392827',1058,794,4,218)
 poly('#fff5d7',1052,795,1052,995,975,999)
 poly('#ef7a3f',1067,829,1130,990,1067,995)
 for(let y=1030;y<1250;y+=2)g.drawImage(c,960,2056-y,190,1,960+(rand()-.5)*26,y,190,1)
 const im=g.getImageData(0,0,1600,1300)
 for(let i=0;i<im.data.length;i+=4){
  let n=(rand()+rand()-1)*13
  for(let j=0;j<3;j++)im.data[i+j]+=n
 }
 g.putImageData(im,0,0)
 return c
}
