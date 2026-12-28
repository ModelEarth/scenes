import fs from 'node:fs';
const root=new URL('../',import.meta.url);
const data=JSON.parse(fs.readFileSync(new URL('data/map.json',root)));
const code=fs.readFileSync(new URL('src/preview.js',root),'utf8');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const path=p=>p.map(([x,z],i)=>(i?'L':'M')+x+' '+z).join(' ');
const major=new Set(['primary','secondary','tertiary']);
const map=`<svg viewBox="-1100 -1100 2200 2200" role="img" aria-label="North-up OpenStreetMap map of Savannah riverfront"><defs><clipPath id="bounds"><rect x="-1000" y="-1000" width="2000" height="2000"/></clipPath></defs><rect x="-1100" y="-1100" width="2200" height="2200" fill="#182f2c"/><g clip-path="url(#bounds)">
${data.wetlands.map(p=>`<path d="${path(p)}Z" fill="#456b55"/>`).join('')}
${data.waterways.map(([n,k,p])=>`<path d="${path(p)}" fill="none" stroke="#387e95" stroke-width="${k==='river'?160:8}" stroke-linecap="round"/>`).join('')}
${data.buildings.map(p=>`<path d="${path(p)}Z" fill="#8a9690" stroke="#b4bcb2" stroke-width="1"/>`).join('')}
${data.roads.map(([k,n,p])=>`<path d="${path(p)}" fill="none" stroke="${major.has(k)?'#e5d0a1':'#627d78'}" stroke-width="${major.has(k)?12:5}" stroke-linecap="round"/>`).join('')}
</g><path d="M-1100 -1100H1100V1100H-1100Z M-1000 0a1000 1000 0 1 0 2000 0a1000 1000 0 1 0 -2000 0" fill="#071719" fill-opacity=".5" fill-rule="evenodd"/>
<g fill="#eef4e7" font-family="system-ui" font-size="42"><text x="-950" y="-950">↑ N</text><text x="-320" y="-730" paint-order="stroke" stroke="#18322f" stroke-width="6">Savannah River</text>${[...new Map(data.roads.filter(([k,n,p])=>major.has(k)&&n&&p.some(([x,z])=>Math.hypot(x,z)<800)).map(([k,n,p])=>[n,p])).entries()].slice(0,8).map(([n,p])=>{const [x,z]=p[Math.floor(p.length/2)];return Math.hypot(x,z)<850?`<text x="${x}" y="${z}" font-size="31" paint-order="stroke" stroke="#18322f" stroke-width="6">${esc(n)}</text>`:''}).join('')}</g></svg>`;
// Oblique regional view uses the same local coordinates as the north-up map.
const project=([x,z],h=0)=>[Math.round(x+z*.35),Math.round(z*.65-h*2)];
const roofs={height:'#83d9d7',levels:'#e9c179',estimate:'#aab7b0'};
const city=data.buildings.map((poly,i)=>({poly,info:data.heights[i]}))
  .sort((a,b)=>Math.max(...a.poly.map(p=>p[1]))-Math.max(...b.poly.map(p=>p[1])))
  .map(({poly,info:[h,source]})=>{
    const walls=poly.map((a,i)=>{
      const b=poly[(i+1)%poly.length];
      return `<path d="${path([project(a),project(b),project(b,h),project(a,h)])}Z" fill="#526c70"/>`;
    }).join('');
    return `${walls}<path d="${path(poly.map(p=>project(p,h)))}Z" fill="${roofs[source]}"><title>${h} m · ${source}</title></path>`;
  }).join('');
