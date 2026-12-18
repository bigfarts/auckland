// Chancery Chambers. Rounded return and the tall folded copper turret.
// https://www.heritage.org.nz/list-details/537/537
// https://commons.wikimedia.org/wiki/Category:Chancery_Chambers,_Auckland
import {field,sill} from './architecture-public-foyer.js'
import {wall,pavement,trim,casement,glassBay} from './architecture-public-oconnell-fronts.js'
import {lantern} from './architecture-public-oconnell-plan.js'

const stone=0xe5e2d9,grey=0x87847b,paint=0xe2dfd4,bright=0xeceae1
const frame=0x36393b,black=0x272828,zinc=0x7e8376,green=0x26413a

function chamberCol(b,x,a,h,span){
  trim(b,x-span*.5,x+span*.5,a,h,.112,stone,.361)
  if(b.level)return
  trim(b,x-span*.516,x+span*.516,a,a+.392,.154,paint,.181)
  trim(b,x-span*.622,x+span*.622,h-.342,h+.131,.201,bright,.264)
  if(!b.level){
    for(const d of [-1,1]){
      const u=x+d*span*.286
      field(b,u-.011,u+.011,a+.537,h-.321,.115,0xb8b7af)
      b.box(u,h-.635,.129,.039,.803,.056,paint,'plaster')
    }
  }
}
function chamberPorch(b,w){
  const y=pavement(b,0),h=15.536
  const d=Math.min(.747,w*.421)
  field(b,-d,d,11.917,h,-.249,black)
  glassBay(b,-d,d,y+.122,h,-.177,41)
  for(const k of [-1,1]){
    field(b,k*d*.5-d*.471,k*d*.5+d*.471,y,h-.263,-.084,green)
    for(let i=0;i<3;i++){
      const x=k*d*.5,a=y+.184+.66*i
      field(b,x-.224,x+.224,a,a+.525,-.076,0x304b41)
    }
    sill(b,k*d,.5*(y+h),.071,h-y,.113,black,-.042)
    if(!b.level)b.box(k*.062,y+.966,-.014,.026,.386,.063,grey,'metal')
  }
  b.box(0,y-.038,.015,d*2+.191,.134,.368,grey,'kerb')
  b.box(0,h-.119,-.044,w-.147,.286,.131,black)
  if(b.level<2){
    b.label('A D L S',0,h-.119,.03,1.017,.211,paint,black,'vinyl')
    b.label('Chancery',0,h+.467,.147,1.33,.211,frame,paint,'vinyl')
    b.label('Chambers',0,h+.24,.147,1.373,.206,frame,paint,'vinyl')
    for(const d of [-1,1]){
      b.at((w*.5+.189)*d,15.873,.252,0,()=>{
        b.box(0,0,-.098,.034,.04,.244,frame,'metal')
        b.box(0,0,.072,.162,.257,.168,0xffe4ac,'archLantern')
        b.pipe([0,.119,.072],[0,.227,.072],.174,frame,'metal',.026,6)
        b.pipe([0,-.238,.072],[0,-.136,.072],.042,frame,'metal',.129,6)
      })
    }
  }
}
function crest(b,x,y){
  const body=0xc7c3ba
  b.pipe([x,y,.086],[x,y,.131],.188,body,'plaster',.149,6)
  if(!b.level)for(const d of [-1,1])b.beam(x,y-.162,x+d*.166,y+.052,.154,.035,.058,paint)
}
// Every bay is centred on the surveyed facade segment. The middle
// facet has the entrance, with an ornamental lamp at each return.
export function chanceryFace(b,index,w){
  const corner=index>=1&&index<=5,door=index===2
  const count=corner?1:Math.max(1,Math.round(w/3.452))
  const half=w*.5,base=8.438,rise=3.084,line=16.319
  wall(b,w,base,32.745,stone)
  for(let j=0;j<count;j++){
    const l=-half+w*j/count,r=-half+w*(j+1)/count,x=(l+r)*.5
    const turret=corner||index===0&&j===count-1||index===6&&j===0
    const h=turret?34.649:32.648
    const rows=turret?6:5
    const n=r-l<2.768?1:2,span=(r-l-.452)/n
    const lower=pavement(b,x)
    if(door)chamberPorch(b,w)
    else{
      for(let i=0;i<n;i++){
        const u=l+.226+span*(i+.5),a=u-span*.5,c=a+span
        const w=corner?.391:span*.629
        const y=corner?lower+.915:Math.max(12.759,lower+.311)
        const t=corner?14.729:15.418
        field(b,a,c,base,y,0,stone)
        field(b,a,u-w*.5,y,t,0,stone)
        field(b,u+w*.5,c,y,t,0,stone)
        casement(b,u,w,y,t,stone,156+18*index+j*2+i,frame,0,w>1.03?2:1)
        if(!corner&&lower<11.384){
          // Small basement lights climb with the gradient.
          const y0=lower+.297
          field(b,u-.427,u+.427,y0,y0+.491,.009,frame)
          if(!b.level)for(let k=-3;k<=3;k++){
            field(b,u+.104*k-.016,u+.104*k+.016,y0,y0+.499,.024,black)
          }
        }
        field(b,a,c,t,line,.002,stone)
      }
      if(!b.level){
        crest(b,x,15.965)
        if(corner)field(b,x-.229,x+.229,13.416,14.08,.038,frame)
      }
    }
    trim(b,l,r,15.591,16.321,door?.134:.065,stone,.219)
    trim(b,l,r,16.278,16.371,.171,bright,.218)
    for(let i=0;i<n;i++){
      const u=l+.226+span*(i+.5),a=u-span*.5,c=a+span
      const width=span*.924
      for(let k=0;k<rows;k++){
        const y=line+k*rise,top=y+rise
        const low=y+(k===5?.583:.464),upper=top-(k===4?.348:.446)
        field(b,a,c,y,low,0,stone)
        field(b,a,u-width*.5,low,upper,0,stone)
        field(b,u+width*.5,c,low,upper,0,stone)
        casement(b,u,width,low,upper,stone,119+index*23+j*11+k,frame,k===4?.319:0,2)
        field(b,a,c,upper,top,0,stone)
      }
      if(turret&&!b.level)for(const z of [28.163,31.339]){
        for(let k=0;k<4;k++){
          const dx=u+width*((k+.5)/4-.5)
          field(b,dx-.037,dx+.037,z,z+.481,.057,0xc8c4b9)
        }
      }
    }
    const y=line+rows*rise
    field(b,l,r,y-.316,h,.001,stone)
    trim(b,l,r,h-.114,h+.127,.162,bright,.371)
    if(!b.level&&!turret){
      for(let i=0;i<6;i++){
        const d=(r-l)/6
        const u=l+(i+.5)*d
        b.box(u,h-.407,.023,.069,.615,.088,0xbebbb5,'plaster')
      }
    }
    chamberCol(b,l+.056,base,h+.053,.359)
    chamberCol(b,r-.056,base,h+.053,.359)
  }
}

export function chamberRoof(b){
  const {x,z,r,peak}=lantern,n=b.level>1?15:28
  b.pipe([x,31.402,z],[x,34.687,z],r-.218,paint,'plaster',r-.218,n)
  b.pipe([x,34.626,z],[x,peak,z],r,zinc,'roof',.087,n,false)
  if(b.level)return
  for(let i=0;i<n;i++){
    const t=i*Math.PI*2/n
    b.line(x+r*Math.cos(t),34.691,z+r*Math.sin(t),
      x+.083*Math.cos(t),peak,z+.083*Math.sin(t),.048,.045,0xa5a38d,'metal')
  }
  b.pipe([x,peak-.127,z],[x,peak+.423,z],.084,grey,'metal',.022,7)
  b.pipe([x,peak-.033,z],[x,peak+.129,z],.176,frame,'metal',.154,7)
}
