import records from './streetscape-turn-paint-data.js'

const empty=[]
function measured(sheet){
  return sheet?.pavedCentres?.length?records.filter(({centre:[x,z,r]})=>
    sheet.pavedCentres.some(([u,v,d])=>u===x&&v===z&&d===r)):empty
}

export function observedYield(world,edge){
  const {x,z}=edge.b
  const sheet=world.at(x,z)
  if(!edge.circle)return sheet?.cornerBars?.some(({centre:[u,v],arms})=>
    Math.abs(x-u)+Math.abs(z-v)<.001&&arms.includes(edge.id))??false
  for(const {centre:[u,v],arms} of measured(sheet)){
    if((x-u)**2+(z-v)**2<100&&arms.includes(edge.id))return true
  }
  return false
}

// A crossing point is on the route graph. Its two tactile aprons are
// at the intersections of the tagged footway and the curved kerbs.
export function observedRamp(world,x,z){
  const sheet=world.at(x,z),plans=measured(sheet)
  // The two aprons may sit well beyond the nominal half width on
  // a flared return. Only use pairs accepted with this street survey.
  const sites=sheet?.pairedRamps?plans.concat({ramps:sheet.pairedRamps}):plans
  for(const {ramps} of sites){
    for(const [a,c,u,v] of ramps){
      const cx=(a+u)*.5,cz=(c+v)*.5
      if((cx-x)**2+(cz-z)**2>1.2**2)continue
      const len=Math.hypot(u-a,v-c)
      return [cx,cz,(c-v)/len,(u-a)/len,len*.5]
    }
  }
}

export function turnPaint(g,sheet,b){
  // Private lanes can meet a public road across the concrete walk.
  // Stay inside the registered seal clip in both surface atlases.
  if(sheet?.throughWalks)for(const [x,z,,,,p] of sheet.throughWalks){
    if(b&&Math.max(Math.abs(x-b.cx),Math.abs(z-b.cz))>b.size*.5+19)continue
    const ox=b?0:sheet.x,oz=b?0:sheet.z
    g.save()
    g.fillStyle=b?'#00db00':'#00cf00'
    g.beginPath()
    g.moveTo(p[0]-ox,p[1]-oz)
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i]-ox,p[i+1]-oz)
    g.closePath()
    g.fill()
    g.restore()
  }
  if(!sheet?.pavedCentres&&!sheet?.cornerBars)return
  const plans=measured(sheet)
  for(const plan of sheet.cornerBars?plans.concat(sheet.cornerBars):plans){
    const [cx,cz]=plan.centre
    if(b&&Math.max(Math.abs(cx-b.cx),Math.abs(cz-b.cz))>b.size*.5+plan.reach)continue
    g.save()
    if(!b)g.translate(-sheet.x,-sheet.z)
    const white=b?'#ff00ff':'#ffdf00'
    g.lineJoin='round'
    g.lineCap='butt'
    function lines(paths,width,colour,dash=[]){
      g.strokeStyle=colour
      g.lineWidth=width
      g.setLineDash(dash)
      g.beginPath()
      for(const p of paths){
        g.moveTo(p[0],p[1])
        for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
      }
      g.stroke()
    }
    lines(plan.bars,.293,white)
    lines(plan.white,b?.112:.149,white)
    lines(plan.amber,b?.114:.149,b?'#ffffff':'#ffda00',[1,1])
    g.fillStyle=white
    for(const [x,z,u,v] of plan.triangles){
      const d=Math.hypot(x-u,z-v),tx=(x-u)/d,tz=(z-v)/d
      function outline(l,r,w){
        g.moveTo(u+r*tx,v+r*tz)
        g.lineTo(u+l*tx-w*tz,v+l*tz+w*tx)
        g.lineTo(u+l*tx+w*tz,v+l*tz-w*tx)
        g.closePath()
      }
      g.beginPath()
      outline(0,d,.85)
      outline(.615,d-.826,.58)
      g.fill('evenodd')
    }
    g.restore()
  }
}
