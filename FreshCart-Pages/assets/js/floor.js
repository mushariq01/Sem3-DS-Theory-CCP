// SVG scene in store coordinates. Only moving parts receive frame updates.
const svgNS='http://www.w3.org/2000/svg'
const repeatArt=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const labelArt=(x,y,size,fill,value,anchor='middle')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="600">${value}</text>`
function floorArt(compact){
 const w=compact?540:1080,h=compact?660:575
 const shelf=repeatArt(compact?5:10,i=>`<g transform="translate(${i*108} 0)">
 <rect width="108" height="79" fill="#344f5e"/><rect x="4" y="6" width="100" height="67" fill="#1c3542"/>
 ${repeatArt(2,j=>`<g transform="translate(0 ${j*32})">
 ${repeatArt(9,k=>{
 const color=['#e7bd69','#c25f43','#9bb9c9','#70b19c','#efe4cf','#c58c5a'][(i+j+Math.floor(k/3))%6]
 return `<g transform="translate(${7+k*10.7} 0)"><rect x="2" y="11" width="5" height="7" rx="1" fill="${color}"/><rect y="${(i+j)%2?15:11}" width="9" height="${(i+j)%2?19:23}" rx="2" fill="${color}"/><path d="M1 20h7v7H1Z" fill="#fff" opacity=".5"/></g>`})}
 <path d="M2 35h104" stroke="#89a3a9" stroke-width="4"/><path d="M22 36h9m24 0h9m23 0h9" stroke="#fff3c9" stroke-width="3"/></g>`)}
 </g>`)
 return `<svg class="shop" viewBox="0 0 ${w} ${h}" aria-label="Store floor with arriving shoppers, queues, four staffed checkouts and an exit" role="img">
 <defs>
 <pattern id="tile" width="46" height="46" patternUnits="userSpaceOnUse"><rect width="46" height="46" fill="#ebefef"/><path d="M46 0H0V46" stroke="#d3dddd" fill="none"/></pattern>
 <linearGradient id="steel" x2="0" y2="1"><stop stop-color="#b5c7cf"/><stop offset="1" stop-color="#7d94a0"/></linearGradient>
 <linearGradient id="glass"><stop stop-color="#94c6cf"/><stop offset=".6" stop-color="#deeff0"/><stop offset="1" stop-color="#8bb7c1"/></linearGradient>
 <g id="plant"><ellipse cy="4" rx="19" ry="6" fill="#24465625"/><path d="M-13-21H13L10 3H-10Z" fill="url(#steel)"/>${repeatArt(7,i=>`<ellipse cy="-33" rx="5" ry="18" transform="rotate(${(i-3)*23} 0 -18)" fill="${['#33756a','#548e68','#28665a'][i%3]}"/>`)}</g>
 </defs>
 <rect width="100%" height="100%" fill="url(#tile)"/>
 ${shelf}<rect y="77" width="100%" height="8" fill="#112e4320"/>
 ${compact?'':`<path d="M0 273h65v182H0" fill="#bad1d7"/><rect x="7" y="275" width="45" height="170" fill="url(#glass)" stroke="#5a7581" stroke-width="5"/>
 <path d="M9 315H52M9 408H52" stroke="#48626c" stroke-width="4"/>
 <path d="M0 320h65v82H0" fill="#708993"/><path d="M18 341l18 19-18 19" fill="none" stroke="white" stroke-width="4"/>
 <rect id="doorA" x="7" y="318" width="45" height="42" fill="url(#glass)" stroke="#5a7581" stroke-width="3"/>
 <rect id="doorB" x="7" y="360" width="45" height="42" fill="url(#glass)" stroke="#5a7581" stroke-width="3"/>
 ${labelArt(48,264,14,'#385261','ENTRANCE')}
 <use href="#plant" x="40" y="212"/><use href="#plant" x="40" y="542"/>
 <path d="M994 88V574" stroke="#9eb4bd" stroke-width="2" stroke-dasharray="7 6"/>
 ${labelArt(1035,115,14,'#385261','EXIT →')}`}
 ${[0,1].map(i=>{
 const y=laneY(i,compact),x=compact?12:169,width=compact?208:348
 const color=i?'#315578':'#096957'
 return `<rect x="${x}" y="${y-84}" width="${width}" height="116" rx="12" fill="${i?'#dbe6f0':'#d0eae1'}" stroke="${color}" stroke-opacity=".24"/>
 <rect x="${x}" y="${y-150}" width="${width}" height="34" rx="6" fill="${color}"/>
 ${labelArt(x+12,y-127,compact?16:17,'white',i?'Regular':'Express','start')}
 ${labelArt(x+width-12,y-127,compact?14:15,'white',i?'11+ items':'≤ 10 items','end')}
 <path d="M${x+14} ${y+13}h${width-32}l-7 -6m7 6l-7 6" stroke="${color}" stroke-width="2" fill="none" opacity=".45"/>
 ${[0,1].map(j=>`<path d="M${x+width} ${y+13}C${x+width+47} ${y+13} ${compact?251:558} ${tillY(i*2+j,compact)+13} ${compact?324:682} ${tillY(i*2+j,compact)+13}" stroke="${color}" opacity=".35" fill="none" stroke-dasharray="6 5" stroke-width="2"/>`).join('')}`
 }).join('')}
 ${repeatArt(4,i=>tillArt(i,compact))}
 <g id="people"></g></svg>`
}
const tillY=(i,small)=>small?219+i*134:194+i*116
const laneY=(i,small)=>tillY(i*2,small)+(small?67:58)
function tillArt(i,small){
 const color=i<2?'#096957':'#315578'
 return `<g id="till${i}" transform="translate(${small?340:713} ${tillY(i,small)}) scale(${small?.86:1})">
 <ellipse cx="108" cy="-1" rx="121" ry="10" fill="#14344b21"/>
 <g transform="translate(145 -49)">
 <path d="M-22 16L-18-19Q0-34 18-19L22 16" fill="${color}"/>
 <path d="M-8-25L0-9L8-25" fill="#fff"/>
 <rect x="-5" y="-32" width="10" height="12" rx="3" fill="#b77b5c"/>
 <ellipse cy="-39" rx="13" ry="15" fill="${i%2?'#dda37d':'#c88a64'}"/>
 <path d="M-14-38Q-18-60 1-56Q18-55 14-35L8-47Q-3-42-14-44" fill="#26323d"/>
 <circle cx="-6" cy="-38" r="1.3" fill="#302e2c"/><circle cx="4" cy="-38" r="1.3" fill="#302e2c"/>
 <path d="M-4-33q3 2 6 0" stroke="#77432e" fill="none"/>
 <path class="arm" d="M-15-14l-8 19-21 1" stroke="#cf926a" stroke-width="9" fill="none" stroke-linecap="round"/>
 <rect x="7" y="-13" width="10" height="6" fill="#fff"/>
 </g>
 <rect y="-43" width="215" height="43" rx="5" fill="url(#steel)"/>
 <rect x="4" y="-35" width="207" height="31" rx="3" fill="${color}"/>
 <rect x="-4" y="-49" width="223" height="13" rx="3" fill="#425564"/>
 <rect x="1" y="-48" width="116" height="8" fill="#213141"/>
 <rect x="92" y="-50" width="24" height="10" rx="2" fill="#9fefe5"/>
 <path d="M15-71V-49" stroke="#3d5261" stroke-width="5"/><rect x="-2" y="-97" width="36" height="30" rx="5" fill="${color}"/>
 ${labelArt(16,-76,18,'white','0'+(i+1))}
 <path d="M166-71V-50" stroke="#152e40" stroke-width="6"/>
 <rect x="148" y="-83" width="41" height="26" rx="3" fill="#203748"/><rect x="151" y="-80" width="35" height="19" rx="2" fill="#9ae3ce"/>
 <path d="M156-74h22m-22 6h14" stroke="#387a76" stroke-width="2"/>
 <g class="slip"><rect x="194" y="-48" width="16" height="23" fill="white"/><path d="M197-43h10m-10 4h10m-10 4h7" stroke="#8094a0"/></g>
 <rect x="189" y="-58" width="26" height="10" rx="2" fill="#354454"/>
 <g class="parcel" transform="translate(29 0)"></g>
 <path class="beam" d="M104-49V-82" stroke="#fa4a4a" stroke-width="3"/>
 <text class="till-status" x="107" y="-14" text-anchor="middle" font-weight="600" font-size="15" fill="white"></text>
 </g>`
}
function shopperArt(c){
 const node=document.createElementNS(svgNS,'g')
 const top=['#b55240','#336b94','#896494','#b07a2f','#397665','#3f4c71'][c.id%6]
 const skin=['#cb8961','#9b6248','#efb38d','#d99c74'][c.id%4]
 node.innerHTML=`<ellipse cx="22" rx="43" ry="5" fill="#112d4125"/>
 <g class="body">
 ${repeatArt(2,i=>`<g class="leg"><path d="M0-33L1-17L-2-5" stroke="${i?'#334962':'#223549'}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M-5-7H2L10-3V0H-5Z" fill="#192f3c"/></g>`)}
 <path d="M-11-29L-10-57Q-6-67 9-60L14-30Z" fill="${top}"/>
 <rect x="-4" y="-70" width="10" height="11" rx="3" fill="${skin}"/>
 <path d="M-7-75Q-5-92 10-80L14-73L16-70L13-69Q13-59 3-63Z" fill="${skin}"/>
 <path d="M-9-63Q-19-85 1-87Q13-88 14-80L4-79L2-72L-2-73L-2-62Z" fill="#29313a"/>
 ${c.id%2?'<path d="M-6-80Q-17-85-17-70L-20-57Q-8-60-6-80" fill="#29313a"/>':''}
 <circle cx="10" cy="-74" r="1.2" fill="#2c3135"/>
 <path d="M-1-54L10-39L23-38" stroke="${skin}" stroke-width="7" fill="none" stroke-linecap="round"/>
 <path d="M-1-54L5-46" stroke="${top}" stroke-width="11" stroke-linecap="round"/>
 </g>
 <path d="M22-39H30L37-10H65" stroke="#445761" stroke-width="3" fill="none"/>
 <g class="groceries"><path d="M39-22L35-43L44-46L51-22" fill="#d7a661"/>
 <circle cx="54" cy="-34" r="8" fill="#d65339"/><path d="M52-24Q51-52 60-42Q74-49 63-24" fill="#559161"/>
 </g><g class="packed"><path d="M36-44H65L62-20H39Z" fill="#b88452"/><path d="M43-44q7-19 15 0" stroke="#966138" stroke-width="2" fill="none"/><path d="M44-37l5 4 8-8" fill="none" stroke="white" stroke-width="2"/></g>
 <path d="M31-34H70L65-17H36Z" fill="#a7bfcb" fill-opacity=".7" stroke="#516e7f" stroke-width="2"/>
 <path d="M39-33L42-18M48-33V-18M57-33L55-18M64-33L61-18M34-26H67" stroke="#617d8c" stroke-width="1.5"/>
 <circle cx="39" cy="-5" r="5" fill="#273e4b"/><circle cx="62" cy="-5" r="5" fill="#273e4b"/>
 <rect x="-27" y="-117" width="100" height="24" rx="6" fill="#102b40"/>
 ${labelArt(23,-100,14,'white',c.name+' · '+c.count)}
 `
 $('#people').append(node)
 return {node,legs:node.querySelectorAll('.leg'),body:node.querySelector('.body'),packed:node.querySelector('.packed'),goods:node.querySelector('.groceries')}
}

function beltProduct(p){
 const bottle=(body,cap)=>`<path d="M-4-78H4V-71L9-65V-49H-9V-65L-4-71Z" fill="${body}" stroke="#58707d"/><rect x="-5" y="-81" width="10" height="5" rx="1" fill="${cap}"/><rect x="-7" y="-63" width="14" height="9" fill="${cap}"/>`
 const bag=color=>`<path d="M-11-76H11L9-70L13-49H-13L-9-70Z" fill="${color}"/><path d="M-10-72H10" stroke="#79563d"/><rect x="-7" y="-67" width="14" height="12" rx="2" fill="#ffeacc"/>`
 return [
  bottle('#f7fbff','#458bbb'),
  '<path d="M-17-49Q-21-69 0-69T17-49Z" fill="#c1833a"/><path d="M-10-67l5 9m3-11 5 9m3-8 5 9" stroke="#f7d492" stroke-width="3"/>',
  '<g fill="#f7e2bc"><circle cx="-10" cy="-60" r="6"/><circle cy="-60" r="6"/><circle cx="10" cy="-60" r="6"/></g><path d="M-18-60H18L14-49H-14Z" fill="#85a9a3"/>',
  bag('#428565'),bottle('#4b6532','#efca77'),bag('#92613f'),
  '<circle cx="-7" cy="-57" r="9" fill="#b74236"/><circle cx="6" cy="-57" r="9" fill="#ee5745"/><path d="M3-64q-9-2-8-10Q4-74 3-64" fill="#40845a"/>',
  '<path d="M-14-49V-60L13-71V-49Z" fill="#e9a02d"/><path d="M-14-60L5-74L13-71Z" fill="#ffcf70"/>',
  bottle('#92cdd9','#3184bf'),bottle('#f3f0e9','#285796')
 ][Number(p.code.slice(4))-1001]
}
