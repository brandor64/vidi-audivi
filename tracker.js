// Reads the tracker files. Shared by the home page and everything in lab/, so a new design only has to draw.
const DOM={movies:'Movies',tv:'TV',shibuya:'Shibuya sessions',concerts:'Concerts',videogames:'Video games',boardgames:'Board games',music:'Albums',comics:'Comics','trips-events':'Trips & events'};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const color=d=>DOM[d]?`var(--${d})`:'var(--other)';
const label=d=>DOM[d]||d.replace(/[-_]/g,' ').replace(/^./,c=>c.toUpperCase());

// Column aliases so the loader adapts to whatever the final file format names things
const pick=(o,ks)=>{for(const k of ks)if(o[k])return o[k];return ''};
// Markdown tracker files: a "Columns: date | title | rating | notes" line declares the slots,
// then "- 2026-12-04 | Title | 5 | notes | key: value" entry lines. Year headings are for reading only.
function parseMD(text){
  const out=[];let cols=null;
  for(const raw of text.split(/\r?\n/)){
    const ln=raw.trim();
    const c=ln.match(/^columns\s*:\s*(.+)$/i);if(c){cols=c[1].split('|').map(x=>x.trim().toLowerCase().replace(/\s+/g,'_'));continue}
    if(!ln.startsWith('- ')||!ln.includes('|'))continue;
    const seg=ln.slice(2).split('|').map(x=>x.trim());
    const cs=cols||['date','title','rating','notes'];const o={};
    seg.forEach((v,i)=>{if(!v)return;
      if(i<cs.length){o[cs[i]]=v;return}
      const k=v.indexOf(':');
      if(k>0&&/^[A-Za-z][\w ]*$/.test(v.slice(0,k).trim()))o[v.slice(0,k).trim().toLowerCase().replace(/\s+/g,'_')]=v.slice(k+1).trim();
      else o.notes=o.notes?o.notes+' · '+v:v});
    if(o.date&&(o.title||o.series||o.album||o.artist||o.name))out.push(o)}
  return out;
}
function toEntries(dom,text){
  return parseMD(text).map(o=>{
    const ds=pick(o,['date','when','watched','played','year']);
    const m=ds.match(/^(\d{4})(?:[-/.](\d{1,2}))?(?:[-/.](\d{1,2}))?/);
    if(!m)return null;
    const num=v=>/^\d/.test(v)?'#'+v:v;
    const ttl=o.series?[o.series,o.issue&&num(o.issue)].filter(Boolean).join(' '):pick(o,['title','name','album','movie','game','artist']);let by=pick(o,['creator','artist','director','studio','by']);if(by==ttl)by='';
    const y=+m[1],mo=m[2]?+m[2]:0,dd=m[3]?+m[3]:0;
    const u=(o.until||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return{dom,name:o.series||ttl,y,mo,dd,until:u&&dd?{mo:+u[2],dd:+u[3]}:null,date:ds,title:ttl,by,place:o.venue||o.where||"",
      rating:Math.max(0,Math.min(5,parseFloat(pick(o,['rating','stars','score']))||0)),
      note:pick(o,['note','notes','comment']),best:/^(yes|true|1)$/i.test(o.best||''),stamp:o.stamp=='shibuya',cover:/^https:\/\/[^\s"'<>]+$/.test(o.cover||'')?o.cover:'',
      extra:[o.season?(/^\d/.test(o.season)?'season '+o.season:o.season):'',o.publisher,o.venue&&o.city?o.venue+', '+o.city:o.venue||o.city,o.platform,o.players?(/player/i.test(o.players)?o.players:o.players+' players'):'',o.status&&o.status!='finished'?o.status:'',o.hours?o.hours+' h':'',o.where||o.service,o.format,o.rewatch&&/^(true|yes|1)$/i.test(o.rewatch)?'rewatch':'',o.lineup||o.openers,o.finished?'finished '+o.finished:'',o.with?'with '+o.with:''].filter(Boolean),key:Math.random().toString(36).slice(2,9)};
  }).filter(e=>e&&e.title);
}

// {"music.md": text, ...} to one list of entries
function readFiles(files){
  return Object.entries(files).flatMap(([f,text])=>toEntries(f.replace(/\.md$/,''),text));
}
// data/ is the read-only copy pip pushes; the query string skips stale cached copies
async function fetchTracker(base){
  const get=async(f,tries=4)=>{let r;try{r=await fetch(base+f+'?t='+Date.now(),{cache:'no-store'})}catch{}
    if(r&&r.ok)return r;
    if(tries<2||r&&r.status==404)throw new Error(f+' '+(r?r.status:'unreachable'));
    await new Promise(d=>setTimeout(d,(5-tries)*700));return get(f,tries-1)}; // GitHub Pages sometimes answers 503 for a moment
  const ix=await(await get('index.json')).json();
  return Object.fromEntries(await Promise.all(ix.files.map(async f=>[f,await(await get(f)).text()])));
}
