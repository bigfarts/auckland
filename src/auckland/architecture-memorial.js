// Grierson, Aimer and Draffin's Auckland Cenotaph, 1929. The upper
// profile is a shallow sarcophagus, not the pointed summit monument.
// https://www.heritage.org.nz/list-details/122/Listing
// https://nzhistory.govt.nz/memorial/auckland-cenotaph
// https://www.aucklandmuseum.com/war-memorial/galleries/auckland-cenotaph
import {monumentV,footLevel,plinths} from './architecture-memorial-plan.js'

const cream=0xdad4c6,stone=0xe1dccf,base=0xaaa99f,dark=0x45443e,bronze=0x605346
const tau=Math.PI*2

// Absolute elevations and half dimensions in metres. The lower steps
// of Coromandel granite level out the crossfall of the paved court.
// The two inclined planes of the long shaft are continuous through
// the Portland stone courses.
export const cenotaphProfile=[
  [74.14,3.218,4.134],[74.461,3.218,4.134,base],[74.461,2.813,3.662,base],
  [74.617,2.813,3.662,base],[74.617,2.212,3.116,base],[74.771,2.212,3.116,base],
  [74.771,1.314,2.219,base],[75.447,1.314,2.219,stone],[75.482,1.265,2.171,stone],
  [76.41,1.265,2.171,cream],[76.46,1.286,2.19,cream],[76.51,1.286,2.19,stone],
  [76.623,1.153,2.073,stone],[76.684,1.153,2.073,cream],[76.684,1.067,1.94,stone],
  [82.441,.898,1.735,cream],[82.477,.943,1.778,stone],[82.53,.943,1.778,stone],
  [82.592,.825,1.638,stone],[83.202,.825,1.638,cream],[83.255,.856,1.68,stone],
  [83.328,.856,1.68,stone],[83.368,.681,1.458,stone],[84.307,.716,1.527,cream],
  [84.339,.801,1.598,stone],[84.446,.801,1.598,stone],[84.576,.631,1.461,cream]
]
function block(b){
  let last
  for(const [y,w,d,tint] of cenotaphProfile){
    const ring=[[-w,y,d],[w,y,d],[w,y,-d],[-w,y,-d]]
    if(last)for(let i=0;i<4;i++){
      const j=(i+1)%4
      const material='ashlar'
      const value=y-last[i][1]>.3?.906:.787
      b.face(material,tint,last[i],last[j],ring[j],ring[i],null,[value,value,1,1])
    }
    last=ring
  }
  b.face('ashlar',cream,...last)
  if(b.level)return
  // Shallow bedding joints follow the changing section.
  for(let j=1;j<cenotaphProfile.length;j++){
    const [a,w,d]=cenotaphProfile[j-1],[c,u,v]=cenotaphProfile[j]
    const n=Math.round((c-a)/.536)
    for(let i=1;i<n;i++){
      const h=a+(c-a)*i/n,x=w+(u-w)*i/n,z=d+(v-d)*i/n
      for(const sign of [-1,1]){
        b.box(0,h,z*sign,x*2,.009,.013,0xb9b2a5)
        b.box(x*sign,h,0,.013,.009,z*2,0xb9b2a5)
      }
    }
  }
}

function wreath(b){
  const n=b.level===2?16:36
  for(let i=0;i<n;i++){
    const a=i*tau/n,c=(i+1)*tau/n
    const point=(u,r,d)=>[r*Math.cos(u),81.158+r*Math.sin(u),1.782+d-.0356*r*Math.sin(u)]
    const arc=(r,d,s,h,col)=>b.face('plaster',col,point(a,r,d),point(a,s,h),point(c,s,h),point(c,r,d))
    arc(.514,.004,.555,.131,0xbdb6a8)
    arc(.555,.131,.667,.162,stone)
    arc(.667,.162,.773,.018,cream)
    if(!b.level){
      const mid=point((a+c)*.5,.639,.214)
      const v=point(a-.045,.549,.126),w=point(c+.014,.727,.098)
      b.face('plaster',stone,v,point(a,.695,.135),mid)
      b.face('plaster',cream,mid,w,point(c,.566,.143))
    }
  }
  for(const sign of [-1,1])b.line(.054*sign,80.58,1.859,.073*sign,79.21,1.894,.049,.067,cream)
}