const relief=`<svg viewBox="-1450 -850 2900 1700" role="img" aria-label="Oblique Savannah riverfront with elevated building footprints">
<rect x="-1450" y="-850" width="2900" height="1700" fill="#203d3b"/>
${data.waterways.map(([,k,p])=>`<path d="${path(p.map(q=>project(q)))}" fill="none" stroke="#387e95" stroke-width="${k==='river'?105:6}"/>`).join('')}
${data.roads.map(([k,,p])=>`<path d="${path(p.map(q=>project(q)))}" fill="none" stroke="${major.has(k)?'#e5d0a1':'#627d78'}" stroke-width="${major.has(k)?10:4}"/>`).join('')}
${city}</svg>`;
const css=`summary{cursor:pointer;padding:14px;font-weight:bold}details svg{width:100%;height:auto}*{box-sizing:border-box}body{margin:0;background:#0d2124;color:#edf2e8;font:16px/1.55 system-ui,sans-serif}main{max-width:1200px;margin:auto;padding:32px 22px}h1{font:clamp(2rem,5vw,3.7rem)/1.08 Georgia,serif;margin:.4em 0}.eyebrow{color:#b4da8d;letter-spacing:.15em;font-size:12px;font-weight:700}p{color:#b8cbc4}a{color:#b4da8d}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}figure{margin:0;background:#142e32;border:1px solid #355457;border-radius:14px;overflow:hidden}canvas,svg{display:block;width:100%;height:auto}figcaption{padding:16px}h2{font-size:20px;margin:0 0 6px}.status{font-size:13px;color:#a4c7bc}.legend{display:flex;flex-wrap:wrap;gap:14px;margin:16px 0}.legend i{width:12px;height:12px;display:inline-block;margin-right:6px;border-radius:3px}.map{max-width:720px;margin:30px auto}.metrics{display:flex;flex-wrap:wrap;gap:20px;padding:16px;background:#153136;border-radius:12px}.metrics output{display:block;font-size:27px;color:#b4da8d}label{display:block;margin:16px 0}input{width:min(100%,350px);accent-color:#b4da8d}button,select{font:inherit;color:#edf2e8;background:#1b393d;border:1px solid #507371;border-radius:8px;padding:9px 13px;cursor:pointer}button[aria-pressed=true]{border-color:#b4da8d;color:#b4da8d}button:focus-visible,select:focus-visible{outline:2px solid #b4da8d;outline-offset:2px}.toolbar{display:flex;flex-wrap:wrap;gap:8px;padding:14px}.plant{position:relative;background:#0e292d}.plant canvas{width:100%;height:clamp(290px,50vw,560px);touch-action:pan-y;cursor:grab}.scene-caption{padding:14px 20px 18px;display:grid;gap:4px}.scene-caption p{margin:0}.legend b{display:block;font-size:13px;font-weight:500;margin-left:18px;color:#c0d3c9}.scenarios{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.map svg{width:100%}.map{max-width:850px}@media(max-width:720px){main{padding:20px 14px}.grid{grid-template-columns:1fr}.toolbar{padding:10px}.toolbar select{flex:1 1 100%}.plant canvas{height:340px}.legend{gap:10px}.metrics{gap:12px}.scenario-buttons button{flex:1}.scene-caption{padding:12px}}`;
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Savannah coastal water · Surface-water treatment</title><style>${css}</style><main>
<div class="eyebrow">MODELEARTH · GOAL 6 · CLEAN WATER</div>
<h1>Fresh water for coastal Savannah</h1>
<p>Follow surface water from Abercorn Creek to Savannah’s I&amp;D plant in Port Wentworth. This schematic illustrates treatment stages and assumed flows. The downtown map below provides regional context.</p>
<figure>
<div class="plant"><canvas id="plant" width="960" height="540" tabindex="0" aria-label="Interactive 3D water treatment model. Drag horizontally or press left and right arrows to rotate. Use plus and minus to zoom."></canvas></div>
<div class="toolbar" aria-label="Scene controls"><select id="view-select" aria-label="Viewpoint"><option value="overview">Site overview</option><option value="intake">Intake and pretreatment</option><option value="filters">Filter cutaway</option><option value="treated">Treated water</option><option value="residuals">Residuals</option></select><button id="cutaway" aria-pressed="false">Show cutaway</button><button id="tour" aria-pressed="false">Guided tour</button><button id="play" aria-pressed="true">Pause flow</button><button id="zoom-in" aria-label="Zoom in">+</button><button id="zoom-out" aria-label="Zoom out">−</button><button id="reset">Reset</button></div>
<figcaption class="scene-caption"><h2 id="view-title">Site overview</h2><p id="view-copy">Follow the feed through pretreatment and the filter hall, then see treated water and residuals separate.</p><div class="status" role="status">Building 3D model…</div></figcaption>
</figure>
<div class="legend">${[['#3da8d3','Raw water','feed'],['#8a9ce5','Clarification','filtered'],['#55d8a1','Treated','treated'],['#f1a44f','Residuals','residuals']].map(([c,n,id])=>`<span><i style="background:${c}"></i>${n}<b id="flow-${id}"></b></span>`).join('')}</div>
<h2>Illustrative water balance</h2><p>Adjust the assumed feed and treatment yield to see the treated water and residual streams change. The moving markers indicate flow direction and simulated relative rate.</p>
<div class="scenarios"><button data-scenario="4,95">Baseline</button><button data-scenario="8,95">Higher demand</button><button data-scenario="4,90">More backwash</button></div>
<label>Feed flow (MGD) <input id="feed" type="range" min="1" max="12" value="4" step=".5"><output id="feedValue" for="feed"></output></label>
<label>Yield <input id="recovery" type="range" min="85" max="99" value="95"><output id="recoveryValue" for="recovery"></output></label>
<div class="metrics"><div>Drinking water<output id="treated"></output></div><div>Residuals<output id="residuals"></output></div></div>
<figure class="map"><details><summary>Explore building heights</summary>${relief}<p>Roof colors show height sources. <span style="color:#83d9d7">Teal — OSM height (16)</span> · <span style="color:#e9c179">Gold — floor count × 3 m (119)</span> · Gray — estimated 9 m (1,606). Heights exaggerated 2× for legibility.</p></details>${map}<figcaption><h2>Regional context · Savannah riverfront</h2><p>Mapped building footprints and road centerlines within the study area. River width is schematic, based on the mapped centerline. No proposed plant location is shown. © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · ODbL.</p></figcaption></figure>
<p>Sources: <a href="https://www.savannahga.gov/DocumentCenter/View/21095/City-of-Savannah-Source-Water-Protection-Plan-">Savannah source water protection plan</a>. All operating values shown here are assumptions.</p>
</main><script>${code}</script></html>`;
fs.writeFileSync(new URL('index.html',root),page);
