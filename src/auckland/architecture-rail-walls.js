// Railway-facing service elevations on the Kingsland cutting. A public
// platform several metres below street level is not a second shopfront.
// Both retaining walls and their caps are fitted by the terrain pass.
// LINZ surface returns fix the eave, ridge and footprint. The back-of-
// house sash divisions, rainheads and weathering are reconstructed.
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {ledge,rib} from './architecture-trims.js'
import {fascia} from './roofs.js'

const metal=0x596063,ink=0x34383b,zinc=0x95958c
const brick=0xa37c63,trim=0xe4decd,mortar=0x846954
const pale=0xd4d3c6,sill=0xb8b6a6

export function cuttingRoof(m){
  const r=m.r
  const hall=m.id===3952622&&r[2]===534&&r[3]===38&&r[4]===90&&r[12]?.[0]===285
  const factory=m.id===3951588&&r[2]===492&&r[3]===98&&r[4]===98&&!r[12]?.length
  if(!hall&&!factory)return
  // Use the measured ridge renderer, including the lean-to of the
  // western hall. The warehouse ridge lies 3.3 m east of the midline.
  const shell=r.slice()
  shell[12]=hall?[285,45,51,103,272,-122]:[282,17,23,64,204,-115]
  return {m:{...m,r:shell},hall,wall:hall?57.2:57.3,top:hall?62.3:59.6,style:hall?1:2}
}

function skin(b,l,r,a,h,z,c,mat='plaster',ao=[.652,.641,.901,.911]){
  b.face(mat,c,[l,a,z],[r,a,z],[r,h,z],[l,h,z],
    [l,a,r,a,r,h,l,h],ao)
}

function drain(b,x,bottom,head,tint){
  if(b.level===2)return
  const z=.247
  b.pipe([x,bottom+.096,z],[x,head-.119,z],.057,tint,'paint',.057,b.level?6:9)
  b.box(x,head-.098,z,.271,.219,.224,shade(tint,.814))
  b.box(x,head+.016,z,.311,.043,.24,tint)
  if(b.level)return
  for(let h=bottom+.402;h<head-.08;h+=1.649){
    b.box(x,h,.09,.03,.032,.174,metal)
    b.pipe([x,h-.034,z],[x,h+.034,z],.067,shade(tint,.716),'paint',.067,8)
  }
  b.pipe([x,bottom+.243,z],[x,bottom+.109,.137],.058,ink,'paint',.058,7)
  b.box(x,bottom+.103,.083,.202,.202,.17,ink)
}

function steelWindow(b,x,w,a,h,seed,frame,cols,lite){
  const l=x-w*.5,r=x+w*.5
  skin(b,l-.079,r+.079,a-.082,h+.081,.028,ink,'paint')
  elevation(b,l,a,r,h,.038,0,seed,lite,1,1,.597)
  if(b.level===2)return
  for(let i=0;i<=cols;i++){
    const u=l+i*w/cols,t=i===0||i===cols?.055:.031
    rib(b,u,a-.011,h+.014,t,.106,frame)
  }
  const count=h-a>1.252?3:2
  for(let j=0;j<=count;j++){
    const y=a+j*(h-a)/count
    ledge(b,l-.026,r+.026,y,j===0||j===count?.053:.03,.111,frame)
  }
  ledge(b,l-.113,r+.113,a-.085,.092,.191,sill)
  b.box(x,h+.114,.055,w+.321,.109,.12,shade(frame,.724))
}

function warehouse(b,w,y,h){
  const l=-w*.5,r=-l
  const step=w/5
  skin(b,l,r,y,h,0,pale)
  skin(b,l,r,y,y+.692,.018,0x98968d,'plaster',[.53,.572,.78,.76])
  ledge(b,l,r,y+.686,.065,.092,sill)
  ledge(b,l,r,h-.282,.138,.122,0xbabbad)
  for(let i=0;i<=5;i++){
    const x=l+i*step
    rib(b,x+(i===0?.088:i===5?-.088:0),y,h-.248,.176,.091,0xc3c4bb)
    if(i<5){
      const q=x+step*.5
      steelWindow(b,q,step-.699,h-2.075,h-.789,71+i,metal,5,0x71838a)
      if(!b.level){
        const tint=i===4?0x9c9e96:0xb6b8ad
        for(let j=0;j<3;j++){
          const u=q+(-1+j)*.864
          skin(b,u-.009,u+.004,y+.84,h-2.441,.021,tint,'paint')
        }
      }
    }
  }
  for(const x of [l+.319,r-.319])drain(b,x,y+.132,h-.023,zinc)
  if(!b.level){
    // High-level ventilation and a steel pipe tray on the blind wall.
    for(const x of [l+1.17,l+1.997,r-2.32]){
      skin(b,x-.274,x+.274,y+1.872,y+2.195,.036,ink,'paint')
      for(let i=0;i<6;i++)ledge(b,x-.263,x+.263,y+1.899+i*.055,.028,.096,zinc)
    }
    ledge(b,l+.163,r-.171,h-2.662,.052,.056,0x737a7b)
    for(let u=l+.441;u<r;u+=1.334)b.box(u,h-2.662,.043,.042,.087,.053,metal)
  }
}

