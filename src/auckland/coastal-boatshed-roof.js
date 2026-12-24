// Glazing groups run along each ridge from the road to the bay. Each
// strip replaces part of the sheet, including on the shallow southern
// pitch. It cannot float above a valley or clip a neighbouring roof.
// Width in metres, start/end fraction down the pitch, material swatch,
// stations as percentages of ridge length. See boatsheds.md.
const dark=0x404e55,opal=0xbbc7ba,bronze=0x697282
const lights=[
  [.58,.29,.61,dark,21,41,61,81],
  [.72,.07,.94,dark,22,41,61,81],
  null,
  [.58,.26,.64,dark,13,37,61,85],
  [.82,.06,.96,opal,18,27,39,65,86],
  [.73,.03,.98,opal,18,45,69],
  [.46,0,1,0x966b53,8,13,28,34,48,57,67,83,92],
  [1.54,.25,.77,opal,15,34,54,74],
  [.74,.025,.978,dark,22,43,64,85],
  [.71,.04,.952,bronze,11,29,48,68,88],
  [.71,0,1,0x776e65,13,34,54,74],
  [.99,.04,.989,0xadbfb0,8,87],
  [.79,.03,.99,0xb9c4c2,41],
  null,null,
  [.76,.02,.96,0xb9c4c2,31,67],
  [.64,.31,.67,dark,18,71]
]

export const at=(e,x,y,d=0)=>[e.cx+x*e.nz+d*e.nx,y,e.cz-x*e.nx+d*e.nz]
const mix=(a,c,t)=>a.map((v,i)=>v+(c[i]-v)*t)
const span=(a,c)=>Math.hypot(a[0]-c[0],a[1]-c[1],a[2]-c[2])
const ridge=0x425854

export function shedRoof(b,q,street,sea,tint,tip){
  const far=b.level===3
  const {peak,eave,front,back,index}=q,group=lights[index]
  const start=at(street,front,peak),end=at(sea,-back,peak)
  const length=span(start,end)
  function slope(side){
    const edge=at(street,street.w*.5*side,eave),tail=at(sea,-sea.w*.5*side,eave)
    const width=.5*(span(start,edge)+span(end,tail))
    const point=(t,d)=>mix(mix(start,end,t),mix(edge,tail,t),d)
    // Metal ribs run down the pitch. A common station across all strips
    // keeps each seam in phase on either side of a rooflight.
    function panel(l,r,a,c,colour=tint,metal=true){
      if(a>=c||l>=r)return
      const A=point(l,a),B=point(r,a),C=point(r,c),D=point(l,c)
      const u=l*length/.615,v=r*length/.615,s=a*width/.615,t=c*width/.615
      const id=metal?'archIron':'metal'
      if(side<0)b.face(id,colour,D,A,B,C,[u,t,u,s,v,s,v,t])
      else b.face(id,colour,A,D,C,B,[u,s,u,t,v,t,v,s])
    }
    let left=0
    if(group){
      const [w,a,c,colour,...stations]=group
      const half=w*.5/length
      for(const station of stations){
        const t=station*.01,l=t-half,r=t+half
        // One short in-fill strip on the southern pitch only.
        if(index===5&&station===45&&side>0)continue
        const top=index===5&&station===45?.41:a
        panel(left,l,0,1)
        panel(l,r,0,top)
        panel(l,r,top,c,colour,index===6||index===10)
        panel(l,r,c,1)
        left=r
        if(b.level<2&&a&&c<1){
          const up=(t,v)=>{
            const p=point(t,v)
            p[1]+=.035
            return p
          }
          for(const u of w>1?[l,t,r]:[l,r])b.line(...up(u,top),...up(u,c),.048,.056,ridge)
          for(const d of [top,c])b.line(...up(l,d),...up(r,d),.041,.047,ridge)
          if(!b.level&&c-top>.77)for(const d of [.37,.64])if(d>top)
            b.line(...up(l,d),...up(r,d),.024,.026,0x818b88)
        }
      }
    }
    panel(left,1,0,1)
    if(side<0&&tip)b.face('archIron',tint,tip,edge,tail)
    if(!far){
      b.line(...edge,...tail,.078,.119,0x4e5750)
      if(!b.level)b.line(...edge,...tail,.096,.041,0x6b746f)
    }
  }
  if(far)b.mode=19
  slope(-1)
  slope(1)
  if(far)b.mode=18
  else b.line(...start,...end,.093,.239,ridge)
}
