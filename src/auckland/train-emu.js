import {Body} from './train-body.js'
import {amEnd,trailerEnd} from './train-layout.js'
import {cab,cabJoint} from './train-cab.js'
import {amSides} from './train-side.js'
import {saloon} from './train-saloon.js'
import {roof,underframe} from './train-running.js'

export function emu(level,trailer=false){
  const b=new Body(level)
  amSides(b,trailer)
  underframe(b,trailer)
  roof(b,trailer?-trailerEnd:-amEnd,trailer?trailerEnd:cabJoint)
  saloon(b,trailer)
  if(!trailer)cab(b)
  return b.finish()
}
