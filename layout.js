// Keep a single, unchanged storage origin. The inner viewport uses the same responsive
// layout and pointer mapping as a physical screen, including the fishing and 3D canvases.
function setGameLayout(){
 const child=window!==window.top&&new URLSearchParams(location.search).has('valleyFrame')
 const modes=['portrait','landscape']
 let mode='auto'
 try{mode=localStorage.getItem('valley.layout')}catch{}
 if(!modes.includes(mode))mode='auto'
 window.valleyLayout=mode
 window.valleyFramed=child
 if(child||mode==='auto'||window!==window.top)return true
 const frame=document.createElement('iframe')
 frame.title='孢绒绒风铃谷'
 frame.allow='fullscreen; autoplay'
 const url=new URL(location.href)
 url.searchParams.set('valleyFrame','1')
 frame.src=url.href
 document.body.replaceChildren(frame)
 document.body.style.cssText='margin:0;background:radial-gradient(ellipse at center,#69936a,#253e36);overflow:hidden'
 function resize(){
  const vertical=mode==='portrait',ratio=vertical?9/16:16/9
  const rotate=!vertical&&innerWidth<innerHeight&&innerWidth<660
  const w=rotate?innerHeight:innerWidth,h=rotate?innerWidth:innerHeight
  const width=Math.max(vertical?320:568,Math.floor(Math.min(w,h*ratio))),height=Math.round(width/ratio)
  const scale=Math.min(1,w/width,h/height)
  frame.style.cssText='position:fixed;display:block;border:none;left:50%;top:50%;width:'+width+'px;height:'+height+'px;transform:translate(-50%,-50%) rotate('+(rotate?90:0)+'deg) scale('+scale+');box-shadow:0 0 4em #162a21aa'
 }
 resize()
 addEventListener('resize',resize)
 addEventListener('message',e=>{
  if(e.source===frame.contentWindow&&e.data==='valley.resize')location.reload()
 })
 return false
}
