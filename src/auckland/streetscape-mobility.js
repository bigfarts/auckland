// One shared metre-scale wheelchair symbol. The unit vector tx,tz
// runs across the bay. The top of the stencil faces -tz,tx.
// Pass the mask or paint colour appropriate to the receiving surface.
export function mobilityStencil(g,x,z,tx,tz,colour){
  g.save()
  g.fillStyle=g.strokeStyle=colour
  g.transform(-tx,-tz,tz,-tx,x,z)
  g.lineCap='round'
  g.lineWidth=.118
  g.beginPath()
  g.arc(-.092,.141,.323,.17,.34+Math.PI*1.233)
  g.stroke()
  g.lineWidth=.14
  g.beginPath()
  g.moveTo(-.196,-.319)
  g.lineTo(-.145,.006)
  g.lineTo(.201,.006)
  g.lineTo(.352,.299)
  g.lineTo(.454,.253)
  g.moveTo(-.15,-.158)
  g.lineTo(.109,-.158)
  g.stroke()
  g.beginPath()
  g.arc(-.221,-.458,.126,0,2*Math.PI)
  g.fill()
  g.restore()
}
