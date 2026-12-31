const $ = selector => document.querySelector(selector)
const paths = {
 play:'M7 4L20 12L7 20Z',
 box:'M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22M8 5L17 9',
 book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
 moon:'M21 13A9 9 0 1 1 11 3A7 7 0 0 0 21 13Z',
 sun:'M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 arrow:'M3 12h17m-7-7 7 7-7 7',
 users:'M13 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0M2 21v-2q0-5 7-5t7 5v2M16 4a4 4 0 0 1 0 8m2 3q4 1 4 6',
 person:'M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M4 21q0-7 8-7t8 7',
 cap:'M1 9l11-6 11 6-11 6ZM5 12v5q7 6 14 0v-5M22 10v7',
 calendar:'M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18',
 layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5'
}
const icon = key => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`
document.querySelectorAll('i').forEach(i => i.innerHTML = icon(i.dataset.icon))

function productArt(p){
 const i=Number(p.code.slice(4))-1001
 if(!Number.isInteger(i)||i<0||i>=10)return icon('box')
 return `<div aria-hidden="true" class="pack" style="background-position:${(i%5)*25}% ${i<5?0:100}%"></div>`
}
const seed = [
 ['Whole Milk 1L','Dairy',350,18],['Sourdough Bread','Bakery',425,7],
 ['Organic Eggs 12pk','Dairy',599,12],['Basmati Rice 2kg','Grains',850,25],
 ['Olive Oil 500ml','Pantry',1299,4],['Arabica Coffee 250g','Beverages',1549,10],
 ['Fresh Apples 1kg','Produce',499,30],['Cheddar Cheese','Dairy',675,14],
 ['Sparkling Water 6pk','Beverages',525,20],['Laundry Detergent','Household',1899,9]
]
const state = {
 products:seed.map(([name,category,price,stock],i)=>({name,category,price,stock,code:'BAR-'+(1001+i)})),
 Regular:[{id:101,name:'Alice',count:16},{id:102,name:'Bob',count:24}],
 Express:[{id:103,name:'Charlie',count:4},{id:104,name:'Diana',count:8}],
 next:105, sale:null, registers:Array.from({length:4},()=>({sales:0,total:0}))
}
const key = 'freshcart-v1'
try { Object.assign(state,JSON.parse(localStorage.getItem(key))) } catch {}
const money = cents => '$'+(cents/100).toFixed(2)
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const dialog = $('dialog')
const screenView = $('#screen')
let timer
function notify(message){
 clearTimeout(timer)
 $('#toast').textContent = message
 timer = setTimeout(()=>$('#toast').textContent='',3500)
}
function save(){
 try {localStorage.setItem(key,JSON.stringify(state))}
 catch {notify('Storage unavailable. Changes will last until reload.')}
}

// Rebuild the three indexes from shared product records after a stock change.
function createIndex(products){
const byCode = new Map()
const heap = []
let root
function rebuild(){
 root = null
 heap.length = 0
 byCode.clear()
 for(const p of products){
  byCode.set(p.code,p)
  const node = {p}
  if(!root) root=node
  else {
   let cursor=root
   while(true){
    const dir=(p.price-cursor.p.price || p.code.localeCompare(cursor.p.code))<0?'left':'right'
    if(!cursor[dir]){cursor[dir]=node;break}
    cursor=cursor[dir]
   }
  }
  let i=heap.length
  while(i>0){
   const parent=Math.floor((i-1)/2)
   if(heap[parent].stock<=p.stock) break
   heap[i]=heap[parent]
   i=parent
  }
  heap[i]=p
 }
}
function range(min,max,node=root,result=[]){
 if(!node) return result
 const {p,left,right}=node
 if(left && p.price>=min) range(min,max,left,result)
 if(p.price>=min && p.price<=max) result.push(p)
 if(right && p.price<=max) range(min,max,right,result)
 return result
}
rebuild()
return {byCode,heap,range,rebuild}
}
const {byCode,heap,range,rebuild:indexProducts}=createIndex(state.products)
function modal(title,html){
 dialog.innerHTML=`<h2 id="title">${title}<button class="close" aria-label="Close" data-act="close">×</button></h2>${html}`
 dialog.showModal()
}
function guide(){
 const concepts=[
 ['Queue','Customers are served in arrival order within each lane.'],
 ['Stack','Void removes the last item scanned.'],
 ['Hash table','Each barcode points to one product.'],
 ['Binary search tree','Inventory lists products by price and supports price ranges.'],
 ['Min-heap','The product with the fewest units appears first in the stock alert.'],
 ['Array','Each register has its own slot for sales and revenue.']]
 modal('Project Guide',`<div class="manual">
 <details><summary>Live simulation</summary><p>Open Live simulation to run a separate store automatically. Baskets with up to 10 units join Express. Larger baskets join Regular. Each lane feeds two registers in arrival order.</p><p>Watch barcode scans, occasional duplicate corrections and payments. Low stock triggers a delivery of 24 units per product, starting with the lowest stock. Pause, change speed or restart at any time. Leaving pauses the simulation until you return. Reloading starts a new run.</p></details>
 <h3>Make your first sale</h3>
 <ol><li><b>Add a customer</b><small>Enter a name and item count. Express accepts up to 10 items.</small></li>
 <li><b>Serve a lane</b><small>Choose a register and select Serve next.</small></li>
 <li><b>Scan products</b><small>Pick a product and quantity. Its barcode fills in automatically. Select Scan item for each entry.</small></li>
 <li><b>Finish checkout</b><small>Print the receipt or close it. Stock and register totals update when the sale is complete.</small></li></ol>
 <details><summary>Inventory and stock</summary><p>Search by name or barcode. Open Filters for price and stock limits. Low stock shows products with 10 units or fewer. Select Restock to add units.</p><p>New products receive a permanent barcode automatically.</p></details>
 <details><summary>Reading analytics</summary><p>Revenue and average sale include completed transactions only. The bars compare each register with the highest revenue.</p></details>
 <details><summary>Six data structures</summary>${concepts.map(([name,text])=>`<p><b>${name}</b><small>${text}</small></p>`).join('')}</details>
 <small>Progress is saved in this browser. Use the institute logo to return to the cover.</small>
 <div class="row" style="gap:.75rem;flex-wrap:wrap">
 <a class="btn" href="downloads/FreshCartApp.java" download>Download Java source ↓</a>
 <button type="button" data-act="reset">Reset manual store</button>
 </div></div>`)
}
const heading=(art,title,subtitle,action='')=>`<div class="pagehead"><div><h1>${title}</h1><small>${subtitle}</small></div>${action}</div>`
function nextCode(){
 let n=1001+state.products.length
 while(byCode.has('BAR-'+n)) n++
 return 'BAR-'+n
}
const field=(label,name,attrs='')=>`<label>${label}<input name="${name}" maxlength="70" required ${attrs}></label>`
const number=(label,name,min=1)=>field(label,name,`type="number" min="${min}" max="999999" value="${min}"`)
const button=(label,action,extra='')=>`<button type="button" data-act="${action}" ${extra}>${label}</button>`
const submit=label=>`<div class="error" role="alert"></div><button class="btn">${label}</button>`
const panel=(title,body)=>`<section class="panel"><h2>${title}</h2>${body}</section>`
const customer=c=>`#${c.id} · ${esc(c.name)}<small>${c.count} items</small>`
function cashier(){
 if(state.sale) return checkout()
 const lanes=['Regular','Express'].map(lane=>{
  const queue=state[lane]
  return panel(lane+' lane <span class="pill">'+queue.length+' waiting</span>',
   `<small>${lane==='Express'?'Up to 10 items':'Any item count'}</small>`+
   (queue.map((c,i)=>`<div class="line row"><strong>${customer(c)}</strong>${i?'':'<span class="pill">Next</span>'}</div>`).join('')||'<div class="empty">'+icon('users')+'No customers waiting</div>')+
   button('Serve next '+icon('arrow'),lane,'class="btn" '+(!queue.length?'disabled':'')))
 }).join('')
 return heading('till','Cashier','Manage customers and start a checkout.',
 `<label>Checkout register<select id="register">${state.registers.map((_,i)=>`<option value="${i}" ${state.register===i?'selected':''}>Register #${i+1}</option>`).join('')}</select></label>`)+
 `<div class="lanes">${panel('Add customer',`<form id="enqueue">
 ${field('Customer name','name','placeholder="Enter name"')}${number('Item count','count')}
 <label>Lane<select name="lane"><option>Regular</option><option>Express</option></select></label>
 ${submit('+ Add to queue')}</form>`)}${lanes}</div>`
}
const available=p=>p.stock-state.sale.lines.reduce((n,line)=>n+(line.code===p.code?line.qty:0),0)
const total=sale=>sale.lines.reduce((n,l)=>n+byCode.get(l.code).price*l.qty,0)
function receipt(sale){
 return `<strong>${customer(sale.customer)}</strong><p>Register #${sale.register+1} · ${sale.lane} lane</p>`+
 (sale.lines.map(l=>{
  const p=byCode.get(l.code)
  return `<div class="line row">${productArt(p)}<strong>${esc(p.name)}<small>${l.qty} × ${money(p.price)}</small></strong>${money(p.price*l.qty)}</div>`
 }).join('')||'<p>No items scanned</p>')+
 `<h3>Total · ${money(total(sale))}</h3>`
}
function checkout(){
 const disabled=state.sale.lines.length?'':'disabled'
 return heading('bag','Checkout','Register #'+(state.sale.register+1)+' · '+state.sale.lane+' lane')+
 '<div class="cards">'+panel('Scan items',`<form id="scan">
 <label>Product<select id="picker" required><option value="">Select a product</option>${state.products.map((p,i)=>`<option value="${i}" ${available(p)?'':'disabled'}>${esc(p.name)} · ${money(p.price)} · ${available(p)} left</option>`).join('')}</select></label>
 <div class="preview" aria-live="polite"></div>
 ${number('Quantity','qty')}${submit('Scan item')}</form>`)+
 panel('Current receipt',receipt(state.sale)+`<div class="stack">${button('Void last item','void',disabled)}${button('Finish checkout','finish','class="btn" '+disabled)}${button('Cancel transaction','cancel')}</div>`)+'</div>'
}
function preview(){
 const p=state.products[$('#picker').value]
 $('.preview').innerHTML=p?productArt(p)+`<div><strong>${esc(p.name)}</strong><small>${money(p.price)} · ${available(p)} available</small><small>Barcode · <code>${esc(p.code)}</code></small></div>`:icon('box')+'<small>Select a product to see its fixed barcode.</small>'
}
function inventory(){
 return heading('box','Inventory','Manage products and stock levels.',button('+ Add product','add','class="btn"'))+
 `<form id="filters" class="panel"><div class="tools">
 <input name="query" type="search" aria-label="Search inventory" placeholder="Search by name or barcode">
 <select name="category" aria-label="Category"><option value="">All categories</option>${[...new Set(state.products.map(p=>p.category))].sort().map(c=>'<option>'+esc(c)+'</option>').join('')}</select>
 ${button('Low stock','low')}${button('Filters','more','aria-expanded="false"')}${button('Clear','clear')}</div>
 <div id="advanced" hidden>
 <label>Min price ($)<input name="min" type="number" step=".01" min="0"></label>
 <label>Max price ($)<input name="max" type="number" step=".01" min="0"></label>
 <label>Stock at or below<input name="stock" type="number" min="0"></label></div></form>
 <div id="results" aria-live="polite"></div><div id="products"></div>`
}
function filter(){
 const form=$('#filters')
 const {query,stock,min,max,category}=Object.fromEntries(new FormData(form))
 const q=query.trim().toUpperCase()
 const exact=byCode.get(q)
 let list=range(Math.round(min*100),max?Math.round(max*100):Infinity)
 .filter(p=>(!category||p.category===category)&&(exact?p===exact:p.code.includes(q)||p.name.toUpperCase().includes(q)))
 if(stock!=='') list=list.filter(p=>p.stock<=+stock).sort((a,b)=>a.stock-b.stock)
 $('[data-act=low]').setAttribute('aria-pressed',stock==='10')
 const invalid=!form.checkValidity()||(max!==''&&+min>+max)
 $('#results').innerHTML=invalid?'Check the stock and price range.':`<strong>${list.length} products</strong><small>Lowest stock overall · ${esc(heap[0].name)} (${heap[0].stock} left)</small>`
 $('#products').innerHTML=invalid?'':list.map(p=>`<article class="panel product">
 <div class="photo">${productArt(p)}<span class="pill ${p.stock<=10?'warn':''}">${p.stock?p.stock+' left':'Sold out'}</span></div>
 <small>${esc(p.category)}</small><h3>${esc(p.name)}</h3><code>${esc(p.code)}</code>
 <div class="row"><strong>${money(p.price)}</strong>${button('Restock','restock','data-id="'+state.products.indexOf(p)+'"')}</div></article>`).join('')||'No matching products'
}
function analytics(){
 const revenue=state.registers.map(r=>r.total)
 const best=Math.max(...revenue)
 const count=state.registers.reduce((n,r)=>n+r.sales,0)
 const gross=revenue.reduce((a,b)=>a+b,0)
 const metrics=[['Total revenue',money(gross)],['Transactions',count],['Average sale',money(count?Math.round(gross/count):0)]]
 return heading('chart','Sales overview','Completed checkouts across all four registers.')+
 '<div class="metrics">'+metrics.map(([title,value])=>`<div class="panel"><small>${title}</small><strong>${value}</strong></div>`).join('')+'</div>'+
 panel('Revenue by register',(!count?'<p class="notice">Complete a checkout to see sales here.</p>':'')+
 state.registers.map((r,i)=>`<div class="bar"><b>Register #${i+1}</b><small>${r.sales} sale${r.sales===1?'':'s'}</small><progress aria-label="Register ${i+1} revenue" max="${best||1}" value="${r.total}"></progress><strong>${money(r.total)}</strong>${best&&r.total===best?'<span class="pill">Top</span>':''}</div>`).join(''))
}
const pages={'#live':live,'#cashier':cashier,'#inventory':inventory,'#analytics':analytics}
function render(){
 cancelAnimationFrame(animationFrame)
 const page=pages[location.hash]
 $('#cover').hidden=!!page
 $('#system').hidden=!page
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash===location.hash))
 screenView.innerHTML=page?page():''
 if(page===live) mountLive()
 if(page===inventory) filter()
 if($('#picker')) preview()
}
function theme(){
 document.documentElement.classList.toggle('dark',!!state.dark)
 $('.theme').innerHTML=icon(state.dark?'sun':'moon')
}
theme()
render()
window.addEventListener('hashchange',()=>{dialog.close();render();window.scrollTo(0,0)})
document.addEventListener('input',e=>{
 if(e.target.closest('#filters'))filter()
 if(e.target.id==='picker') preview()
 if(e.target.id==='register'){state.register=+e.target.value;save()}
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!b) return
 const action=b.dataset.act
 switch(action){
 case 'theme':state.dark=!state.dark;theme();save();return
 case 'guide':return guide()
 case 'close':return dialog.close()
 case 'more':{
  const advanced=$('#advanced')
  advanced.hidden=!advanced.hidden
  b.setAttribute('aria-expanded',String(!advanced.hidden))
  return
 }
 case 'low':{
  const stock=$('#filters').elements.stock
  stock.value=stock.value==='10'?'':10
  return filter()
 }
 case 'clear':$('#filters').reset();return filter()
 case 'add':return modal('Add product',`<form id="create"><div class="notice">Assigned barcode · ${nextCode()}</div>${field('Product name','name')}${field('Category','category')}${field('Price ($)','price','type="number" min=".01" step=".01" max="999999"')}${number('Initial stock','stock',0)}${submit('Add product')}</form>`)
 case 'restock':return modal('Restock product',`<form id="restock" data-id="${b.dataset.id}">${esc(state.products[b.dataset.id].name)}${number('Units to add','qty')}${submit('Restock')}</form>`)
 case 'Regular':case 'Express':
  state.sale={customer:state[action].shift(),register:+$('#register').value,lane:action,lines:[]}
  break
 case 'void':state.sale.lines.pop();break
 case 'cancel':return modal('Cancel transaction?',`<p>The customer will leave the queue. Stock will stay unchanged.</p>${button('Confirm cancellation','discard')}`)
 case 'discard':dialog.close();state.sale=null;break
 case 'finish':{
  const sale=state.sale
  for(const line of sale.lines) byCode.get(line.code).stock-=line.qty
  const register=state.registers[sale.register]
  register.sales++
  register.total+=total(sale)
  state.sale=null
  indexProducts()
  modal('FreshCart · Paid',receipt(sale)+button('Print receipt','print','class="btn"')+
   (heap[0].stock<=10?`<p class="notice">Low stock · ${esc(heap[0].name)} (${heap[0].stock} left)</p>`:''))
  break
 }
 case 'print':return window.print()
 case 'reset':return modal('Reset manual store?',`<p>This clears saved manual transactions, queues and stock changes.</p>${button('Reset manual store','confirmReset')}`)
 case 'confirmReset':localStorage.removeItem(key);location.hash='#home';location.reload();return
 }
 save()
 render()
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target
 if(form.id==='filters') return filter()
 const data=Object.fromEntries(new FormData(form))
 const error=message=>form.querySelector('.error').textContent=message
 for(const k in data){
  data[k]=data[k].trim()
  if(!data[k])return error('Please complete all fields.')
 }

 const register=$('#register')?.value
 switch(form.id){
 case 'enqueue':
  if(data.lane==='Express'&&data.count>10)return error('Express allows up to 10 items. Choose Regular to continue.')
  state[data.lane].push({name:data.name,count:+data.count,id:state.next++})
  break
 case 'scan':{
  const p=state.products[$('#picker').value]
  if(!p)return error('Choose a product.')
  if(available(p)<data.qty)return error('Only '+available(p)+' units available.')
  state.sale.lines.push({code:p.code,qty:+data.qty})
  break
 }
 case 'create':
  const code=nextCode()
  state.products.push({code,name:data.name,category:data.category,price:Math.round(data.price*100),stock:+data.stock})
  break
 case 'restock':state.products[form.dataset.id].stock+=+data.qty;break
 }
 dialog.close()
 save()
 if($('#filters')){
  indexProducts()
  if(form.id==='create')render()
  filter()
  notify(form.id==='create'?'Product added':'Stock updated')
 } else {
  render()
  if(register)$('#register').value=register
  if(form.id==='scan')$('#picker').focus()
 }
})
