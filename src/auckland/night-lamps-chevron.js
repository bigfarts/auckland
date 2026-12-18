// Neil Dawson's Chevron (2003), beside the Kate Edger entrance.
// An original procedural approximation. BA32_1000_3604 samples the
// upper axis well. The return leg follows the 40 degree bend and the
// evening installation photo in the University's collection notes.
export const knee=[1785.813,42.245,-489.223]
export const turn=.0716,rise=9.469,slope=.373
const size=.61,span=size/Math.sqrt(3)
const corners=[[span*.5,size*.5],[span*.5,-size*.5],[-span,0]]
const edge=0xcacbc7,plate=0xe0e0dc

// Split boundary cells at the folds and the top and bottom cut lines.
// Leave real openings through all three sides of the steel, including
// the far webs visible through the near face from the courtyard.
function clip(poly,axis,limit,side){
  const out=[]
  for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length]
    const u=side*(a[axis]-limit),v=side*(b[axis]-limit)
    if(u>=0)out.push(a)
    if(u*v<0){
      const k=u/(u-v)
      out.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k])
    }
  }
  return out
}

function lattice(b,map){
  const n=b.level?2:4
  const pitch=size/n,step=.8660254*pitch/Math.hypot(1,slope)
  const unit=[]
  for(let i=0;i<6;i++){
    const a=Math.PI*i/3
    unit.push([Math.sin(a)*pitch/Math.sqrt(3),-Math.cos(a)*step/1.5])
  }
  for(let row=0;row*step<=rise+step;row++){
    const h=step*row
    const open=.479+.469*Math.pow(Math.min(1,h/rise),.747)
    for(let i=0;i<n+(row&1);i++){
      const x=(i+(row&1?0:.5))*pitch
      const at=(k,t)=>[x+unit[k][0]*t,h+unit[k][1]*t]
      for(let j=0;j<6;j++){
        const next=(j+1)%6
        let q=[at(j,1),at(next,1),at(next,open),at(j,open)]
        if(!i)q=clip(q,0,.013,1)
        if(i>=n-1)q=clip(q,0,size-.013,-1)
        if(h<step)q=clip(q,1,.019,1)
        if(h+step>rise)q=clip(q,1,rise-.018,-1)
        if(q.length<3)continue
        const points=q.map(([u,y])=>map(u,y))
        const tint=j===1||j===2?0xbac1c2:j===4?0x989fa0:0xacb4b5
        for(let k=2;k<points.length;k++){
          const a=points[0],c=points[k-1],d=points[k]
          b.face('metal',tint,a,c,d)
          b.face('metal',0x9d9f9a,d,c,a)
        }
      }
    }
  }
}

export function chevron(b){
  if(b.level>=2||!b.covers(knee[0],knee[2]))return
  b.at(...knee,turn,()=>{
    function face(i){
      const [a,c]=corners[i],[d,e]=corners[(i+1)%3]
      const map=(u,y)=>{
        const angle=y<0?-.364:slope
        const t=u/size
        return [angle*y+(a+(d-a)*t)*Math.hypot(1,angle),y,c+(e-c)*t]
      }
      const plane=(l,r,s,h,tone,material)=>
        b.face(material,tone,map(l,s),map(r,s),map(r,h),map(l,h))
      plane(0,size,-4.615,0,plate,'paint')
      if(!b.level){
        plane(0,size,-4.634,-4.472,0x6b7679,'metal')
        b.pipe(map(0,-4.381),map(0,-.014),.008,edge,'metal',.008,4,false)
      }
      // Silver folded corners keep a narrow silhouette as the open
      // fraction increases from the elbow towards the upper rim.
      plane(0,size,0,.019,edge,'metal')
      plane(0,size,rise-.018,rise,edge,'metal')
      plane(0,.013,.019,rise-.018,edge,'metal')
      plane(size-.013,size,.019,rise-.018,edge,'metal')
      lattice(b,map)
    }
    for(let i=0;i<3;i++)face(i)
    b.hit(1.174,0,1.276,.661)
  })
}
