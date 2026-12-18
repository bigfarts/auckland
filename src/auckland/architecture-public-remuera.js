// Remuera Library. Entrance width from the public building outline.
// The five-bay brick wings, tall Georgian round-headed windows, columns,
// parapet and terrace follow these exterior records.
// https://www.heritage.org.nz/list-details/0115/Remuera_Public_Library
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {field,sill} from './architecture-public-foyer.js'
import {recess} from './architecture-recess.js'
import {remuera,stepLevel,stepEdge,forecourt} from './architecture-public-walk.js'

const cream=0xe1ded4,white=0xf0ede4,stone=0xb9b6ad,joint=0x777670
const rock=0x716d64,black=0x333738,door=0x553724,ink=0x534a3e
const glass=0x42545e
const a=remuera

function roundHead(b,x,y,width,n){
  const radius=width*.5,band=.107
  const point=(theta,r,d)=>[x+r*Math.cos(theta),y+r*Math.sin(theta),d]
  const eave=[x,y,.061]
  for(let i=0;i<n;i++){
    const t=Math.PI*i/n,u=Math.PI*(i+1)/n
    b.face('paint',glass,eave,point(t,radius,.061),point(u,radius,.061))
    b.face('paint',cream,point(t,radius,.092),point(t,radius+band,.122),
      point(u,radius+band,.122),point(u,radius,.092))
    if(b.level)continue
    b.face('paint',shade(cream,.718),point(u,radius+band,.122),point(t,radius+band,.122),
      point(t,radius+band,.013),point(u,radius+band,.013))
    b.face('paint',white,point(t,radius*.56,.063),point(t,radius*.56+.024,.064),
      point(u,radius*.56+.024,.064),point(u,radius*.56,.063))
    if(i%3===0){
      const [u1,v]=point(t,radius,.062)
      b.line(x,y,.076,u1,v,.076,.022,.026,cream)
    }
  }
  b.box(x,y+radius+.092,.092,.202,.227,.172,white,'paint',.61)
}

function colonialWindow(b,x,bounds,p,grade,index){
  const width=1.526,left=x-width*.5,right=x+width*.5
  const base=Math.max(1.326,grade(x)+1.149),spring=4.016
  if(spring-base<.837)return
  field(b,left-.051,right+.051,base-.046,spring,.012,black)
  elevation(b,left,base,right,spring,.041,31,index*83&1023,glass,1,2,.731)
  if(b.level>1)return
  roundHead(b,x,spring,width,!b.level?18:9)
  for(const u of [left,right])sill(b,u,(base+spring)*.5,.094,spring-base,.132,cream,.063)
  for(let i=1;i<4;i++){
    const u=left+i*width/4
    sill(b,u,(base+spring)*.5,i===2?.052:.024,spring-base,.051,cream,.061)
  }
  for(let j=1;j<5;j++)sill(b,x,base+j*(spring-base)/5,width,.032,.04,cream,.059)
  sill(b,x,spring,width+.199,.087,.168,cream,.081)
  sill(b,x,base,width+.327,.137,.264,cream,.118)
  recess(b,bounds,x,base-.048,width+.298,.159,.297,.673)
}

function cornice(b,p,w,front=false){
  const h=p.height-.042
  const offset=front?.465:0
  for(const [drop,y,d,c] of [[.087,.227,.438,cream],[.224,.081,.355,joint],
    [.316,.153,.316,white],[.581,.408,.167,cream],[.827,.111,.257,stone],[.938,.082,.192,cream]]){
    sill(b,0,h-drop+offset,w+(front?.189:.089),y,d,c,.038+d*.25)
  }
  if(b.level||w<1.15)return
  const n=Math.round(w/.261)
  for(let i=0;i<n;i++){
    const x=w*((i+.5)/n-.5)
    b.box(x,h+offset-.424,.154,.104,.117,.111,cream,'paint',.65)
  }
}

