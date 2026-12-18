// Small vinyls, screen and membrane keypad share the main sign atlas.
// The area number is printed only if the survey identifies a single zone.
export function payFace(c,s,w,h){
  c.scale(w/200,h/200)
  c.textAlign='center'
  c.textBaseline='middle'
  const milk='#f4f6ee',blue='#124c9e',navy='#122947'
  const rect=(x,y,r,t,col)=>{c.fillStyle=col;c.fillRect(x,y,r,t)}
  const ink=(text,x,y,px,width,col=milk)=>{
    c.font='bold '+px+'px Arial, sans-serif'
    c.fillStyle=col
    c.fillText(text,x,y,width)
  }
  // Slight print wear and yellowing along the edge of exposed vinyl.
  function film(){
    const fade=c.createLinearGradient(0,0,38,204)
    for(const [t,tint] of [[0,'#1c202038'],[.09,'#d2e6ed11'],[.53,'#ffffff03'],[1,'#7f725323']])fade.addColorStop(t,tint)
    rect(0,0,200,200,fade)
    c.lineWidth=1.5;c.strokeStyle='#31424943';c.strokeRect(1,1,198,198)
  }
  function dot(x,y,r,col,v=r){
    c.beginPath();c.ellipse(x,y,r,v,0,0,Math.PI*2)
    c.fillStyle=col;c.fill()
  }
  if(s==='side'){
    rect(0,0,200,200,blue)
    rect(0,0,200,3,'#6796ce')
    for(const x of [8,192])for(const y of [5,194])dot(x,y,3.6,'#9ca6b1',2)
    c.save();c.scale(1.96,1)
    ink('P',51,53,114,91)
    ink('PAY',51,118,34,80)
    ink('HERE',51,150,34,91)
    c.restore()
    rect(27,179,146,1,'#8ab9d9')
    film()
  }else if(s==='keys'){
    rect(0,0,200,200,'#787e7d')
    const rows=['ABCDEFG','HIJKLMN','OPQRSTU','VWXYZ01','2345678','9←  ✓×']
    for(const [j,row] of rows.entries())for(let i=0;i<row.length;i++){
      const x=15+28*i,y=j*32+21,t=row[i]
      if(t===' ')continue
      dot(x,y+1.5,11,'#32393c',12)
      dot(x,y-1,10,'#c0bbb5',11)
      dot(x,y,9,t==='✓'?'#44924f':t==='×'?'#c03c32':navy,10)
      ink(t,x,y,13,13)
    }
  }else if(s==='lcd'){
    rect(0,0,200,200,'#a8b6a5')
    for(let i=0;i<200;i+=4)rect(0,i,200,1,'#657f7840')
    rect(0,0,200,35,'#334040')
    ink('PARKING',100,19,22,152)
    ink('Enter your',100,82,21,163,'#273431')
    ink('number plate',100,107,21,171,'#273431')
    rect(33,139,134,3,'#42534f')
    ink('OK   ▸',147,172,16,50,'#273431')
    film()
  }else if(s==='tap'){
    rect(0,0,200,200,'#1c2020')
    c.strokeStyle='#eeeae0';c.lineWidth=9
    for(const r of [39,58,78,98]){
      c.beginPath();c.arc(48,98,r,-.66,.66);c.stroke()
    }
    ink('TAP',99,176,22,120)
  }else if(s==='header'||s==='plate'){
    rect(0,0,200,200,milk)
    if(s==='header'){
      ink('Pay by plate',100,58,85,158,navy)
      ink('No ticket needed',100,143,63,143,navy)
    }else{
      ink('Pay by plate',100,22,21,174,navy)
      const steps=['Enter plate','Choose time','Pay by card','Confirm']
      for(const [i,t] of steps.entries()){
        dot(22,57+36*i,12,blue)
        ink(String(i+1),22,57+36*i,16,15)
        c.textAlign='left'
        ink(t,44,57+36*i,17,145,navy)
        c.textAlign='center'
        rect(44,73+36*i,142,1,'#a09986')
      }
    }
    film()
  }else{
    rect(0,0,200,200,navy)
    film()
    c.scale(8,1)
    ink('Area ID',12.5,14,6,23)
    for(let i=0;i<s.length;i++)ink(s[i],12.5,37+i*28.4,30,21)
  }
}
