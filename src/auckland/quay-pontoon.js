// The outside rails follow the individual berthing notches, leaving
// openings for the bows and the stern access plates. In contrast to
// the pale aluminium gangways these pontoons are sealed in dark grit.
const iron=0x22262a,rubber=0x242527,deck=0x44484c,silver=0xc2c6c3
const warning=0xdbb24f,white=0xe8e9e4
function rim(b,e,y){
  const point=(t,u,h)=>[e.x+e.tx*t+e.nx*u,y+h,e.z+e.tz*t+e.nz*u]
  const metal=(l,r,u,h,w,d,col)=>b.line(...point(l,u,h),...point(r,u,h),w,d,col)
  const flat=(a,c,u,v,h,col)=>b.face('paint',col,point(a,u,h),point(c,u,h),point(c,v,h),point(a,v,h))
  if(b.level){
    metal(0,e.len,.014,-.112,.226,.152,iron)
    if(e.berth){
      metal(0,e.len,-.048,-.348,.291,.246,rubber)
      for(let j=.85;j<e.len;j+=2.998){
        metal(j-.157,j+.157,-.033,-.671,1.411,.383,0x333437)
      }
    }
  }
  for(const [l,r] of e.rails){
    const n=Math.max(1,Math.round((r-l)/2.161))
    if(b.level){
      metal(l,r,.146,1.034,.095,.076,iron)
      metal(l,r,.146,.189,.213,.088,iron)
      for(let k=0;k<=n;k++)b.box(...point(l+(r-l)*k/n,.146,.532),.076,1.062,.076,iron)
    }else{
      const count=Math.ceil((r-l)/.108)
      for(let k=0;k<count;k++){
        const a=l+(r-l)*(k+.5)/count
        b.face('paint',0x2f3438,point(a-.018,.146,.238),point(a+.018,.146,.238),
          point(a+.018,.146,1.029),point(a-.018,.146,1.029))
      }
      if(r-l>.96){
        b.pipe(point(l,.263,.937),point(r,.263,.937),.027,silver,'paint',.027,5)
        for(let j=0;j<=n;j++)metal(l+(r-l)*j/n-.019,l+(r-l)*j/n+.019,.198,.929,.034,.137,0x898f92)
      }
    }
  }
  if(e.berth){
    for(const t of [.23*e.len,.785*e.len]){
      if(b.level){
        flat(t-1.819,t+1.819,-.142,.411,.023,0x798084)
        flat(t-1.796,t+1.796,.41,.54,.017,warning)
        for(const side of [-1,1]){
          const d=t+side*2.15
          b.pipe(point(d,.616,.045),point(d,.616,.278),.13,iron,'paint',.113,8)
          b.pipe(point(d,.616,.269),point(d,.616,.309),.161,iron)
        }
      }else{
        for(let j=-8;j<=8;j++)flat(t+j*.184-.021,t+j*.184+.021,.097,.36,.029,0xa5a299)
        for(const s of [-1,1])flat(t+s*1.83,t+s*1.911,.068,2.382,.009,0xc0b690)
        flat(t-1.06,t+1.06,2.211,2.252,.007,0xbfbcae)
      }
    }
  }
  if(!e.berth||!b.level)return
  // A capped steel guide and lower roller keeper at each berth.
  const t=1.063
  b.pipe(point(t,1.086,-2.93),point(t,1.086,2.151),.423,rubber,'harbourPile',.423,10,false)
  b.pipe(point(t,1.086,1.684),point(t,1.086,2.151),.433,0x889397,'paint',.433,10,false)
  b.pipe(point(t,1.086,2.138),point(t,1.086,2.598),.451,white,'paint',.016,10)
  b.pipe(point(t,1.086,-.107),point(t,1.086,.194),.512,iron,'paint',.512,10)
}
export function pontoon(b,m){
  for(const edge of m.edges)rim(b,edge,m.y)
}
export const pontoonDeck=deck


