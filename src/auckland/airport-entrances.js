import {apronHalf,apronHeight} from './airport-access.js'
import {trim} from './airport-trim.js'
import {white,silver,steel,zinc,ink} from './airport-frame.js'

const night=0x171b22,carbon=0x3e4548,sill=0x6d777a,yellow=0xffcb28
const ivory=0xd5d2c8,aluminium=0xb8bbba
const arrival=b=>b.name==='International'&&b.door>=8

function approach(f,b){
  const {w,y,pt}=b,c=w*.5
  const strip=(l,r,a,z,shade,dy,material)=>{
    const q=(x,d)=>pt(c+x*apronHalf(d),apronHeight(b,d)+dy,d)
    const points=[q(-l,z),q(r,z),q(r,a),q(-l,a)]
    const tex=points.map(p=>f.top(...p)).flatMap(([x,,z])=>[x*.357,z*.357])
    f.b.face(material,shade,...points.map(p=>f.top(...p)),tex)
  }
  strip(1,1,-5.021,-.228,0xc5c1b4,.006,'kerb')
  strip(.766,.766,-1.872,-.211,0x363839,.013,'paint')
  // Curved arrival apron meets the slabs on both sides of a door.
  for(const s of [-1,1]){
    const a=c+s*apronHalf(-5.021),x=c+s*apronHalf(-.242)
    f.face(0xbebbb0,pt(a,apronHeight(b,-5.021),-5.021),pt(x,y,-.242),
      pt(x,y-.817,-.242),pt(a,y-.817,-5.021))
  }
  if(f.coarse)return
  const length=b.name==='Domestic'?1.26:1.47
  // Brushed stainless steel bollards with flush plinths and rolled tops.
  const depth=-2.384,h=apronHeight(b,depth)+.011
  for(const q of [-2,-1,1,2]){
    const x=c+length*q
    b.pipe(x,depth,h,h+.036,.189,sill)
    b.pipe(x,depth,h+.036,h+.728,.126,zinc)
    b.pipe(x,depth,h+.728,h+.742,.128,carbon)
    b.pipe(x,depth,h+.742,h+.794,.128,aluminium,'metal',.019)
    b.obstacle(x,depth,.248,.248)
  }
  if(!b.full)return
  for(let i=0;i<7;i++){
    const t=(i-3)*.469,d=-.212
    b.line([c+t-.223,y+.019,d],[c+t+.223,y+.019,d],.024,silver,.179)
  }
}

