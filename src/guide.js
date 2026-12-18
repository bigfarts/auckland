// Share the HUD controls with the menu. Touch devices can tuck the audio
// and fullscreen buttons away without losing the underlying actions.
export function guideMenu(dialog,navigation,audio,fullscreen){
  const byId=id=>document.getElementById(id)
  const tabs=[...dialog.querySelectorAll('[role=tab]')]
  const sync=()=>{
    byId('showMini').checked=!byId('miniFrame').hidden
    byId('playSound').checked=byId('sound').getAttribute('aria-pressed')==='true'
    byId('showFull').checked=!!document.fullscreenElement
    byId('fullRow').hidden=!document.fullscreenEnabled
  }
  function select(active,focus=true){
    for(const tab of tabs){
      const on=tab===active
      tab.tabIndex=on?0:-1
      tab.setAttribute('aria-selected',String(on))
      byId(tab.getAttribute('aria-controls')).hidden=!on
    }
    sync()
    dialog.scrollTop=0
    if(focus)active.focus({preventScroll:true})
  }
  for(const tab of tabs){
    tab.addEventListener('click',()=>select(tab))
    tab.addEventListener('keydown',event=>{
      const at=tabs.indexOf(tab)
      const target={ArrowLeft:at-1,ArrowRight:at+1,Home:0,End:tabs.length-1}[event.key]
      if(target===undefined)return
      event.preventDefault()
      select(tabs[(target+tabs.length)%tabs.length])
    })
  }
  byId('showMini').onchange=()=>{navigation.toggle();sync()}
  byId('playSound').onchange=()=>{audio.toggle();sync()}
  byId('showFull').onchange=()=>{fullscreen();sync()}
  document.addEventListener('fullscreenchange',sync)
  return (shortcuts=false)=>{
    select(shortcuts?tabs[1]:tabs[0],false)
    dialog.showModal()
    tabs[shortcuts?1:0].focus({preventScroll:true})
    dialog.scrollTop=0
  }
}