function cenotaph(b){
  b.at(0,0,monumentV,0,()=>{
    block(b)
    b.hit(0,0,6.436,8.268)
    for(const sign of [-1,1]){
      b.at(0,0,0,sign<0?Math.PI:0,()=>{
        wreath(b)
        // Retain the existing dedication on the two short faces.
        if(!b.level)for(const [i,label] of ['THE','GLORIOUS','DEAD'].entries()){
          const h=78.24-i*.273
          b.label(label,0,h,1.963-.0356*(h-76.684),[.383,.947,.526][i],.177,0x9e9483,0xd5cfc0,'vinyl')
        }
      })
      for(const v of [-1.36,0,1.36]){
        const x=sign*1.104
        b.pipe([x,76.628,v],[x+sign*.044,82.68,v],.041,dark,'metal',.024,6,false)
        if(!b.level){
          b.pipe([x+sign*.044,82.68,v],[x+sign*.044,82.79,v],.054,bronze,'metal',.024,7)
          for(const h of [77.94,78.07,80.541,80.671])
            b.box(x-sign*.037,h,v,.257,.046,.074,dark,'metal')
        }
      }
    }
    const n=b.level?12:32
    for(let i=0;i<n;i++){
      const point=j=>[Math.cos(j*tau/n)*.448,84.644,Math.sin(j*tau/n)*.471]
      b.pipe(point(i),point(i+1),.099,0x657565,'metal',.091,6,false)
    }
  })
}

// The water falls north over the dark stone. Keep the reflective face
// continuous and the simple brass inlay on its plane. No photographed
// artwork, commemorative texts or projected image are used here.
// https://nzhistory.govt.nz/memorial/auckland-war-memorial-museum
function water(b){
  const width=5.066,a=55.913,c=61.314
  const h=v=>74.37-.241*(v-a)
  const stone=0x303331
  b.box(0,72.992,58.626,10.543,.232,5.816,0x918d83,'kerb')
  b.face('cityRill',0x262b2c,[-width,h(c),c],[width,h(c),c],[width,h(a),a],[-width,h(a),a],
    [0,0,width*2,0,width*2,a-c,0,a-c])
  for(const v of [a,c]){
    const x=v===c?width:-width
    b.face('metal',stone,[-x,72.884,v],[x,72.884,v],[x,h(v),v],[-x,h(v),v])
  }
  for(const sign of [-1,1]){
    const x=sign*width,l=x>0?c:a,r=x>0?a:c
    b.face('metal',stone,[x,72.911,l],[x,72.911,r],[x,h(r),r],[x,h(l),l])
    b.line(x,h(a),a,x,h(c),c,.048,.112,stone,'metal')
  }
  b.hit(0,58.626,10.543,5.816)
  if(b.level===2)return
  const point=(angle,r)=>[Math.cos(angle)*r,58.626+Math.sin(angle)*r]
  const inlay=(p,q,w)=>b.line(p[0],h(p[1])+.007,p[1],q[0],h(q[1])+.007,q[1],.006,w,0xa88b51,'metal')
  for(const sign of [-1,1])for(let i=0;i<20;i++){
    const angle=Math.PI*.5+sign*(.111+i*.119)
    inlay(point(angle,1.407),point(angle+sign*.119,1.407),.017)
    for(const side of [-1,1])inlay(point(angle,1.407),point(angle+sign*.127,1.407+.352*side),.049)
  }
}

// Two decommissioned naval displays flanking the forecourt, modelled
// only as static silhouettes. Stations follow the 2024 aerial survey.
function display(b,x){
  const y=footLevel(54.57)
  const pale=0xd8d7ca,shade=0x929590
  b.hit(x,54.92,1.366,5.18)
  b.box(x,y+.053,54.92,1.366,.145,5.18,0xb5b2a6,'kerb')
  b.pipe([x,y+.086,53.79],[x,y+.821,53.79],.537,pale,'paint',.332,12)
  b.box(x,y+1.059,53.82,.796,.558,1.42,pale)
  b.box(x,y+1.342,53.262,.432,.368,.742,shade)
  b.pipe([x,y+1.304,53.584],[x,y+1.578,57.49],.201,pale,'paint',.091,9)
  b.pipe([x,y+1.578,57.49],[x,y+1.579,57.511],.064,0x363733,'paint',.061,8)
}
function pool(b){
  water(b)
  for(const [x,v] of plinths){
    const y=footLevel(v)
    b.box(x,y+.184,v,2.512,.429,1.248,0xb5b1a6,'kerb',.713)
    b.box(x,y+.397,v,2.46,.074,1.197,0x6d6c66,'kerb')
    b.box(x,y+.441,v,1.493,.033,.624,0x3d3f3e,'metal')
    b.hit(x,v,2.52,1.25)
  }
  for(const sign of [-1,1]){
    display(b,16.57*sign)
    for(const [u,v] of [[15.32,64.88],[8.16,67.28]]){
      b.box(sign*u,footLevel(v)+.176,v,.935,.418,1.356,0xb3b2a5,'kerb')
      b.box(sign*u,footLevel(v)+.395,v,.661,.031,1.023,0x393a37,'metal')
      b.hit(sign*u,v,.94,1.36)
    }
  }
}
export {cenotaph,pool}
