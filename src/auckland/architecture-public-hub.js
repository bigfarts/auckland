import {field,plate,room,sill} from './architecture-public-foyer.js'
import {hub} from './architecture-public-hub-plan.js'

// The ground-floor workshop and the meeting rooms upstairs share a
// footprint. In the garden view their openings have different rhythms.
const brick=0x813e2a,board=0xdbb339,frame=0xe3e1d5,ink=0x3a4b52
const shadow=0x384345,metal=0x8b908c,soffit=0xcfcabe
function opening(b,p,l,r,a,h,depth,option=0,blind=0){
  const w=r-l,x=(l+r)*.5,y=(a+h)*.5
  if(b.level>=2){
    field(b,l,r,a,h,.018,shadow,'far')
    return
  }
  room(b,l,r,a,h,depth,p,false)
  plate(b,l,r,a+.014,h-.011,.008,0x748a90)
  for(const u of [l,r])sill(b,u,y,.089,h-a+.079,.117,frame)
  sill(b,x,h,w,.088,.123,frame)
  sill(b,x,a,w+.117,.077,.184,frame)
  if(option===1||option===-1){
    // Alternating opening lights, each with two horizontal dividers.
    const t=x+w*.183*option
    sill(b,t,y,.067,h-a,.119,frame)
    for(const dy of [-.166,.166])sill(b,x+w*.341*option,y+dy*(h-a),w*.317,.048,.111,frame)
    if(!b.level&&blind){
      const start=option>0?l:t,end=option>0?t:r
      field(b,start+.036,end-.036,h-blind,h,-.122,0xc5bfaf,'paint',[.648,.648,.456,.456])
      b.box((start+end)*.5,h-blind,-.122,end-start-.052,.031,.041,metal)
    }
  }
  if(option===3){
    for(const u of [-1,1])sill(b,x+u*w/6,y,.064,h-a,.128,frame)
    for(const u of [-1,1])sill(b,x+u*w/3,y,w/3,.063,.12,frame)
  }
  if(option===4){
    field(b,l+.049,r-.049,a+.038,a+.897,.043,0xa7adb0)
    sill(b,x,a+.89,w,.064,.119,frame)
    if(!b.level)b.box(r-.153,a+1.011,.124,.053,.162,.075,ink)
  }
}
function cornice(b,l,r,y){
  const w=r-l,x=(r+l)*.5
  sill(b,x,y,w,.125,.288,ink,.124)
  if(b.level<2){
    b.box(x,y-.085,.199,w+.069,.051,.406,soffit)
    b.box(x,y+.023,.421,w+.069,.139,.057,ink)
  }
}
function garden(b,p,l,r,foot){
  // From the north jamb to the south return, six broad compound sashes
  // and a shorter, three-part end light. They share a level head.
  const split=3.009,a=3.783,h=5.646,step=(r-l)/7
  const west=[.79,1.05,1.22,1.32,1.21,1.02,.76]
  const blinds=[.391,0,.708,.792,0,.696,0]
  field(b,l,r,split,a,0,board,'siding')
  field(b,l,r,h,p.height,0,board,'siding')
  let last=l
  for(let j=0;j<7;j++){
    const start=l+j*step+.096,end=l+(j+1)*step-.096
    field(b,last,start,a,h,0,board,'siding')
    const lower=j===6?4.079:a
    if(lower>a)field(b,start,end,a,lower,0,board,'siding')
    opening(b,p,start,end,lower,h,west[j],j===6?3:j%2===0?1:-1,blinds[j])
    last=end
  }
  field(b,last,r,a,h,0,board,'siding')
  for(const x of [l+.033,r-.033])sill(b,x,4.387,.089,2.78,.085,p.body)
  const left=l+4.49,right=r-.276,top=2.622,head=2.123
  const d=right-left,stile=d/19
  field(b,l,left,foot,split,0,brick,'archBrick')
  field(b,right,r,foot,split,0,brick,'archBrick')
  field(b,left,right,top,split,0,brick,'archBrick')
  field(b,left,right,foot,.015,0,brick,'archBrick')
  opening(b,p,left,right,head,top,.526)
  for(let k=1;k<19&&b.level<2;k++)sill(b,left+k*stile,(head+top)*.5,.042,top-head,.093,frame)
  const start=left+3*stile,end=right-3*stile
  // Two pairs of leaves interrupt the brick dado below the fanlights.
  for(const x of [left,end]){
    opening(b,p,x,x+3*stile,.015,head,.781)
    if(b.level>=2)continue
    sill(b,x+1.5*stile,1.068,.062,head,.117,frame)
    if(!b.level)for(const side of [-1,1])b.box(x+1.5*stile+side*.115,1.034,.149,.035,.271,.072,metal)
  }
  field(b,start,end,.015,.846,0,brick,'archBrick')
  opening(b,p,start,end,.846,head,1.372)
  if(!b.level){
    // The old garden elevation shows a timber surface behind this
    // run of glass. Its depth and the interior lighting are estimates.
    b.box((start+end)*.5,1.017,-.696,end-start-.181,.065,.588,0x93704a)
    for(let j=1;j<5;j++){
      const u=start+(end-start)*j/5
      b.box(u,1.319,-1.324,.065,.934,.047,ink)
    }
    for(const x of [left+.73*stile,end+stile]){
      field(b,x-.267,x+.267,1.473,1.805,-.032,0xc8c5af)
      field(b,x-.254,x+.254,1.676,1.788,-.029,0x527570)
    }
  }
  for(let k=1;k<5&&b.level<2;k++)sill(b,start+(end-start)*k/5,1.483,.062,1.275,.128,frame)
  cornice(b,l,r,2.854)
  if(b.level<2){
    b.box(0,6.278,.523,r-l+.192,.073,1.131,soffit)
    b.box(0,6.398,1.091,r-l+.211,.242,.082,ink)
  }
}

