import {sides,number} from './station-index.js'
import {layout,mastHeight,canopyHeight} from './station-layout.js'
import {platformBatten,platformPost} from './night-lamps-platform.js'

const charcoal=0x263136,frame=0x323c44,navy=0x152239,rail=0xa4a6a5
const yellow=0xf6c615,marker=0xeac234,warm=0xf7f7ef

export function sign(b,kind,text,no,x,y,z,w,h){
  b.label([kind,text,no,!!b.inStation],x,y,z,w,h,0xffffff,navy,'station')
}
function mast(b,s){
  const top=s.enclosed?2.948:mastHeight+.142
  const r=b.level?.092:.079
  b.pipe([0,.026,0],[0,top,0],.1,charcoal,'metal',r,b.level?5:10)
  if(!b.level){
    b.box(0,.033,0,.278,.063,.278,frame,'metal',.41)
    b.pipe([0,.072,0],[0,.53,0],.11,frame,'metal',.103,9)
    for(const x of [-.104,.104])for(const z of [-.104,.104]){
      b.box(x,.076,z,.029,.031,.029,0xb7afa1,'metal')
    }
  }
  for(const side of sides(s)){
    b.at(0,0,0,side<0?Math.PI:0,()=>{
      if(!s.enclosed){
        b.box(0,top-.086,.369,.069,.084,.684,frame,'metal')
        b.box(0,top-.088,.721,.27,.111,.391,charcoal,'metal')
        b.box(0,mastHeight,.726,.21,.016,.32,0xe8e5db,'stationLight')
      }
      const w=Math.max(2.106,Math.min(3.096,s.title.length*.165+.622))
      b.box(0,1.887,.128,w,.43,.066,navy)
      if(b.level<2)sign(b,'name',s.title,number(s,side),0,1.891,.164,w-.034,.397)
      if(s.name==='The Strand'&&b.level<2){
        b.at(0,1.888,-.129,Math.PI,()=>{
          b.box(0,0,0,w,.423,.057,navy)
          sign(b,'name','Platform '+number(s,side),0,0,0,.033,w-.051,.397)
        })
      }
      if(!b.level){
        for(const z of [-.406,.408]){
          b.box(z,1.88,.079,.051,.268,.052,rail,'metal')
        }
        b.box(0,2.103,.13,w+.038,.029,.091,0x374453,'metal')
      }
    })
  }
}

function glass(b,x,y,z,w,h){
  const l=x-w*.5,r=l+w,t=y+h
  b.face('stationGlass',0x8fb7bd,[l,y,z],[r,y,z],[r,t,z],[l,t,z],[0,0,w,0,w,h,0,h])
}
const remoteRoof=style=>style==='tree'||style==='wing'||style==='span'||style==='link'

function post(b,s,p){
  const h=remoteRoof(p.style)?2.605:canopyHeight+.06
  const r=p.style==='fabric'?.082:.104
  b.pipe([0,.02,0],[0,h,0],r,frame,'metal',r,b.level?6:11)
  if(!b.level){
    b.pipe([0,.004,0],[0,.06,0],r*1.49,0x747875,'metal',r*1.49,11)
    b.pipe([0,h-.114,0],[0,h-.066,0],r*1.33,0x464e50,'metal',r*1.33,10)
  }
  for(const [side,w] of p.widths){
    b.at(0,0,side*(w*.5+.072),side<0?Math.PI/2:-Math.PI/2,()=>{
      glass(b,0,.253,0,w,2.197)
      b.box(0,.189,0,w,.197,.115,charcoal,'metal',.412)
      b.box(0,2.491,0,w+.087,.115,.093,frame,'metal')
      b.box(w*.5,1.348,0,.067,2.367,.101,frame,'metal')
      b.box(0,1.166,0,w,.061,.015,yellow)
      if(b.level)return
      b.box(w*.5,1.273,0,.072,2.206,.112,marker)
      b.box(0,.436,0,w,.123,.022,navy)
      const route=w>1.074
      if(route)b.box(w*.061,1.771,0,.436,1.197,.046,warm,'paint')
      for(const k of [-1,1]){
        b.at(0,0,0,k>0?0:Math.PI,()=>{
          sign(b,'trim','',0,0,.436,.014,w-.039,.115)
          if(route)sign(b,'route',s.title,number(s,side),k*w*.061,1.771,.025,.416,1.17)
        })
      }
    })
  }
}

function windscreen(b,s,p){
  const w=p.span-.098
  if(w<.25)return
  const y=remoteRoof(p.style)?2.552:2.615
  b.box(0,.171,0,w,.174,.115,charcoal,'metal',.325)
  b.box(0,y,0,w,.166,.092,navy,'metal')
  const n=Math.max(1,Math.ceil(w/1.531))
  const pane=w/n
  if(b.level)glass(b,0,.254,0,w,y-.275)
  else{
    for(let j=0;j<n;j++){
      const x=(j+.5)*pane-w*.5
      glass(b,x,.254,0,pane-.015,y-.276)
      if(j)b.box(x-pane*.5,y*.535,0,.038,y-.25,.053,0x596061,'metal')
    }
  }
  b.box(0,1.11,0,w,.051,.022,marker)
  for(const side of sides(s)){
    b.at(0,0,0,side<0?Math.PI:0,()=>{
      if(w>2.24){
        b.box(0,2.156,.046,w-.018,.421,.059,navy)
        sign(b,'name',s.title,number(s,side),0,2.156,.079,Math.min(2.65,w-.14),.402)
      }
      if(w>4.7&&!b.level){
        const x=w*.5-.443
        b.box(x,1.431,.052,.496,.772,.067,warm)
        sign(b,'route',s.title,number(s,side),x,1.43,.088,.416,.745)
        b.box(-x,1.431,.05,.509,.747,.07,navy)
        sign(b,'number','',number(s,side),-x,1.433,.088,.441,.669)
      }
    })
  }
}

