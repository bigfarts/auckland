// A turning observer sees most of the same rays on adjacent frames. Cache
// those rays by longitude in the existing detail texture. An integer shift
// keeps every retained column on its exact world direction, even on a long
// turn or a reversal. No resampling of an earlier colour buffer is needed.
const tau=2*Math.PI
export const gentlePitch=.022
const difference=a=>a-tau*Math.round(a/tau)

export function turnWindow(camera,width,height,prior,spare){
  const {rotation,fov,aspect}=camera
  const {x:pitch,y:yaw,z:roll}=rotation
  // Use the normal tangent plane near the poles, on steeply banked views,
  // and on wide photographic lenses where longitude sampling stretches.
  if(rotation.order!=='YXZ'||Math.abs(roll)>.006||pitch<-.25||pitch>.37||
    fov<17||fov>62||aspect<.62||aspect>2.7)return
  const angle=difference(-Math.PI/2-yaw)
  if(prior&&prior.width===width&&prior.height===height&&prior.fov===fov&&prior.aspect===aspect&&
    Math.abs(prior.pitch-pitch)<prior.pitchRoom){
    const offset=Math.round(difference(angle-prior.centre)*width/prior.span)
    if(Math.abs(offset)<width){
      const centre=difference(prior.centre+offset*prior.span/width)
      const first=(prior.first+offset+width)%width
      return {...prior,centre,first,start:offset<0?first:prior.first,count:Math.abs(offset)}
    }
  }
  // At the upper corners the horizontal angle is wider than on the
  // horizon. Include the off-axis corners, the permitted rotation before
  // the next update and a full-strength border (0.032 in skySample).
  const half=fov*Math.PI/360,rise=Math.tan(half),tilt=Math.abs(pitch)+.012
  const side=Math.atan2(rise*aspect,Math.cos(tilt)-rise*Math.sin(tilt))
  const guard=spare/Math.cos(tilt)+.016
  const span=2*(side+guard)/.93
  const bottom=-.033,vertical=(half+pitch-bottom+.025)/.956
  if(span>=Math.PI||vertical<.12)return
  // A gentle diagonal pan may fit the same band. Use only the existing
  // overscan, keeping the original texel spacing and the 3.2% blend edge.
  // Bound the rolled upper corners and the shift for a moving air mass.
  const low=pitch-gentlePitch,limit=Math.abs(pitch)+gentlePitch
  const top=rise*(1+aspect*.006),sky=pitch+gentlePitch+Math.atan(top)
  const corner=Math.atan2(rise*(aspect+.006),Math.cos(limit)-top*Math.sin(limit))
  const room=sky+.008*Math.sin(sky)<bottom+.968*vertical&&
    corner+spare/Math.cos(limit)+.008/Math.cos(sky)<span*.468
  // Retain at least the normal tangent plane's central samples per radian
  // on both axes, even when the horizon moves higher in the image.
  const tangent=1.221*rise
  const dense=span<=2*tangent*aspect&&
    vertical<=Math.min(2*tangent,tangent+(Math.sin(low)+.032)/Math.cos(low))
  const pitchRoom=room&&dense?gentlePitch:.011
  return {width,height,fov,aspect,pitch,pitchRoom,centre:angle,span,bottom,vertical,first:0,start:0,count:width}
}

export function paintColumns(renderer,target,window,paint){
  if(!window||window.count===target.width){paint();return}
  const {start,count}=window
  if(!count)return
  // An attachment clear ignores the scissor in WebGPU. Load the stored
  // colour instead and let only the newly exposed columns write texels.
  const auto=renderer.autoClear
  renderer.autoClear=false
  target.scissorTest=true
  try{
    const length=Math.min(count,target.width-start)
    target.scissor.set(start,0,length,target.height)
    paint()
    if(length<count){
      target.scissor.set(0,0,count-length,target.height)
      paint()
    }
  }finally{
    target.scissor.set(0,0,target.width,target.height)
    target.scissorTest=false
    renderer.autoClear=auto
  }
}