function north(b,p,l,r,foot){
  // The older view from the bowling green includes this outer stair,
  // its canopy and the three-way sash behind the western return.
  const split=3.009,h=5.562,a=3.849
  field(b,l,r,foot,split,0,brick,'archBrick')
  let last=l
  for(const [start,end,y,option] of [[l+.151,l+.652,a,0],[l+.732,l+1.229,a,0],
      [l+1.322,l+2.341,split,4],[r-3.491,r-.835,a,3]]){
    field(b,last,start,split,p.height,0,board,'siding')
    field(b,start,end,split,y,0,board,'siding')
    field(b,start,end,h,p.height,0,board,'siding')
    opening(b,p,start,end,y,h,.595,option)
    last=end
  }
  field(b,last,r,split,p.height,0,board,'siding')
  if(b.level<2){
    b.box(l+1.742,5.599,.813,3.483,.101,1.724,soffit)
    b.box(l+1.742,5.635,1.701,3.492,.129,.071,ink)
  }
}

export function hubWall(b,p,e,i,foot,grade){
  const l=-e.w*.5,r=-l
  if(!i)return garden(b,p,l,r,foot)
  if(i===7)return north(b,p,l,r,foot)
  const split=3.009
  if(i===p.door?.i){
    // Keep the public path approach on the signed southern end. Terrain
    // rises by a storey towards the car park. The opening is inferred.
    const x=p.door.t,a=grade(x),h=a+2.15
    for(const [u,v] of [[l,x-.511],[x+.511,r]]){
      field(b,u,v,foot,split,0,brick,'archBrick')
      field(b,u,v,split,p.height,0,board,'siding')
    }
    field(b,x-.511,x+.511,foot,a,0,brick,'archBrick')
    field(b,x-.511,x+.511,h,p.height,0,board,'siding')
    opening(b,p,x-.511,x+.511,a,h,.509,4)
    return
  }
  field(b,l,r,foot,split,0,brick,'archBrick')
  if(i!==2)return field(b,l,r,split,p.height,0,board,'siding')
  const a=3.611,h=5.458
  field(b,l,r,split,a,0,board,'siding')
  field(b,l,r,h,p.height,0,board,'siding')
  const edges=[l,l+.246,-.192,.191,r-.264,r]
  for(let j=0;j<5;j++){
    if(j%2)opening(b,p,edges[j],edges[j+1],a,h,.442)
    else field(b,edges[j],edges[j+1],a,h,0,board,'siding')
  }
  cornice(b,l,r,2.791)
  if(b.level<2){
    b.box(0,2.652,1.097,r-l+.087,.072,2.216,metal)
    b.box(0,2.614,2.188,r-l+.087,.114,.062,frame)
  }
}

export function hubStair(b){
  const {x,z,y,a,toe,count,going,first,rise,inner,outer,end}=hub
  const landing=toe+count*going,top=first+count*rise,mid=(outer+inner)*.5
  b.at(x,y,z,-a,()=>{
    b.box((end+landing)*.5,top-.083,mid,end-landing,.166,inner-outer+.057,0x898a82)
    if(b.level===2)b.line(toe,first-.122,mid,landing,top-.122,mid,.143,inner-outer,metal)
    else for(let j=0;j<count;j++){
      const u=toe+j*going,h=first+j*rise
      b.box(u+going*.5,h-.035,mid,going+.014,.07,inner-outer,0x9c998d)
      if(!b.level)b.box(u+.011,h-.035,mid,.046,.073,inner-outer+.012,soffit)
    }
    for(const v of [outer,inner-.072]){
      b.line(toe,first-.133,v,landing,top-.133,v,.191,.063,metal)
      if(b.level<2){
        for(const h of [.463,.938]){
          b.line(toe,first+h,v,landing,top+h,v,.043,.044,ink)
          if(v===outer)b.line(landing,top+h,v,end,top+h,v,.046,.042,ink)
        }
        for(const u of [0,4,8,12,16]){
          const t=toe+u*going
          b.box(t,first+rise*u+.409,v,.053,1.107,.054,ink)
        }
      }
      const stop=v===outer?end:landing
      b.hit((toe+stop)*.5,v,stop-toe,.064)
    }
    b.hit(end,mid,.063,inner-outer)
    if(b.level>1)return
    for(const v of [outer,inner-.072]){
      b.box(end,top+.438,v,.056,1.038,.056,ink)
      b.box(landing,top+.438,v,.056,1.038,.056,ink)
    }
    for(const h of [.463,.938])b.box(end,top+h,mid,.046,.046,inner-outer,ink)
    for(const u of [landing,end])b.box(u,1.192,outer,.091,3.513,.091,metal)
  })
}