function auditorium(b,w,y,h){
  const l=-w*.5,r=-l,bays=4,dx=w/bays
  skin(b,l,r,y,h,0,brick,'archBrick',[.503,.517,.855,.82])
  ledge(b,l,r,y+.303,.162,.12,mortar)
  ledge(b,l,r,h-.22,.143,.144,mortar)
  ledge(b,l,r,h-.349,.083,.089,0xceaa89)
  for(let k=0;k<=bays;k++){
    const x=l+k*dx
    const u=x+(k===0?.179:k===bays?-.179:0)
    skin(b,u-.178,u+.178,y+.3,h-.341,.128,mortar,'archBrick')
    for(const side of [-1,1]){
      const a=u+side*.178
      b.face('paint',mortar,[a,y+.31,0],[a,y+.31,.128],[a,h-.331,.128],[a,h-.331,0],null,[.451,.68,.751,.472])
    }
    ledge(b,u-.235,u+.235,h-.551,.107,.199,0xb19677)
    if(k===bays)continue
    const t=x+.5*dx
    steelWindow(b,t,1.571,h-3.249,h-.944,311+k*3,trim,3,0x536266)
    if(!b.level){
      const below=h-3.39
      for(let j=0;j<10;j++){
        const x=t-.75+j*.166
        skin(b,x-.078,x+.078,below-.211,below,.027,j%2?0x986b52:0x855f4c,'paint')
      }
      const yVent=y+.748
      skin(b,t-.192,t+.192,yVent,yVent+.171,.025,ink,'paint')
      for(let j=0;j<3;j++)ledge(b,t-.187,t+.187,yVent+.03+.055*j,.022,.054,metal)
    }
  }
  for(const x of [l+.449,r-.449])drain(b,x,y+.117,h-.055,metal)
}

function storeRoom(b,roof,e,height){
  const {hall}=roof
  const west=e.nx<-.909
  if(!west&&(!hall||e.nx<.909))return false
  // The long east return meets the neighbouring shop. Continue the
  // high windows only across the open part facing the service yard.
  if(hall&&Math.abs(e.w-(west?11.19:27.13))>.087)return false
  if(!hall&&Math.abs(e.w-13.51)>.087)return false
  const y=hall?53.3:51.1,h=hall?59.14:57.3
  const d=west?1:-1,w=e.w
  const base=Math.min(b.ground(e.cx,e.cz)-.38,y-.15)
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    skin(b,-w*.5,w*.5,base,h,0,hall?brick:pale,hall?'archBrick':'plaster')
    ledge(b,-w*.5,w*.5,y+.3,.144,.093,hall?mortar:sill)
    ledge(b,-w*.5,w*.5,h-.238,.193,.119,hall?mortar:sill)
    const n=hall?3:4
    for(let k=0;k<n;k++){
      const x=d*(w*.5-(k+.5)*(hall?3.469:3.371))
      if(!west&&k>1)break
      if(hall){
        steelWindow(b,x,1.519,h-3.203,h-.925,412+k,trim,3,0x586666)
        const u=x+1.56*d
        skin(b,u-.156,u+.156,y+.38,h-.299,.037,mortar,'archBrick')
      }else{
        steelWindow(b,x,2.572,h-2.114,h-.813,305+k,metal,4,0x687c7f)
        rib(b,x+1.582*d,y,h-.228,.148,.084,0xbabbb2)
      }
    }
    if(!b.level){
      const line=y+1.537
      ledge(b,-w*.5,w*.5,line,.034,.072,metal)
      for(let j=-w*.5+.424;j<w*.5;j+=1.622)b.box(j,line,.07,.03,.067,.037,zinc)
    }
  })
  fascia(b,e,h,height,hall?brick:pale,metal,true,false,hall?'archBrick':'plaster',.23)
  return true
}

export function cuttingWall(b,roof,e,height){
  const {hall}=roof
  if(e.nz<.907)return storeRoom(b,roof,e,height)
  if(Math.abs(e.w-(hall?13.19:20.94))>.087)return false
  const y=hall?53.30:51.10
  const h=hall?59.18:57.30
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    if(hall)auditorium(b,e.w,y,h)
    else warehouse(b,e.w,y,h)
  })
  fascia(b,e,h,height,hall?brick:pale,metal,true,false,hall?'archBrick':'plaster',.23)
  return true
}