function planeSymbol(f,b,t,h,d,angle,scale,col){
  const point=(x,z)=>b.pt(t+scale*(x*Math.cos(angle)-z*Math.sin(angle)),
    h+scale*(x*Math.sin(angle)+z*Math.cos(angle)),d)
  const draw=(x0,y0,x1,y1,w)=>f.strip(point(x0,y0),point(x1,y1),w*scale,col,[b.dz,0,-b.dx],21)
  draw(-.463,0,.448,0,.112)
  draw(-.237,.319,.023,0,.117)
  draw(-.456,.215,-.328,.031,.101)
  f.strip(b.pt(t-scale*.47,h-scale*.366,d),b.pt(t+scale*.47,h-scale*.366,d),
    .042*scale,col,[b.dz,0,-b.dx],21)
}
function doorway(f,b){
  const {w,y,door,full}=b,c=w*.5
  const domestic=b.name==='Domestic',inbound=arrival(b)
  approach(f,b)
  // Full-width steel lintel and the two sliding leaves held open.
  b.box(c,y+2.989,-.098,6.773,.462,.527,carbon)
  b.box(c,y+2.744,-.144,6.588,.069,.487,sill)
  b.box(c,y+3.247,-.034,6.61,.174,.192,steel)
  for(const s of [-1,1]){
    const i=c+2.177*s,o=c+3.231*s
    b.post(o,.052,y,y+3.578,.159,aluminium)
    b.post(i,-.133,y+.026,y+2.743,.053,silver)
    const a=Math.min(i,o),r=Math.max(i,o)
    b.curtain(a,r,y+.044,y+2.714,-.121,0x6f8890)
    b.box((i+o)*.5,y+.059,-.131,r-a,.097,.077,aluminium)
    b.box((i+o)*.5,y+1.152,-.131,r-a,.055,.024,ivory)
    if(full){
      b.post((i+o)*.5,-.096,y+.113,y+2.736,.037,aluminium)
      b.box((i+o)*.5,y+2.687,-.148,.543,.044,.091,ink)
      b.box((i+o)*.5,y+.777,-.138,.347,.081,.017,0x214573)
    }
    b.line([o,y+2.778,-.423],[o,y+4.611,-1.663],.097,zinc)
  }
  // A small projecting hood, soffit and staggered safety edges.
  b.box(c,y+3.186,-1.115,7.073,.173,2.086,sill)
  b.box(c,y+3.196,-2.137,7.122,.21,.116,aluminium)
  b.lamp(c,y+3.049,-1.314,3.021,.139,.729)
  if(full)for(const s of [-1,1])b.lamp(c+s*2.66,y+3.04,-1.136,.279,.172,.28)
  const width=domestic?4.888:6.724
  const h=y+(domestic?3.759:4.119)
  b.box(c,h,-.46,width+.087,1.011,.184,0x141619)
  b.box(c,h,-.574,width,.932,.055,night)
  if(domestic){
    b.label(c,h,-.616,width-.21,.604,'Door '+door,white,night)
  }else{
    const fg=inbound?white:yellow
    const title=inbound?'International Arrivals':'International Departures'
    const sub=inbound?'Ngā Taunga mai i Tāwāhi   国际到达':'Ngā Wehenga ki Tāwāhi   国际出发'
    b.label(c-.316,h+.148,-.617,width-.96,.456,title,fg,night)
    b.label(c-.316,h-.184,-.616,width-.999,.233,sub,fg,night)
    planeSymbol(f,b,c+width*.5-.479,h,-.623,inbound?-.342:.369,.611,fg)
  }
  b.box(c-2.711,y+2.211,-.179,.475,.784,.041,white)
  b.label(c-2.711,y+2.338,-.209,.417,.354,String(door),ink,white,-1,'shop')
  if(full)for(let j=0;j<4;j++)b.box(c-2.711,y+2.072-j*.051,-.202,.312,.016,.013,j===0?0xba563b:steel)
  b.board(c,y+3.224,.432,3.961,.61,'Exit   '+door,white,night,1)
}

export function entrance(f,bay,international,spans,soffit,edge){
  const b=trim(f,bay)
  const {y,w,door}=b
  const upper=international?soffit:y+3.91
  const solid=international&&bay.i>=12
  for(const [l,r] of spans){
    if(solid){
      b.clad(l,r,y+.117,y+3.611,-.031,ivory)
      b.panel(l,r,y+.018,y+.882,-.045,steel,25)
    }else b.curtain(l,r,y+.177,y+3.582,.001,0x657e88)
    const count=Math.max(1,Math.round((r-l)/1.647))
    for(let n=0;n<=count;n++){
      const x=l+n*(r-l)/count
      b.post(x,-.048,y+.083,y+3.652,.077,carbon)
      if(!solid&&b.full)b.post(x,-.097,y+.083,y+3.652,.023,zinc)
    }
    b.box((l+r)*.5,y+3.562,-.061,r-l,.157,.164,carbon)
    if(!solid)b.box((l+r)*.5,y+2.738,-.044,r-l,.073,.096,carbon)
  }
  if(international){
    if(solid)b.clad(0,w,y+3.99,upper,-.031,silver)
    else b.curtain(0,w,y+3.981,upper,.041,0x6c8089,3.981)
    for(let k=0;k<11;k++){
      const x=k*w/11
      const broad=k%3===1
      const length=broad&&international?.304:.108
      b.box(x,(y+3.99+upper)*.5,-.017,broad?.142:.078,upper-y-3.99,length,broad?zinc:carbon)
      if(b.full)b.box(x,(y+3.99+upper)*.5,-length*.536,.041,upper-y-3.99,.032,silver)
    }
    for(const k of [5.847,7.593])b.box(w*.5,y+k,-.016,w,.067,.139,sill)
  }
  for(const s of [-1,1]){
    const x=w*(.5+s*.378)
    const h=soffit-.217
    b.lamp(x,h,-edge*.491,.178,1.504,.794)
    b.line([x,h-.031,-edge*.104],[x,h-.031,-edge*.796],.064,steel,.037)
    if(international)b.line([x,upper-1.031,-.152],[x,upper-.238,-1.381],.122,zinc)
  }
  if(door)doorway(f,b)
}