export function platformSeat(b,w){
  if(b.level){
    b.box(0,.452,0,w,.096,.448,0x94745b,'paint',.611)
    b.box(0,.71,-.218,w,.41,.062,0x8f6e55,'paint',.778)
  }else{
    const tones=[0xb58559,0xbc8c5f,0xa6774e,0xc39162,0xbb8358,0xa77c57]
    for(let j=0;j<6;j++)b.box(0,.469,-.172+j*.071,w,.034,.061,tones[j],'paint',.689)
    b.at(0,.71,-.226,0,()=>{
      for(let j=0;j<5;j++)b.box(0,(j-2)*.073,0,w,.062,.033,tones[5-j],'paint',.799)
    },-.147)
  }
  for(const x of [-.389*w,.389*w]){
    b.box(x,.216,0,.075,.421,.122,0x676d72,'metal',.511)
    b.box(x,.409,0,.069,.065,.449,rail,'metal')
    if(!b.level){
      b.box(x,.046,0,.178,.092,.253,0x737573,'metal',.473)
      b.line(x,.389,-.244,x,.883,-.307,.046,.04,rail,'metal')
    }
  }
  if(!b.level)for(let j=0,n=Math.max(1,Math.round(w/.722));j<=n;j++){
    const x=(w-.043)*(j/n-.5)
    b.pipe([x,.439,.161],[x,.649,.126],.019,rail,'metal',.019,7)
    b.pipe([x,.65,.126],[x,.684,-.248],.02,rail,'metal',.02,7)
  }
}

export function assistance(b){
  b.box(0,.955,0,.857,1.87,.646,0x155b96,'metal',.551)
  b.box(0,.084,0,.901,.166,.675,0x0d385a,'metal')
  b.box(0,1.815,0,.881,.124,.669,0xf3c415)
  b.box(0,1.908,.01,.891,.065,.689,0x135584,'metal')
  if(!b.level){
    b.box(0,1.073,.349,.774,1.419,.064,0xb7bdc1)
    sign(b,'machine','',0,0,1.085,.384,.812,1.65)
    b.box(0,1.931,.336,.89,.034,.216,0x1c5280,'metal')
    b.box(0,.305,.346,.786,.049,.116,0x5c6870,'metal')
    b.box(-.097,1.634,.399,.61,.031,.115,0x254460,'metal')
  }
  b.box(-.622,.868,.021,.206,1.717,.219,0xe94f14,'metal',.637)
  b.box(-.622,1.413,.135,.194,.528,.028,0xb5b9b7,'metal')
  b.box(-.622,1.713,.015,.211,.084,.244,0xed551b)
  if(!b.level){
    sign(b,'help','',0,-.622,.617,.134,.188,1.017)
    sign(b,'helpHead','',0,-.622,1.589,.152,.182,.072)
    for(let i=0;i<6;i++)b.box(-.622,1.436+i*.012,.15,.122,.006,.008,0x282f30)
    b.pipe([-.622,1.288,.148],[-.622,1.288,.169],.044,0xc42d1e,'metal',.044,10)
  }
}

// The screen faces are rendered separately from timetable snapshots.
// The tags and backplate stay visible during a timetable load.
export const boardSize={width:1.168,height:.394,offset:.425,depth:.066}
export function departureScreen(b,s,p){
  const {width:w,height:h,offset,depth}=boardSize
  const y=p.height-offset
  b.box(0,y,0,depth*2,h+.048,w+.054,0x1b2127,'metal')
  b.box(0,y,p.side*.816,depth*1.58,h+.031,.39,navy)
  if(p.arm!==false){
    const offset=p.arm-p.v
    b.box(0,p.height+.038,offset*.5,.102,.122,Math.abs(offset)+1.163,frame,'metal')
    b.line(0,p.height+.038,offset*.5,0,p.height+1.074,offset,.099,.094,frame,'metal')
  }
  for(let d of [-1,1]){
    b.at(0,y,p.side*.816,d*Math.PI/2,()=>{
      sign(b,'number','',p.platform,0,0,.055,.349,.375)
    })
    if(b.level<2){
      const anchor=s.name==='Waitemata'?6.451:s.name==='Te Waihorotiu'?6.394:
        s.name==='Karanga-a-Hape'?5.994:s.name==='Maungawhau'?4.074:p.height
      const reach=anchor-p.height+.251
      b.box(0,anchor-reach*.5,d*.439,.042,reach,.042,frame,'metal')
    }
  }
}

export function furnishings(b,s){
  for(const p of layout(s).pieces){
    if(!b.covers(p.x,p.z))continue
    if(b.level===2&&p.kind!=='mast'&&p.kind!=='screen'&&p.kind!=='display')continue
    b.at(p.u,p.y,p.v,p.yaw||0,()=>{
      if(p.kind==='mast'){
        if(p.arm)platformPost(b,p)
        else mast(b,s)
      }
      if(p.kind==='batten')platformBatten(b,p)
      if(p.kind==='support')post(b,s,p)
      if(p.kind==='screen')windscreen(b,s,p)
      if(p.kind==='bench')b.at(0,0,0,p.side<0?Math.PI:0,()=>platformSeat(b,p.width))
      if(p.kind==='ticket')b.at(0,0,0,p.side<0?Math.PI:0,()=>assistance(b))
      if(p.kind==='display')departureScreen(b,s,p)
    })
  }
}
