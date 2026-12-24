// Shared deck rings for rendering and walking. Point-in-polygon uses
// the original cut-outs and the same elevations as the triangulation.
import {teWananga,plazaLevel,wharekura,westLevel} from './quay-terraces.js'
import {pier4,pierDeck,pierLevel} from './quay-pier-access.js'
import {queensFloat,pontoonEdges} from './quay-queen-levels.js'
import {oneWa,landingLevel,onewaRing} from './onewa-levels.js'
import {ferryLevel} from './quay-ferries.js'
import {within,pathBounds} from './world.js'
import {shedLevel} from './coastal-boatshed-piers.js'

const key=(i,j)=>i*65536+j
const cell=x=>Math.floor(x/48)
export function decodeDeck([id,kind,y,outline,holes]){
  if(id===pier4)return pierDeck()
  const points=outline.map(a=>a*.1)
  const ring=id===oneWa?onewaRing(points):points
  // Fixed reinforced fingers carrying the Orams Marine travel lift.
  const lift=id===966971553||id===966971554
  const m={id,lift,kind:lift?2:kind,y:lift?2.75:y*.1,ring,holes:holes.map(h=>h.map(v=>v*.1)),...pathBounds(ring)}
  if(id===queensFloat)m.edges=pontoonEdges(m.ring)
  return m
}
export function deckIndex(decks){
  const index=new Map()
  for(const m of decks){
    if(m.kind===3||m.kind===4)continue
    for(let i=cell(m.a);i<=cell(m.c);i++)for(let j=cell(m.b);j<=cell(m.d);j++){
      const k=key(i,j)
      if(!index.has(k))index.set(k,[])
      index.get(k).push(m)
    }
  }
  return (x,z,h=null)=>{
    const sections=index.get(key(cell(x),cell(z)))
    if(!sections)return null
    let top=null
    for(const m of sections){
      if(x<m.a||x>m.c||z<m.b||z>m.d||!within(m.ring,x,z))continue
      if(m.holes.some(p=>within(p,x,z)))continue
      const height=m.shed?shedLevel(m,x,z):m.voyage!=null?ferryLevel(m.voyage,x,z,h):m.id===oneWa?landingLevel(x,z):m.id===pier4?pierLevel(x,z):
        m.id===teWananga?plazaLevel(x,z):m.id===wharekura?westLevel(x,z):m.y
      if(height==null)continue
      if(top===null||height>top)top=height
    }
    return top
  }
}
