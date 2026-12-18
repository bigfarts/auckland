import {white,zinc,ink,gold} from './airport-frame.js'
import {stationStrip} from './night-lamps-strips.js'

const backing=0x191c22,ivory=0xf9f6ed,green=0x37a671
const warm=0xffebc4
export function coveredLight(f,u,v,h,width,depth,angle=0,lit=true,tint=warm){
  const y=f.floor(u,v)
  f.place(u,h,v,angle,()=>{
    f.b.box(0,.046,0,width+.087,.137,depth+.083,0x57564f)
    if(lit)stationStrip(f.b,0,-.036,0,width,.048,depth,tint,y,true)
    else f.b.box(0,-.036,0,width,.048,depth,tint,'archLantern')
  })
}

function arrow(b,x,z,size,orientation,colour){
  b.at(x,0,z,0,()=>{
    b.box(0,0,0,size*.934,size*.084,.024,colour,'archLantern')
    for(const s of [-1,1])b.beam(size*.077,size*.414*s,size*.459,0,0,
      size*.082,.024,colour,'archLantern')
  },0,orientation)
}

// The observer approaches on the face normal (+z in the sign frame).
// Reverse lettering and arrows independently for the two approaches.
export function guide(f,u,v,angle,top,height,width,face,reverse,scale=1){
  const b=f.b
  const h=.773*scale
  for(const [i,legend]of [face,reverse].entries()){
    if(!legend)continue
    const [title,sub,direction,tone=white]=legend
    f.place(u,height,v,angle+Math.PI*i,()=>{
      const side=direction===-1?-1:1
      const span=direction==null?width-.21:width-.947*scale
      const t=direction==null?0:-side*.339*scale
      if(!i){
        b.box(0,0,0,width+.074,h+.058,.151,ink)
        for(const sign of [-1,1]){
          const low=h*.49
          b.box(sign*width*.367,(low+top-height)*.5,0,.047,top-height-low,.047,ink)
        }
      }
      b.box(0,0,.089,width,h,.04,backing,'archLantern')
      if(direction!=null)arrow(b,side*(width*.5-.387*scale),.128,.441*scale,
        direction===-1?Math.PI:direction===1?0:Math.PI*.5,ivory)
      b.label(title,t,sub?.119*scale:0,.127,span,(sub?.354:.503)*scale,tone,backing,'backlit')
      if(sub)b.label(sub,t,-.163*scale,.127,span,.202*scale,
        sub.includes('green line')?green:gold,backing,'backlit')
      b.box(0,h*.471,.111,width-.124,.012,.009,zinc,'archSign')
    })
  }
}

export function hubDirections(f,k,x){
  const west=Math.PI*.5
  const info=[
    ['International terminal','Follow the covered path',0],
    ['Pick-up Area','Te Wāhi Hiki Atu',-1],
    ['P60 Car Park','Ngā Tūnga Waka 60miniti',-1],
    ['Domestic terminal','Follow the green line',0],
    ['Public Transport','AirportLink   •   Terminal transfer',0]
  ]
  const top=10.677,y=9.532,z=64.643
  if(k===0||k===6||k===10){
    guide(f,x,z,west,top,y,4.621,info[3],info[0])
  }else if(k===2||k===4||k===8){
    const target=k===4?info[2]:info[1]
    guide(f,x,z,west,top,y,4.72,target,[target[0],target[1],1])
  }else if(k===1||k===3||k===7){
    guide(f,x,z,west,top,y,4.42,info[4],['International terminal','Arrivals   •   Departures',0])
  }
  if(k===0||k===9||k===4){
    guide(f,x,35.014,west,10.561,9.854,4.139,
      ['Pick-up','Drop-off',0],['Exit','P60 Car Park',0],.853)
  }
}
