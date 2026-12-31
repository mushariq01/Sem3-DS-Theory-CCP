let demo,animationFrame,paused=false,speed=1,view
function live(){
 if(!demo)demo=simulation(seed)
 return `<div class="pagehead"><div><h1>Live simulation</h1></div>
 <div class="controls"><b id="status"></b>
 <select aria-label="Simulation speed" id="speed">${[.5,1,2,4].map(n=>`<option value="${n}" ${n===speed?'selected':''}>${n}×</option>`).join('')}</select>
 <button id="pause"></button><button id="restart">Restart</button></div></div>
 <div id="board">
 <div class="stage"><div class="scene">
 <div class="clockbar"><div><b>Store floor</b> <time id="elapsed"></time></div><div>Next arrival <b id="due"></b></div></div>
 <div id="floor"></div>
 <div class="dispatch"><div class="spread"><strong id="delivery"></strong><b id="eta"></b></div>
 <div class="route"><div id="van"><svg viewBox="0 0 60 32" aria-hidden="true"><rect width="36" y="1" height="24" rx="3" fill="#0a8068"/><path d="M38 7h11l9 11v7H38" fill="#bf8332"/><path d="M41 10h7l5 7H41" fill="#dcf5fa"/><circle cx="12" cy="26" r="6" fill="#344758"/><circle cx="46" cy="26" r="6" fill="#344758"/><path d="M8 13h17m-6-6 6 6-6 6" fill="none" stroke="white" stroke-width="2"/></svg></div></div></div></div>
 <aside class="panel monitor"><h2>Checkout</h2>${demo.registers.map(r=>`<div class="desk"><div class="spread"><b>Register 0${r.number}</b><small></small></div><div class="readout"></div><div class="track"><div></div></div><div class="spread"><small class="lifetime"></small><b class="amount"></b></div></div>`).join('')}</aside></div>
 <div class="totals panel">${['Arrivals','Paid sales','Revenue','Restocks'].map(label=>`<div><small>${label}</small><b></b></div>`).join('')}</div>
 <div class="reports">
 ${panel('Activity','<div id="feed"></div>')}
 ${panel('Stock levels',demo.products.map(p=>`<div class="entry">${p.name}<b class="units"></b></div>`).join(''))}
 ${panel('Latest receipt','<div id="latest"><small>Awaiting the first payment</small></div>')}
 </div></div>`
}
const clamp=n=>Math.max(0,Math.min(1,n))
const smooth=n=>clamp(n)**2*(3-2*clamp(n))
function clockText(seconds){
 return [Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':')
}
function put(el,text){
 if(el.textContent!==String(text))el.textContent=text
}
function buildScene(){
 const compact=$('#floor').clientWidth<660
 $('#floor').innerHTML=floorArt(compact)
 const tills=demo.registers.map((r,i)=>{
  const group=$('#till'+i),desk=document.querySelectorAll('.desk')[i]
  return {arm:group.querySelector('.arm'),parcel:group.querySelector('.parcel'),beam:group.querySelector('.beam'),slip:group.querySelector('.slip'),status:group.querySelector('.till-status'),progress:desk.querySelector('.track div'),state:desk.querySelector('small'),detail:desk.querySelector('.readout'),amount:desk.querySelector('.amount'),lifetime:desk.querySelector('.lifetime')}
 })
 view={compact,tills,actors:new Map(),version:-1,receipt:null,activity:null,doors:[$('#doorA'),$('#doorB')]}
}
function mountLive(){
 $('#pause').onclick=()=>{paused=!paused;play()}
 $('#restart').onclick=()=>{
  demo=simulation(seed)
  paused=false
  $('#feed').replaceChildren()
  $('#latest').innerHTML='<small>Awaiting the first payment</small>'
  buildScene()
  play()
 }
 $('#speed').onchange=e=>{speed=Number(e.target.value)}
 buildScene()
 play()
}
window.addEventListener('resize',()=>{
 if($('#floor')&&view&&view.compact!==($('#floor').clientWidth<660)){buildScene();paint()}
})
function play(){
 cancelAnimationFrame(animationFrame)
 put($('#status'),paused?'Paused':'Live')
 $('#status').className=paused?'':'running'
 put($('#pause'),paused?'Resume':'Pause')
 paint()
 let previous=performance.now()
 function frame(now){
  if(paused||location.hash!=='#live')return
  const elapsed=Math.min(.1,(now-previous)/1000)
  previous=now
  if(!document.hidden){
   demo.step(elapsed*speed)
   paint()
  }
  animationFrame=requestAnimationFrame(frame)
 }
 if(!paused)animationFrame=requestAnimationFrame(frame)
}
function actor(c,queueIndex){
 const small=view.compact
 const front=small?166:466, stop=small?277:637
 const lane=laneY(c.lane==='Express'?0:1,small)
 const row=tillY(c.number-1,small)
 let x=stop,y=row,moving=false
 const progress=clamp((demo.time-c.start)/c.duration)
 if(queueIndex!==undefined){
  x=small?-53+219*c.walk:8+(front-8)*c.walk
  y=small?lane:362+(lane-362)*smooth((c.walk-.05)/.32)
  moving=c.walk<1-.30*queueIndex
 }else if(c.stage==='Approaching'){
  x=front+(stop-front)*progress
  y=lane+(row-lane)*smooth(progress)
  moving=true
 }else if(c.stage==='Leaving'){
  x=stop+((small?600:1140)-stop)*progress
  y=row+20*Math.sin(progress*Math.PI)
  moving=true
 }
 if(!view.actors.has(c.id))view.actors.set(c.id,shopperArt(c))
 const a=view.actors.get(c.id)
 a.active=true
 const stride=moving?Math.sin((demo.time+c.id)*9):0
 const size=small?.64+.15*smooth((x-166)/100):.92
 a.node.setAttribute('transform',`translate(${x} ${y}) scale(${size})`)
 const packed=c.stage==='Paid'||c.stage==='Leaving'
 if(a.isPacked!==packed){
  a.isPacked=packed
  a.packed.style.display=packed?'':'none'
  a.goods.style.display=packed?'none':''
 }
 a.legs.forEach((leg,i)=>leg.setAttribute('transform',`rotate(${(i?1:-1)*stride*23} 0 -33)`))
 a.body.setAttribute('transform',`translate(0 ${-Math.abs(stride)*2})`)
}
function animateRegister(r,i){
 const c=r.current,v=view.tills[i]
 const scan=c?.stage==='Scanning'||c?.stage==='Void'
 const t=c?clamp((demo.time-c.start)/c.duration):0
 const s=c?.stage==='Void'?1-t:t
 const paid=c?.stage==='Paid'
 const remaining=c?Math.ceil(c.end-demo.time):0
 put(v.status,c?c.stage+' · '+remaining+'s':'Available')
 put(v.state,c?c.name+' · '+remaining+'s':'Idle')
 v.progress.style.transform='scaleX('+t+')'
 if(c)actor(c)
 if(scan){
  v.parcel.setAttribute('transform','translate('+(28+s*106)+' 0)')
  v.arm.setAttribute('transform',`rotate(${Math.sin(s*Math.PI)*32} -15 -14)`)
 }
 v.beam.style.opacity=scan&&s>.60&&s<.84?'1':'0'
 if(paid)v.slip.setAttribute('transform','translate(0 '+(-33*smooth(t*2))+')')
 if(view.version===demo.version)return
 v.parcel.style.display=scan?'':'none'
 v.slip.style.display=paid?'':'none'
 if(!scan)v.arm.removeAttribute('transform')
 const p=scan&&demo.index.byCode.get(c.item.code)
 if(p&&v.code!==p.code){
  v.parcel.innerHTML=beltProduct(p)
  v.code=p.code
 }
 const message=!c?'Waiting for customer':scan?(c.stage==='Void'?'Void duplicate':c.item.qty+' × '+p.name):paid?'Receipt issued':c.stage==='Payment'?'Processing payment':'Approaching counter'
 put(v.detail,message)
 put(v.amount,money(c?.subtotal||0))
 put(v.lifetime,r.sales+(r.sales===1?' sale · ':' sales · ')+money(r.total))
}
function updateReports(){
 const sales=demo.registers.reduce((n,r)=>n+r.sales,0)
 const gross=demo.registers.reduce((n,r)=>n+r.total,0)
 const stats=[demo.arrivals,sales,money(gross),demo.refills]
 document.querySelectorAll('.totals b').forEach((el,i)=>put(el,stats[i]))
 document.querySelectorAll('.units').forEach((el,i)=>{
  put(el,demo.products[i].stock)
  el.classList.toggle('alert',demo.products[i].stock<=10)
 })
 const feed=$('#feed')
 const end=demo.events.indexOf(view.activity)
 const added=demo.events.slice(0,end===-1?10:end)
 for(const event of added.reverse()){
  const el=document.createElement('div')
  el.className='event'
  el.innerHTML=`<time>${clockText(event.time)}</time> <b>${event.type}</b> ${event.text}`
  feed.prepend(el)
 }
 while(feed.children.length>10)feed.lastChild.remove()
 view.activity=demo.events[0]
 const sale=demo.receipts[0]
 if(sale&&sale!==view.receipt){
  view.receipt=sale
  const c=sale.customer
  $('#latest').innerHTML=`<div class="spread"><strong>${c.name} #${c.id}</strong><small>Register 0${sale.number}</small></div>
  ${c.scans.map(l=>{const p=demo.index.byCode.get(l.code);return `<div class="entry">${l.qty} × ${p.name}<b>${money(p.price*l.qty)}</b></div>`}).join('')}
  <div class="spread"><strong>Paid</strong><strong>${money(c.subtotal)}</strong></div>
  <hr><small>Average sale</small><b>${money(Math.round(gross/sales))}</b>`
 }
}
function paint(){
 put($('#elapsed'),clockText(demo.time))
 const due=demo.nextArrival-demo.time
 if(!view.compact){
  const open=Math.max(smooth(1-due),1-smooth((demo.shopper.walk-.10)/.11))
  view.doors.forEach((door,i)=>door.setAttribute('transform','translate(0 '+(i?1:-1)*open*42+')'))
 }
 put($('#due'),due>0?due.toFixed(1)+'s':'Queue full')
 const d=demo.delivery
 put($('#delivery'),d?'Restocking · '+d.product.name:'Stock levels healthy')
 put($('#eta'),d?Math.ceil(d.end-demo.time)+'s':'On standby')
 $('#van').style.transform='translateX('+(d?100*clamp((demo.time-d.start)/15):0)+'%)'
 for(const a of view.actors.values())a.active=false
 for(const q of Object.values(demo.lines))q.forEach(actor)
 demo.registers.forEach(animateRegister)
 for(const c of demo.departing)actor(c)
 for(const [id,a] of view.actors)if(!a.active){a.node.remove();view.actors.delete(id)}
 if(view.version!==demo.version){
  updateReports()
  view.version=demo.version
 }
}
