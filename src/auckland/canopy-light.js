// A crown cell carries the optical depth for one grid step. For deciduous
// trees the woody part remains after leaf fall. The bare values below are
// cross-section averages of the actual near branch meshes (see
// scripts/auckland/branch-opacity.mjs), normalised to a unit crown radius.
import {toVilla} from './archive.js'
import {seasonalFamily,treePhase} from './canopy-calendar.js'
import {treeForm} from './vegetation-packet.js'
import {clamp,mix} from './world-math.js'

const depth={plane:.14,avenue:.104,lime:.113,poplar:.07,verge:.093,
  'road-plane':.145,'road-lime':.119,'road-verge':.094,'road-young':.045,'road-standard':.06,
  vault0:.215,vault1:.207,vault2:.225,vault3:.197,vault4:.237,vault5:.226}

function smooth(a,b,day){
  const t=clamp((day-a)/(b-a),0,1)
  return t*t*(3-2*t)
}
const alpha=(density,step)=>clamp(Math.round(250*(1-Math.exp(-density*step))),1,249)
const paint=(r,g,b,a)=>(Math.round(r)+Math.round(g)*256+Math.round(b)*65536+a*16777216)>>>0

export function canopyCell(t,day,step,volume){
  const full=t.grove?.52:.401
  const green=paint(17,31,8,alpha(full,step))
  if(day===46)return green
  const form=treeForm(t),family=seasonalFamily(form)
  if(!family||family===5)return green
  const [u,v]=toVilla(t.x,t.z)
  const age=day+26*(treePhase(u,v)-.5),seed=treePhase(v+.5,u+1.5)
  const opening=smooth(252,291,age)
  const leaf=family===4&&seed>.62&&age>218?smooth(269,302,age):1-smooth(136,169,age)+opening
  const bare=Math.min(full,(depth[form]??.1)/Math.cbrt(volume))
  const density=mix(bare,full,leaf),opacity=alpha(density,step)
  if(!leaf)return paint(19,16,12,opacity)

  // As in writeVertexTreePlane0, the retained shoots are those below
  // 'leaf' in rank. Evaluate their mean tint, in linear reflectance.
  const rank=.5*leaf-.5
  const turn=smooth(103,134,age)*(1-smooth(172,212,age))
  const colour=smooth(.05,.95,turn*(1+.5*rank))
  const russet=clamp(.31+.67*seed+.29*rank+(family===3?-.65:family===4?.13:0),0,1)
  const flush=opening*(1-smooth(289,330,age))
  const foliage=full*leaf/density
  const channel=(bark,summer,gold,rust,young)=>mix(bark,
    summer*mix(1,mix(gold,rust,russet),colour)*mix(1,young,flush),foliage)
  return paint(channel(19,17,3.08,2.23,1.256),channel(16,31,1.07,.395,1.2),
    channel(12,8,.433,.283,.902),opacity)
}