// The inner L-shaped floats share the concrete finish, but have their
// own steel angle, short black fenders and low boarding plates. Keep
// conventional six-metre marina posts out of the narrow gangways.
export function innerPontoon(b,m,run){
  const {ring:p,y}=m
  for(let j=0;j<p.length;j+=2){
    const k=(j+2)%p.length,x=p[j],z=p[j+1],a=p[k],c=p[k+1]
    const w=Math.hypot(a-x,c-z)
    const edge=(t,h)=>[x+(a-x)*t,y+h,z+(c-z)*t]
    if(b.level){
      b.line(...edge(0,-.103),...edge(1,-.103),.198,.139,iron)
      if(w<5.1)continue
      const n=Math.ceil(w/3.372)
      for(let i=0;i<n;i++){
        const t=(i+.39)/n
        b.line(...edge(t,-1.64),...edge(t,.107),.215,.187,rubber,'harbourPile')
      }
    }else{
      b.line(...edge(0,.017),...edge(1,.017),.053,.095,silver)
      b.line(...edge(0,-.245),...edge(1,-.245),.082,.132,0x64615b)
    }
  }
  if(!run.reverse)return
  const {x,z,angle}=run
  // The narrow dark shade west of the east sail sits on the outer
  // landing, clear of the reversible ramp at the southern end.
  b.at(x,0,z,-angle,()=>{
    const from=17.291,to=33.714
    for(const side of [-1,1]){
      const u=-2.556+side*1.986
      if(b.level){
        b.face('paint',0x51585b,[u,4.126,-from],[-2.556,4.313,-from],[-2.556,4.313,-to],[u,4.126,-to])
        b.line(u,4.073,-from,u,4.073,-to,.153,.123,0x393f42)
      }else{
        for(let j=1;j<9;j++){
          const d=from+(to-from)*j/9
          b.line(u,4.146,-d,-2.556,4.329,-d,.032,.038,0x667075)
        }
      }
      if(b.level)for(let j=0;j<=4;j++){
        const d=from+.072+(to-from-.144)*j/4
        b.line(u,4.003,-d,-2.556,4.224,-d,.084,.075,0x555a5c)
        b.box(u,y+1.261,-d,.082,2.562,.082,0x5e6668)
      }
    }
  })
}

// The timber cluster and individual rubbing piles on the north-west
// corner of the visitor kiosk show up clearly in the BA32 3504 survey.
export function boothFenders(b){
  const heads=[[1499.13,-1535.217],[1499.834,-1535.401],[1500.545,-1535.58],[1501.262,-1535.762]]
  const poles=[[1499.364,-1530.48],[1500.141,-1528.067],[1500.91,-1525.64],[1501.637,-1523.228],
    [1502.266,-1521.069],[1502.822,-1519.288]]
  for(const [i,[x,z]] of [...heads,...poles].entries()){
    const h=i<4?4.364:3.675+.112*(i%3)
    if(b.level){
      b.pipe([x-.048,-1.029,z],[x,h,z],.241,i%2?0x6b5b45:0x7d694e,'harbourPile',.219,9)
      b.pipe([x,h-.172,z],[x,h+.012,z],.224,i<4?0xc8c5b9:0x998469,'paint',.207,9)
      b.pipe([x-.03,-.32,z],[x,1.17,z],.269,0x292828,'harbourPile',.269,9)
    }else{
      for(const y of [1.467,2.579,3.056])b.pipe([x,y,z],[x,y+.062,z],.251,iron,'paint',.247,10)
    }
  }
  if(b.level){
    for(const h of [1.421,2.648,3.332])
      b.line(heads[0][0]-.246,h,heads[0][1]+.105,heads[3][0]+.246,h,heads[3][1]+.105,.211,.179,0x524838,'harbourPile')
    for(const h of [1.481,2.62])
      b.line(poles[0][0]+.06,h,poles[0][1],poles[5][0]+.064,h,poles[5][1],.235,.179,0x544834,'harbourPile')
    for(const [x,z] of poles)b.line(x+.143,2.473,z,x+1.371,2.459,z-.297,.213,.214,0x5e5545,'harbourPile')
  }
}
