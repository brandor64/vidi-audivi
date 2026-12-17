// Lab pages: load the tracker, work out the year, draw the bar, then hand over to draw(entries, year).
async function lab(draw){
  let all;
  try{all=readFiles(await fetchTracker('../data/'))}
  catch(e){document.body.insertAdjacentHTML('beforeend','<p style="padding:24px;text-align:center">The tracker files did not load. Try again in a minute.</p>');return}
  const ys=[...new Set(all.map(e=>e.y))].sort((a,b)=>b-a),want=+new URLSearchParams(location.search).get('year');
  const year=ys.includes(want)?want:ys[0];
  const bar=document.querySelector('.labbar');
  if(bar)bar.innerHTML='<a href="./">Lab</a><a href="../">Home</a>'+(ys.length>1?`<span>${ys.map(y=>y==year?`<b>${y}</b>`:`<a href="?year=${y}">${y}</a>`).join('')}</span>`:'');
  const when=e=>e.mo*100+e.dd;
  draw(all.filter(e=>e.y==year).sort((a,b)=>when(b)-when(a)),year);
}
const day=e=>e.until?`${MON[e.mo-1]} ${e.dd} to ${e.until.mo==e.mo?'':MON[e.until.mo-1]+' '}${e.until.dd}`:e.mo?MON[e.mo-1]+(e.dd?' '+e.dd:''):'';
// The same entry always gets the same number, so tilts and colours don't jump around between visits
const hash=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt())>>>0;return h};
const info=e=>[e.by?`${e.title}, ${e.by}`:e.title,label(e.dom),e.place,day(e),e.rating?`${e.rating} of 5`:''].filter(Boolean).join(' · ');
let tipTimer;
function tip(text){let t=document.querySelector('#tip');if(!t){t=document.createElement('div');t.id='tip';t.setAttribute('role','status');document.body.append(t)}
  clearTimeout(tipTimer);t.textContent=text;t.hidden=!text;if(text)tipTimer=setTimeout(()=>t.hidden=true,7000)}
