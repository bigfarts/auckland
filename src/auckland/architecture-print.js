// Original miniatures for illuminated property displays and window
// posters. These are decorative prints, independent of actual residents,
// stock levels, film listings or offers. No addresses, dates or prices.
import * as T from '../../vendor/three/three.module.js'
import {lampExposure} from './architecture-light.js'
import {glint} from './architecture-panes.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin} from '../reflections.js'
import {grocerArt} from './architecture-grocer.js'
import {lightRows,printRows} from './architecture-print-sheet.js'

function studio(c,tile){
  let seed=Math.imul(tile+1,413895043)
  const f=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pick=a=>a[Math.floor(a.length*f())]
  const box=(x,y,w,h,colour)=>{
    c.fillStyle=colour
    c.fillRect(x,y,w,h)
  }
  const oval=(x,y,w,h,colour,angle=0)=>{
    c.fillStyle=colour
    c.beginPath()
    c.ellipse(x,y,w,h,angle,0,Math.PI*2)
    c.fill()
  }
  const shape=(colour,...points)=>{
    c.fillStyle=colour
    c.beginPath()
    for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1])
    c.closePath()
    c.fill()
  }
  const wash=(top,bottom,a,h)=>{
    const paint=c.createLinearGradient(0,a,0,h)
    paint.addColorStop(0,top)
    paint.addColorStop(1,bottom)
    return paint
  }
  const type=(x,y,label,font,colour,width)=>{
    c.font=font
    c.textAlign='center'
    c.fillStyle=colour
    c.fillText(label,x,y,width)
  }
  function copy(x,y,w,n,ink,height=2){
    for(let line=0;line<n;line++){
      let left=x
      const right=x+w*(line===n-1?.55+.24*f():1)
      while(left<right){
        const len=height*(.7+7.1*f())
        box(left,y,Math.min(len,right-left),height,ink)
        left+=len+height
      }
      y+=height*2.08
    }
  }
  const olive=['#212e18','#3d5027','#5f722e','#91a344','#737437','#777f29']
  function tree(x,y,r,close=false){
    if(close)box(x-r*.062,y-r,r*.129,2.81*r,'#42372c')
    oval(x,y,r,r*1.12,olive[0])
    for(let j=0;j<35;j++){
      const t=f()*Math.PI*2,d=Math.sqrt(f())*r
      const dx=d*Math.cos(t),dy=d*Math.sin(t)
      const size=(.08+f()*.229)*r
      const k=Math.max(0,Math.min(5,Math.floor(1.061+2.8*f()-(dy+dx)*2.64/r)))
      oval(x+dx,y+dy,size,size*1.26,olive[k])
    }
  }
  function building(x,y,w,h,style){
    const dark=pick(['#232732','#423933','#2a2723','#374146'])
    const paper=pick(['#fffcf2','#faf6ee','#efe6d9'])
    const timber=pick(['#cfad93','#f9f3e9','#fbf7ed','#eef0e7','#c69165'])
    const plain=style===2||style===3
    const trim=plain?dark:paper
    const eave=plain?wash('#3f4040','#1e2024',y-8,y):pick(['#605754','#595751','#9e4832','#64605f'])
    const frontY=y+h,roof=y-(plain?5:w*.129)
    const face=style===2?paper:timber
    const depth=style===0?12:19
    shape('#68584d',x+w,y,x+w+depth,y-2,x+w+depth,frontY-3,x+w,frontY)
    box(x,y,w,h,face)
    if(!plain)for(let v=y+2;v<frontY;v+=2.8)box(x,v,w,.7,'#5f433721')
    const top=plain?4:w*.21
    shape(eave,x-4,y,x+top,roof,x+w-top*.19,roof-1,x+w+depth+2,y-2,x+w+3,y)
    if(!plain){
      for(let i=0;i<w;i+=3)shape('#ffffff30',x+i,y,x+top+i*.748,roof,x+top+i*.748+.63,roof,x+i+.71,y)
      if(style===1)box(x+w*.76,roof-5,6,10,'#8c5c4d')
    }
    shape('#29212475',x,y,x+w,y,x+w,frontY-h*.706,x+w*.17,y+5)
    box(x-3,y-1,w+5,2,trim)
    const count=Math.floor(w/(plain?28:22)),unit=(w-5)/count
    const panes=plain?3:2
    const rows=h>44?2:1,dy=h/rows
    const topLight=style===0
    for(let j=0;j<rows;j++)for(let i=0;i<count;i++){
      const left=x+3+unit*i,head=y+4+j*dy
      const a=left+unit*.1,span=unit*.726
      const drop=j===rows-1&&i===count-1?dy-4:dy*.674
      box(a-1.1,head-1,span+2,drop+2,'#332a26')
      box(a-.6,head-.6,span+1.24,drop+1.2,trim)
      for(let q=0;q<panes;q++){
        const s=a+q*span/panes
        const soft=f()<.19
        box(s,head,span/panes-1,drop,wash(soft?'#c7c6bb':'#557385',soft?'#817b6b':'#182222',head,head+drop))
        box(s+1,head+1,1,drop-1,'#ffffff36')
      }
      if(topLight)box(a,head+5,span,.793,trim)
      if(style<2){
        box(left-2,head-4,1.58,dy,trim)
        box(a-2,head+drop+1,span+3,1.73,paper)
      }
    }
    if(style===1){
      const hw=w*.398,g=x+hw*.554
      shape(paper,x-1,y+2,g,roof-5,x+hw+4,y+2)
      shape(dark,x-4,y+3,g,roof-8,x+hw+6,y+3,g,roof-5)
      box(g-3,y-6,6,4,'#856c56')
    }
    if(rows>1){
      const z=y+dy
      box(x-3,z-2,w+8,3.97,paper)
      box(x,z-12,w,10,'#55869c6c')
      for(let i=0;i<w;i+=9)box(x+i,z-12,.9,10,trim)
      box(x-1,z-12,w+1,1.27,trim)
    }
  }
  function scene(){
    const horizon=60
    box(0,0,192,horizon,wash(pick(['#2976b3','#5d90ce','#1a649b','#5f889a']),'#d5f2ff',0,horizon))
    for(let j=0;j<7;j++)oval(f()*192,f()*35,9+f()*35,2+f()*5,'#fff7ee3c')
    shape('#7e9290',0,41,48,31,152,51,192,38,192,74,0,74)
    if(tile%7===3){
      box(0,56,192,35,wash('#73a6b1','#116c99',56,91))
      for(let j=0;j<41;j++)box(f()*192,56+f()*30,1+f()*13,.7,'#fbf5ec79')
      for(let i=0;i<9;i++){
        const x=f()*222
        shape('#fffbf2',x,64,x+1,57-f()*12,x+6,64)
      }
      for(let i=0;i<7;i++)tree(i*41-4,96-f()*12,9+f()*10)
    }else{
      box(0,59,192,42,wash('#6d743a','#979f3d',59,92))
      const floor=81-f()*9,left=5+f()*26
      const extent=108+f()*41,height=(tile%4<2?23:42)+f()*15
      const y=floor-height
      for(let j=0;j<5;j++)tree(j*46+6,57,8+f()*17,true)
      shape('#373e24',left,floor-8,left+extent+21,floor-6,left+extent+34,floor+3,left+14,floor+4)
      shape('#c4b496',left+extent-25,floor,left+extent-7,floor,left+extent+10,100,left+extent-19,100)
      building(left,y,extent,height,tile%4)
      for(let i=0;i<6;i++)tree(left+i*11,floor+1,4+f()*4)
      if(f()<.69){
        const edge=left+extent-23
        box(-2,81,edge,11,'#dbd6c5')
        for(let x=0;x<edge;x+=3.3)box(x,79,2.5,14,'#f9f2e3')
      }
      tree(f()<.5?-4:193,38,23+f()*13,true)
      for(const x of [8,189])tree(x,86,7+f()*12)
    }
    box(0,0,192,92,wash('#0509111a','#301b0c07',0,91))
    box(0,91,192,39,'#f6f4ef')
    copy(9,97,96,1,'#252929',4.2)
    copy(9,106,123,3,'#69706e',1.36)
    for(let i=0;i<3;i++){
      const x=141+14*i
      box(x,97,10.5,9.2,'#5b6262')
      box(x+1,98,8.5,7.3,'#f5f4f2')
      box(x+1,100+i,8.5,2.7,'#7b8385')
    }
    copy(142,111,42,2,'#565f61',1.9)
  }
  function poster(){
    // Art prints for cinemas, bookshops and galleries are upright.
    const twilight=tile%3===0
    const coast=tile%2===0
    const ink=pick(['#202634','#2d2228','#263435','#171825','#191a16'])
    const light=pick(['#ecc283','#f6eee4','#fbf5cf'])
    const accent=pick(['#e23b26','#77b5c6','#feb851','#dd9775','#e9e299','#6fb1ac'])
    const sky=pick(['#418b93','#3b3866','#822729','#433037','#263c58'])
    box(0,0,128,192,ink)
    const paper=tile%3===1
    box(0,0,128,192,wash(sky,accent,21,146))
    if(twilight)for(let i=0;i<80;i++)oval(128*f(),94*f(),.4,.4,light)
    const sunX=29+f()*66,sunY=42+f()*38
    const size=9+f()*35
    oval(sunX,sunY,size,size,light)
    const border=paper?6:1
    if(coast){
      for(let i=0;i<7;i++){
        const offset=i*6
        const k=76+offset
        const u=f()*100+11
        shape(ink+'4f',0,k-2-f()*19,37,k-11,u,k-27,91,k+2,128,k-6,128,143,0,143)
      }
      box(0,121,128,72,ink)
      box(0,110,128,41,wash(accent,ink,110,151))
      for(let j=0;j<44;j++)box(sunX+f()*17-20,110+f()*24,f()*28,.84,light+'8a')
    }else{
      for(let i=0;i<27;i++){
        const x=f()*144-11,y=57+f()*54
        const d=12+f()*24
        box(x,y,d,162-y,ink+'cf')
        for(let row=y+2;row<134;row+=4)for(let col=x+2;col<x+d-3;col+=4)
          if(f()<.36)box(col,row,1.87,1.3,accent+'9f')
      }
      box(0,123,128,70,wash(ink+'00',ink,123,153))
    }
    if(paper){
      box(0,0,128,8,light)
      box(0,0,6,192,light)
      box(122,0,6,192,light)
      box(0,183,128,9,light)
    }
    copy(33,17,66,1,light,1.87)
    const offset=20+f()*5
    for(let i=0;i<9;i++)box(offset+i*9.1,142+2.5*f(),4+f()*3.2,12.2+f()*2.4,light)
    copy(23,161,82,2,light+'a2',.94)
    box(43,171,42,.68,accent)
  }
  function menu(){
    const paper=tile%2===0
    const dark=pick(['#193333','#312527','#1b2f29','#262829'])
    const light=pick(['#f2e0c2','#f2efde','#fbf4e5'])
    const ink=paper?dark:light,base=paper?light:dark
    const accent=paper?'#8f4025':'#e2b489'
    box(0,0,128,192,base)
    for(let x of [5,122])box(x,5,1,182,ink)
    for(let y of [5,186])box(5,y,118,1,ink)
    const coffee=tile>=36&&tile<38,bakery=tile>=38
    if(coffee){
      oval(65,45,37,25,accent)
      oval(65,43,36,24,light)
      oval(90,38,12,8,ink)
      oval(91,38,8,5,base)
      oval(62,40,24,20,'#b58663')
      oval(62,34,26,17,'#fffcf4')
      oval(62,34,23,14,'#915630')
      for(let t=0;t<5;t++)for(const s of [-1,1])oval(62+s*(t+2),42-t*3,t*.67+2,3,'#f7d591',s*.86)
      oval(62,35,.8,9,'#f7d591')
    }else if(bakery){
      for(let i=0;i<4;i++){
        const x=40+16*i,y=47+f()*3
        oval(x,y,11,20,dark,.46)
        oval(x-2,y-5,11,20,'#b15d1d',.46)
        oval(x-2,y-7,10,18,'#dc8d2b',.46)
        for(let j=-1;j<=1;j++)oval(x-1+j*3,y-8-8*j,7,2,'#f1c474',.75)
      }
    }
    const small=coffee||bakery,h=small?92:39
    type(64,h,coffee?'COFFEE':bakery?'BAKERY':'MENU',small?'bold 15px Georgia':'bold 21px Georgia',ink,101)
    box(21,h+7,86,.9,accent)
    for(let y=h+17;y<173;y+=small?16.5:22){
      copy(18,y,61,1,ink,2.99)
      copy(93,y,17,1,accent,2.7)
      copy(18,y+6,73,2,ink+'99',1.115)
    }
  }
  function botanical(){
    const fruit=tile>=44
    const ink=pick(['#335850','#6f3337','#473d5a','#dd9771'])
    const paper=pick(['#ebeca4','#efc0b0','#efe3c7','#fceeed'])
    const field=['#758c54','#334e35','#597c5a','#448268']
    const flower=['#b2291f','#e4653d','#e9a12f','#fbe7b7']
    box(0,0,128,192,paper)
    for(let i=0;i<26;i++){
      const x=f()*148-10,y=f()*130-8,r=6+f()*19
      const turn=f()*Math.PI*2
      oval(x,y,r*.47,r,pick(field),turn)
      oval(x,y,.7,r,ink,turn)
      if(f()<.416){
        const colour=pick(flower)
        if(fruit){
          oval(x+8,y+10,r*.88,r*.821,colour,turn)
          oval(x+12,y+5,r*.283,r*.146,paper+'98',-.74)
        }else{
          for(let j=0;j<9;j++){
            const a=j*6.28/9
            oval(x+Math.cos(a)*7,y+Math.sin(a)*7,r*.447,r*.235,colour,a)
          }
          oval(x,y,4,4,ink)
        }
      }
    }
    box(10,128,108,53,paper)
    box(20,137,88,1,ink)
    copy(25,145,92,1,ink,8)
    copy(25,163,93,3,ink,1.34)
  }
  if(tile<24)scene()
  else{
    c.translate(192,0)
    c.rotate(Math.PI*.5)
    if(tile<32)poster()
    else if(tile<40)menu()
    else if(tile<48)botanical()
    else grocerArt(tile-48,{oval,shape,box,type,wash})
  }
}
function prints(){
  const canvas=document.createElement('canvas')
  canvas.width=1536
  canvas.height=128*printRows
  const c=canvas.getContext('2d',{alpha:false})
  for(let tile=0;tile<8*printRows;tile++){
    c.save()
    c.translate(tile%8*192,Math.floor(tile/8)*128)
    c.beginPath()
    c.rect(0,0,192,128)
    c.clip()
    studio(c,tile)
    c.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

export function printMaterial(){
  // Build this once, on the first nearby window that uses a poster.
  const face=new T.MeshLambertMaterial({vertexColors:true,map:new T.Texture()})
  face.customProgramCacheKey=()=> 'Acrylic display cards'
  face.onBeforeCompile=s=>{
    if(!face.map.image)face.map=prints()
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin})
    s.fragmentShader='uniform samplerCube reflectedStreet;\n'+lampExposure+glint+
      s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(transpose(mat3(viewMatrix))*vViewPosition);
        vec3 paneNormal=normalize(transpose(mat3(viewMatrix))*normal);
        float facing=clamp(abs(dot(paneNormal,eye)),0.,1.);
        vec3 env=min(vec3(2.5),paneReflection(reflect(-eye,paneNormal),.008,vViewPosition));
        float rim=pow(1.-facing,4.);
        float backlight=step(${(1-lightRows/printRows).toFixed(7)},vMapUv.y);
        float h=mod(localHours+20.,24.)+4.;
        float trade=smoothstep(5.,7.17,h)*(1.-smoothstep(21.46,23.77,h));
        float light=.096+.904*trade;
        vec3 paper=diffuseColor.rgb*vec3(.943,.973,1.);
        outgoingLight=outgoingLight*.771+paper*(.018+.083*backlight);
        outgoingLight+=luminous(paper*(.047+backlight*.268)*light);
        outgoingLight+=env*(.059+rim*.212);
        #include <opaque_fragment>
      `)
  }
  return face
}