function brickBed(b,l,r,top){
  const w=r-l,mid=(r+l)*.5
  const v=2.427,front=v+.862,back=v-.862
  const edge=0x9c5640
  b.box(mid,top-.408,v,w,.751,1.724,0x503e2c,'rock',.355)
  b.face('rock',0x68492f,[l,top,front],[r,top,front],[r,top,back],[l,top,back])
  for(const z of [front,back]){
    b.box(mid,top-.362,z,w,.832,.166,edge,'archBrick')
    b.box(mid,top+.049,z,w+.013,.069,.183,0xb4684f,'archBrick')
  }
  for(const x of [l+.078,r-.078]){
    b.box(x,top-.362,v,.151,.832,1.676,edge,'archBrick')
    b.box(x,top+.056,v,.179,.069,1.68,0xae6348,'archBrick')
  }
}
function bench(b,x){
  const z=3.763,timber=0xd2c5ac,frame=0x3a3b36
  const p=b.worldPoint(x,0,z)
  const y=b.ground(p.x,p.z)-p.y+.143
  if(b.level){
    b.box(x,y+.417,z,1.873,.142,.471,frame)
    b.box(x,y+.593,z-.218,1.856,.482,.071,timber)
    return
  }
  for(let k=0;k<5;k++)b.box(x,y+.427,z+.092*(k-2),1.852,.044,.081,timber)
  for(let k=0;k<4;k++)b.box(x,y+.528+k*.079,z-.201-.013*k,1.852,.069,.041,timber)
  for(const side of [-1,1]){
    const u=x+side*.758
    for(const sign of [-1,1]){
      b.line(u,y-.121,z+sign*.239,u,y+.386,z+sign*.129,.052,.041,frame,'metal')
      b.box(u,y+.006,z+sign*.209,.079,.029,.131,frame)
    }
    b.line(u,y+.379,z-.159,u,y+.844,z-.293,.039,.052,frame,'metal')
    b.box(u,y+.365,z,.061,.093,.51,frame)
    b.box(u,y+.633,z-.032,.047,.027,.374,frame)
    b.line(u,y+.411,z+.103,u,y+.631,z+.174,.027,.035,frame,'metal')
  }
}

function terrace(b,low){
  const w=forecourt.side*2
  let start=stepEdge(a.stairs)
  for(const [end,absolute] of forecourt.lower){
    const y=absolute-low
    b.box(0,y-.38,(start+end)*.5,w,.76,end-start,0xa29f95,'plaster',.707)
    b.box(0,y-.017,end-.024,w+.022,.027,.046,0x747570)
    start=end
  }
  for(const side of [-1,1]){
    const x=side*1.717
    b.pipe([x,.321,3.327],[x,.114,4.537],.022,black,'metal',.022,7,true)
    for(const [y,z] of [[.321,3.327],[.114,4.537]]){
      b.pipe([x,y-.936,z],[x,y,z],.021,black,'metal',.021,7,false)
    }
  }
  if(b.level>1)return
  for(const [l,r,height] of forecourt.beds)brickBed(b,l,r,height-low)
  for(const x of forecourt.seats)bench(b,x)
}
function steps(b,low){
  const y=a.deck-low
  const base=y-.936
  b.box(0,(y+base)*.5,(a.front+a.back)*.5,a.width*2,y-base,a.front-a.back,stone,'plaster',.665)
  for(let i=1;i<=a.stairs;i++){
    const w=2*(a.width+i*.074),v=stepEdge(i)
    const top=stepLevel(i)-low
    b.box(0,top-.146,v-a.going*.5,w,.292,a.going,stone,'plaster',.553)
    b.box(0,top-.021,v-.033,w+.006,.039,.064,0x999890,'paint',.684)
    if(!b.level){
      for(let j=-2;j<=2;j++){
        const x=j*.913+(i%2?-.207:.207)
        b.box(x,top+.001,v-a.going*.5-.016,.008,.003,a.going-.038,rock)
      }
    }
  }
  if(b.level>1)return
  for(const side of [-1,1]){
    const x=side*a.rail
    const rail=(v,h)=>[x,h+.894,v]
    b.pipe(rail(.016,y),rail(a.front,y),.023,black,'paint',.023,8,true)
    b.pipe(rail(a.front,y),rail(stepEdge(a.stairs),base+.031),.023,black,'paint',.023,8,true)
    for(let k=0;k<=a.stairs;k++){
      const z=stepEdge(k)-.066,height=stepLevel(k)-low
      b.pipe([x,height,z],rail(z,height+.024),.015,black,'paint',.015,6,false)
    }
  }
}

