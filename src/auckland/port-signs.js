import * as T from '../../vendor/three/three.module.js'

export function pierMaps(){
  const page=document.createElement('canvas')
  page.width=page.height=1024
  const g=page.getContext('2d',{alpha:false})
  g.fillStyle='#101927'
  g.fillRect(0,0,page.width,page.height)
  function text(i,aspect,size,line,s,colour='#f9faf8',weight=600){
    g.save()
    g.translate(512,(i+line)*256)
    g.scale(4/aspect,1)
    g.font=weight+' '+size+'px Arial'
    g.fillStyle=colour
    g.textAlign='center'
    g.textBaseline='middle'
    g.fillText(s,0,0,aspect*246)
    g.restore()
  }
  text(0,8.9,128,.535,'↑     Waka kōpiko  Ferry')
  text(1,2.81,67,.328,'Te Onewa')
  text(1,2.81,79,.691,'Northcote Point')
  text(2,.378,10.5,.071,'Te Onewa')
  text(2,.378,10.5,.119,'Northcote Point')
  text(2,.378,7.2,.212,'Kia tūpato')
  text(2,.378,8.8,.254,'Caution')
  text(2,.378,5.7,.362,'No fishing or diving')
  text(2,.378,5.7,.404,'from this wharf')
  for(let j=0;j<4;j++)for(let r=0;r<2;r++){
    const y=648+26*j,x=325+374*r
    g.fillStyle='#efefec'
    g.beginPath()
    g.ellipse(x,y,89,8.46,0,0,Math.PI*2)
    g.fill()
    g.fillStyle='#983028'
    g.beginPath()
    g.moveTo(x-62,y+4.98);g.lineTo(x+55,y-6.2)
    g.lineTo(x+63,y-5.2);g.lineTo(x-54,y+6.3)
    g.fill()
  }
  text(3,.572,14,.095,'Pā kakenga/')
  text(3,.572,14,.161,'hekenga')
  text(3,.572,22,.331,'Tag')
  text(3,.572,22,.435,'on/off')
  text(3,.572,68,.661,'↘')
  text(3,.572,10,.889,'AT HOP card only')
  const map=new T.CanvasTexture(page)
  map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  return map
}
