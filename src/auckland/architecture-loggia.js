// Light steel platforms on the garden side of attached units. Anchor a
// continuous post to the grade only when it clears access, and register
// all sheet and guard positions against the actual French-door sill.
import {shade} from '../mesh.js'
import {plate,glass} from './architecture-terrace-light.js'

const cap=0x2d3334,screen=0xb0cac4,liner=0xd8ddda

function frost(b,l,r,y,z,col){
  const low=y+.114,high=y+1.038
  const n=b.level?1:Math.ceil((r-l)/1.276)
  for(let k=0;k<n;k++){
    const a=l+(r-l)*k/n+.01,c=l+(r-l)*(k+1)/n-.01
    plate(b,a,c,low,high,z,col,.738)
    if(!b.level){
      plate(b,a,c,low,high,z+.012,0xb6d3cb,.872,'balustrade')
      if(k)b.box(a-.01,y+.586,z,.037,.975,.035,cap)
      for(const x of [a+.047,c-.047])for(const h of [low+.042,high-.048])
        b.box(x,h,z+.012,.043,.043,.028,cap)
    }
  }
}

export function balcony(b,q,f){
  if(!f)return
  const {e}=q,detail=b.level===0,medium=b.level<2
  const y=f.a-.075
  const half=Math.min(q.w*.5-.25,1.805)
  const end=half-.052,z=1.082
  const high=f.c+.18
  const frame=shade(cap,1+(q.seed%7)*.019)
  // A small fall to the outside edge keeps rain off the wall junction.
  const rear=high+.097,edge=z+.143
  const x=half+.052
  b.face('archIron',liner,[-x,rear,.022],[-x,high,edge],[x,high,edge],[x,rear,.022],
    [0,0,0,edge/.615,2*x/.615,edge/.615,2*x/.615,0])
  b.face('paint',liner,[-x,rear-.049,.022],[x,rear-.049,.022],[x,high-.049,edge],[-x,high-.049,edge],null,[.364,.364,.65,.65])
  plate(b,-x,x,high-.09,high+.01,edge,cap)
  plate(b,-half,half,y-.178,y+.124,z+.042,cap)
  plate(b,-half,half,y+1.023,y+1.081,z+.041,cap)
  frost(b,-end,end,y,z,screen)
  b.face('paint',cap,[-half,y,.01],[-half,y,z],[half,y,z],[half,y,.01])
  for(const sign of [-1,1]){
    const a=end*sign
    const bottom=b.ground(e.cx+e.nz*a+e.nx*z,e.cz-e.nx*a+e.nz*z)
    const foot=y-bottom>2.102&&y-bottom<3.412?bottom-.22:y-.135
    if(medium){
      b.box(a,(foot+high)*.5,z,.086,high-foot,.086,frame)
      b.box(a,high-.051,z*.5,.084,.144,z,cap)
      b.box(a,y-.094,z*.51,.093,.192,z*1.02,cap)
      b.box(a,y+1.055,z*.5,.063,.056,z,cap)
      b.box(a,y+.112,z*.5,.058,.046,z,cap)
    }else{
      plate(b,a-.052,a+.052,foot,high,z+.025,cap)
    }
    const pts=[[a,y+.109,.061],[a,y+.109,z-.026],[a,y+1.041,z-.026],[a,y+1.041,.061]]
    if(sign===1)pts.reverse()
    b.face('paint',screen,...pts,null,[.619,.745,.871,.797])
    if(!detail)continue
    if(foot<y-.33)b.box(a,bottom+.089,z,.145,.307,.143,0x484b48)
    b.box(a,high-.09,.09,.164,.252,.065,cap)
    b.box(a,y+.577,.095,.068,.973,.061,frame)
    b.line(a,high-.098,z-.417,a,high-.526,z-.024,.057,.056,frame)
    b.box(a,high-.128,z,.103,.13,.103,0x59615e)
  }
  if(!medium)return
  b.box(0,y-.127,z*.5,half*2-.076,.091,z,shade(q.body,.623))
  b.box(0,y-.017,z,half*2,.041,.111,0x485054)
  b.box(0,y+1.067,z,half*2,.047,.081,cap)
  b.box(0,high-.051,z,half*2+.097,.067,.089,cap)
  if(!detail)return
  const count=Math.ceil(half/.341)
  for(let i=1;i<count;i++){
    const t=(2*i/count-1)*end
    b.line(t,rear-.063,.029,t,high-.064,z,.036,.042,liner)
    b.box(t,y-.139,z*.51,.058,.077,z,cap)
  }
}

export function distantOpening(b,m,q,f){
  const {l,r,a,c,kind}=f
  const light=kind==='light'
  const surround=kind==='garage'?cap:q.trim
  plate(b,l-.083,r+.083,a-.074,c+.061,.062,surround,.786)
  if(!light){
    plate(b,l,r,a,c,.114,shade(q.roof,.626))
    return
  }
  const p={modern:true,id:m.id,salt:q.seed&65535,roomSalt:q.seed&65535}
  glass(b,p,f,l,r,a,c,.117)
  if(r-l>1.69)plate(b,f.x-.03,f.x+.03,a,c,.141,surround)
  if(f.shade){
    const x=f.shade>0?r+.368:l-.368
    plate(b,x-.179,x+.179,a,c,.102,shade(surround,.658))
  }
}