function portal(b,e,p,foot,h,low){
  const l=-e.w*.5,r=-l,top=a.deck-low
  const head=3.682,w=1.672
  field(b,l,r,foot,h,a.back-.197,0xa6a59f,'archBlock')
  const x0=a.width+.056
  for(const sign of [-1,1]){
    const u=x0*sign
    b.box(sign*(x0+r)*.5,(foot+h)*.5,a.back*.5,r-x0,h-foot,-a.back,cream,'plaster',.643)
    b.box(sign*(x0+r)*.5,top+.194,a.back*.5,r-x0+.156,.442,-a.back+.183,stone)
    b.box(sign*1.716,2.819,a.back,.417,4.727,.411,stone,'plaster',.663)
    b.box(u,top+2.33,-.846,.031,4.44,1.287,stone)
  }
  field(b,-w*.5-.124,w*.5+.124,top,head+.168,a.back-.057,black)
  for(const sign of [-1,1]){
    const u=sign*w*.25
    field(b,u-w*.25+.019,u+w*.25-.019,top,head,a.back,door)
    elevation(b,u-.294,top+.412,u+.294,head-.652,a.back+.039,31,53,glass,1,1,.455)
    b.box(sign*.078,top+1.096,a.back+.089,.043,.421,.043,0xb69a68)
    b.box(sign*.983,top+(head-top)*.5,a.back+.063,.168,head-top+.268,.162,cream)
  }
  elevation(b,-w*.5,head-.526,w*.5,head-.124,a.back+.037,31,31,glass,1,2,.485)
  b.box(0,head+.131,a.back+.139,2.491,.16,.382,cream)
  b.box(0,head+.237,a.back+.139,2.671,.068,.467,white)
  b.box(0,h-.081,-.668,e.w+.057,1.237,1.917,cream,'plaster',.675)
  cornice(b,p,e.w,true)
  if(!b.level){
    b.label('REMUERA LIBRARY',0,h-.202,.308,3.642,.308,ink,cream,'vinyl')
    b.box(0,5.16,-.762,.387,.143,.41,cream)
    b.box(0,5.079,-.762,.298,.061,.311,0xfff1ce,'archLantern')
  }
  for(const sign of [-1,1]){
    const x=sign*a.columns
    const parts=[[top,.352],[top+.134,.352],[top+.167,.307],[top+.218,.267],
      [4.981,.231],[5.03,.261],[5.153,.304],[5.267,.328],[5.317,.381]]
    for(let i=1;i<parts.length;i++){
      const [a1,r1]=parts[i-1],[a2,r2]=parts[i]
      b.pipe([x,a1,-.152],[x,a2,-.152],r1,i%2?cream:white,'paint',r2,b.level?12:22,false)
    }
    b.box(x,5.341,-.152,.744,.172,.744,cream)
  }
  const crest=h+.561
  for(const side of [-1,1])b.box(side*2.273,crest+.287,.051,1.269,.765,.437,cream)
  b.box(0,crest+.641,.072,5.813,.147,.449,cream)
  b.box(0,crest+.716,.072,5.902,.061,.541,white)
  for(let i=-8;i<=8;i++){
    const x=i*.18
    b.pipe([x,crest-.057,.054],[x,crest+.588,.054],.064,cream,'paint',.048,8,true)
  }
  steps(b,low)
  terrace(b,low)
}

export function remueraSide(b,e,p,i,foot,h,low,bounds,grade){
  if(i===11){
    portal(b,e,p,foot,h,low)
    return
  }
  const w=e.w,l=-w*.5,r=-l
  field(b,l,r,foot,h,0,p.body,'archBrick',[.533,.533,.952,.952])
  field(b,l,r,foot,.434,.016,rock,'plaster')
  sill(b,0,.418,w+.037,.159,.265,stone,.059)
  cornice(b,p,w)
  if(w>4.93){
    const n=Math.max(1,Math.floor(w/3.628))
    for(let j=0;j<n;j++)colonialWindow(b,w*((j+.5)/n-.5),bounds,p,grade,i*17+j)
  }else if((i===9||i===13)&&w>1.5){
    field(b,-.292,.292,1.298,4.185,.042,cream)
    elevation(b,-.187,1.412,.187,4.091,.073,31,53,glass,1,1,.421)
    sill(b,0,1.278,.711,.112,.178,cream)
  }
}
