// Elapsed time is measured in simulated seconds. Rendering never advances a sale.
function simulation(catalog,random=Math.random){
 const products=catalog.map(([name,category,price,stock],i)=>({name,category,price,stock,code:'BAR-'+(1001+i)}))
 const index=createIndex(products)
 const lines={Express:[],Regular:[]}
 const registers=Array.from({length:4},(_,i)=>({number:i+1,lane:i<2?'Express':'Regular',sales:0,total:0,current:null}))
 const names=['Zara','Omar','Amna','Bilal','Iqra','Ahmed','Hina','Faraz','Sara','Ali','Noor','Usman','Aisha','Hassan','Fatima','Saad']
 const events=[], receipts=[], departing=[]
 let time=0, arrivals=0, refills=0, nextArrival=0, shopper=null, delivery=null, version=0
 const pick=n=>Math.floor(random()*n)
 function log(type,text){
  version++
  events.unshift({time,type,text})
  if(events.length>12) events.pop()
 }
 function arrive(){
  const id=101+arrivals++
  const basket=[]
  const choices=index.range(0,Infinity)
  const size=2+pick(5)
  for(let j=0;j<size;j++){
   const p=choices.splice(pick(choices.length),1)[0]
   basket.push({code:p.code,qty:1+pick(4)})
  }
  const count=basket.reduce((sum,item)=>sum+item.qty,0)
  const lane=count<=10?'Express':'Regular'
  shopper={id,name:names[(id-101)%names.length],basket,count,lane,scans:[],subtotal:0,walk:0}
  lines[lane].push(shopper)
  log('Arrival',shopper.name+' #'+id+' · '+count+' items → '+lane)
  nextArrival=time+5+pick(3)
 }
 function refill(p){
  p.stock+=24
  refills++
  index.rebuild()
  log('Restock',p.name+' · +24 units → '+p.stock)
 }
 function phase(c,stage,duration){
  c.stage=stage
  c.duration=duration
  c.start=time
  c.end=time+duration
  version++
 }
 function nextScan(c){
  if(c.scans.length===c.basket.length) return phase(c,'Payment',3)
  c.duplicate=c.id%7===0&&c.scans.length===1&&!c.corrected
  c.item=c.basket[c.duplicate?0:c.scans.length]
  phase(c,'Scanning',3.4)
 }
 function advance(r){
  const c=r.current
  if(!c){
   const queue=lines[r.lane]
   if(queue[0]?.walk===1){
    const next=r.current=queue.shift()
    next.number=r.number
    phase(next,'Approaching',2.4)
    log('Checkout',next.name+' #'+next.id+' → Register '+r.number)
   }
   return
  }
  if(time<c.end)return
  switch(c.stage){
   case 'Approaching': return nextScan(c)
   case 'Scanning':{
    const p=index.byCode.get(c.item.code)
    c.scans.push(c.item)
    c.subtotal+=p.price*c.item.qty
    log('Scan','R'+r.number+' · '+c.item.qty+' × '+p.name)
    if(c.duplicate)return phase(c,'Void',1.8)
    return nextScan(c)
   }
   case 'Void':{
    const item=c.scans.pop()
    c.subtotal-=index.byCode.get(item.code).price*item.qty
    c.corrected=true
    log('Void','R'+r.number+' · duplicate removed')
    return nextScan(c)
   }
   case 'Payment':{
    for(const item of c.scans){
     const p=index.byCode.get(item.code)
     if(p.stock<item.qty)refill(p)
     p.stock-=item.qty
     if(p.stock<=10)log('Low stock',p.name+' · '+p.stock+' left')
    }
    index.rebuild()
    r.total+=c.subtotal
    r.sales++
    receipts.unshift({customer:c,number:r.number,time})
    if(receipts.length>12)receipts.pop()
    log('Paid',c.name+' #'+c.id+' · '+money(c.subtotal)+' · R'+r.number)
    return phase(c,'Paid',2)
   }
   case 'Paid':
    phase(c,'Leaving',4.6)
    departing.push(c)
    r.current=null
  }
 }
 function update(dt){
  time+=dt
  if(delivery&&time>=delivery.end){
   refill(delivery.product)
   delivery=null
  }
  if(!delivery&&index.heap[0].stock<=10){
   delivery={product:index.heap[0],start:time,end:time+15}
   version++
  }
  for(let i=departing.length-1;i>=0;i--)if(time>=departing[i].end)departing.splice(i,1)
  for(const q of Object.values(lines)){
   q.forEach((c,i)=>{c.walk=Math.min(1-i*.30,c.walk+dt/6)})
  }
  for(const r of registers)advance(r)
  if(time>=nextArrival&&lines.Regular.length<3&&lines.Express.length<3)arrive()
 }
 function step(seconds=1/60){
  // Short substeps keep event ordering independent of playback speed.
  while(seconds>0){
   const dt=Math.min(seconds,1/30)
   update(dt)
   seconds-=dt
  }
 }
 update(0)
 return {lines,registers,events,receipts,products,index,departing,step,get time(){return time},get nextArrival(){return nextArrival},get delivery(){return delivery},get version(){return version},get shopper(){return shopper},get arrivals(){return arrivals},get refills(){return refills}}
}