// Behind the new Drury platform. The gabled workshop, two projecting
// utility boxes and shorter lean-to have separate first-return heights
// on LINZ BB32_1000_2637. The dark fluted face is visible in the station
// opening photo nzrailphotos.co.nz/photos/permalink/11201. Bay divisions
// and doors facing the service yard are estimates.
export function druryWorks(b,m,lines){
  const r=m.r
  if(m.id!==4239815||r[6]!==6||r[1].length!==28||r[1][0]!==5900||r[1][1]!==2958||lines.length!==14)return false
  const wall=0x4a4a48,edge=0x383c3f,frame=0x262a2b,alloy=0xa19f95,shutter=0x656967
  const y=12.786,peak=13.987,n=-4.643,s=6.333,l=-16.227,h=14.838,t=.847
  const loading=(x,width,base,height)=>{
    const top=base+height
    skin(b,x-width*.5,x+width*.5,base,top,.041,shutter,'metal')
    b.box(x,top+.077,.131,width+.337,.251,.253,frame,'metal')
    for(const a of [-1,1])b.box(x+a*(width*.5+.026),base+.5*height,.072,.135,height,.166,edge)
    if(!b.level)for(let k=1;k<27;k++)skin(b,x-width*.5,x+width*.5,base+height*k/27-.013,base+height*k/27,.072,edge,'paint')
  }
  for(const [i,e] of lines.entries()){
    const first=i===0,last=i===10,end=first||last
    const append=i===11||i===12,pocket=i>=2&&i<=4||i>=6&&i<=8
    const a=i===13?-e.w*.5+3.447:-e.w*.5,d=e.w*.5
    const top=append?11.348:pocket?i<5?9.97:10.253:y
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      skin(b,a,d,7,top,.001,wall,'batten')
      if(end){
        const L=a,R=first?d:a+10.961,V=(L+R)*.5
        if(last)skin(b,d,R,7,y,.001,wall,'batten')
        b.face('batten',wall,[L,y,.001],[R,y,.001],[V,peak,.001],null,
          [L,y,R,y,V,peak],[.91,.91,.758])
        b.beam(L-.118,y-.056,V,peak,.085,.163,.183,edge)
        b.beam(R+.105,y-.056,V,peak,.085,.163,.183,edge)
      }
      if(i===13){
        skin(b,-e.w*.5,a,7,11.288,.001,wall,'batten')
        if(b.level!==2){
          loading(-5.33,4.254,8.267,3.892)
          loading(9.25,4.154,8.141,3.838)
          skin(b,-10.22,-9.07,8.284,10.551,.062,frame,'metal')
          skin(b,-10.14,-9.15,8.294,10.472,.086,wall,'metal')
          b.box(-9.254,9.359,.144,.066,.111,.098,alloy)
          b.box(-9.629,10.66,.122,1.383,.154,.241,edge)
        }
      }
      if(append&&i===11)elevation(b,a+.406,9.224,d-.431,10.507,.046,0,333,metal,1,2)
      if(b.level===2)return
      b.box((a+d)*.5,7.923,.027,d-a,.512,.111,0x75746e,'plaster')
      for(const x of [a+.029,d-.026])b.box(x,(top+7.183)*.5,.056,.109,top-7.183,.161,edge,'metal')
      if(!end){
        b.box((a+d)*.5,top-.054,.065,d-a,.174,.167,edge,'metal')
        if(e.w>5.1)for(let x=a+.308;x<d-.267;x+=10.097)drain(b,x,7.311,top-.134,edge)
      }
    })
  }
  b.at(17379.1,0,27911.15,.711,()=>{
    const west=l-.108,east=h+.117,N=n-.122,S=s+.109
    // The meter boxes project from an otherwise continuous railway
    // elevation. Close the upper faces between the low roofs and eave.
    for(const [a,bay,z,head] of [[.446,3.462,6.308,9.923],[11.511,13.376,6.346,10.193]]){
      skin(b,a,bay,head,y,z,wall,'batten')
      if(b.level!==2)b.box((a+bay)*.5,y-.054,z+.065,bay-a,.174,.167,edge,'metal')
    }
    b.face('roof',alloy,[west,y,S],[east,y,S],[east,peak,t],[west,peak,t])
    b.face('roof',alloy,[west,peak,t],[east,peak,t],[east,y,N],[west,y,N])
    b.box((west+east)*.5,peak,t,east-west,.093,.329,alloy,'metal')
    if(b.level<2){
      for(let j=1;j<7;j++){
        const x=west+(east-west)*j/7
        for(const v of [N,S])b.line(x,y+.011,v,x,peak+.017,t,.023,.124,pale,'metal')
      }
    }
    b.box(16.526,11.342,-2.411,3.783,.247,4.847,0xc5c3b8,'roof')
    b.box(1.907,9.992,7.377,3.176,.182,2.273,metal,'roof')
    b.box(12.427,10.282,6.771,1.909,.186,1.134,metal,'roof')
  })
  return true
}
