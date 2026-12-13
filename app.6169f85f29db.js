(function(){
'use strict';
const __modules=Object.create(null);
__modules["lib/state.mjs"]=(()=>{
const initialState = () => ({experienceId:null,projectId:null});
function transition(state, action, experiences, projects) {
  if (action.type === 'close-experience') return initialState();
  if (action.type === 'close-project') return {...state,projectId:null};
  if (action.type === 'experience') {
    if (!experiences.some(e=>e.id===action.id && e.visible!==false)) return state;
    return state.experienceId===action.id ? initialState() : {experienceId:action.id,projectId:null};
  }
  if (action.type === 'project') {
    const experience=experiences.find(e=>e.id===state.experienceId);
    if (!experience?.realisations?.includes(action.id)) return state;
    if (!projects.some(p=>p.id===action.id && p.visible!==false)) return state;
    return {...state,projectId:action.id};
  }
  return state;
}
const stateName = state => state.projectId ? 'C' : state.experienceId ? 'B' : 'A';

return {initialState,transition,stateName};
})();
__modules["lib/media.mjs"]=(()=>{
function projectMedia(project){
  if(Array.isArray(project.medias))return project.medias;
  return project.capture && project.typeApercu!=='illustration'?[{type:'image',src:project.capture,alt:project.captureAlt||'',legende:project.legendeApercu||''}]:[];
}
function mediaFiles(project){return projectMedia(project).flatMap(m=>[m.src,m.poster,...(m.pages||[])].filter(Boolean));}
function validateMedia(media){
  const extensions={image:/\.(png|jpe?g|webp|avif|svg)$/i,video:/\.(mp4|webm)$/i,document:/\.(pdf)$/i};
  if(!extensions[media.type] || !/^assets\/[a-zA-Z0-9_.-]+$/.test(media.src) || !extensions[media.type].test(media.src))throw new Error('Média invalide : '+(media.src||'source manquante'));
  if(media.poster && !/^assets\/[a-zA-Z0-9_.-]+\.(png|jpe?g|webp|avif)$/i.test(media.poster))throw new Error('Affiche vidéo invalide');
  if(media.pages!==undefined && (media.type!=='document' || !Array.isArray(media.pages) || !media.pages.length || media.pages.some(src=>!/^assets\/[a-zA-Z0-9_.-]+\.(png|jpe?g|webp|avif)$/i.test(src))))throw new Error('Pages du document invalides');
}

return {projectMedia,mediaFiles,validateMedia};
})();
__modules["lib/render.mjs"]=(()=>{
const {projectMedia}=__modules["lib/media.mjs"];

const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = (name,extra='') => `<svg class="icon ${extra}" aria-hidden="true" focusable="false"><use href="#i-${escapeHTML(name)}"></use></svg>`;
const paths={
  eiffel:'<path d="m12 2-2 9-5 11M12 2l2 9 5 11M8 15h8M6 20h12M9 11h6M10 7h4M9 22c0-6 6-6 6 0"/>',
  cathedral:'<path d="M3 21V9h6v12M5 9V6l1-4 1 4v3M9 21V11h12v10M12 11V8h7v3M3 13h6M3 17h6M12 21v-4h3v4m3 0v-4h2v4M2 22h20"/><circle cx="15" cy="13" r="1.5"/>',
  'reims-cathedral':'<path d="M3 22V3h5v6h8V3h5v19M2 22h20M3 7h5m8 0h5M3 12h5m8 0h5M8 22V10l4-3 4 3v12M10 22v-4a2 2 0 0 1 4 0v4M5 22v-5m14 5v-5M5 4v1m14-1v1"/><circle cx="12" cy="12" r="1.6"/>',

  shield:'<path d="M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6l-9-4Z"/><path d="m8 12 3 3 5-6"/>',
  chart:'<path d="M3 3v18h18M7 16v-5m5 5V7m5 9V4"/>',
  plane:'<path d="m22 2-7 20-4-9-9-4L22 2Zm-11 11L22 2"/>',
  torii:'<path d="M3 4c6 2 12 2 18 0M2 8h20M5 8v13M19 8v13M4 13h16M9 6v7m6-7v7"/>',
  chip:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4m-6 12v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4M10 10h4v4h-4z"/>',
  palette:'<path d="M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h4a4 4 0 0 0 4-4c0-4-4-6-9-6Z"/><path d="M7 9h.01M10 6h.01M15 6h.01M6 14h.01"/>',
  camera:'<path d="M14 4h-4L8 7H3v13h18V7h-5l-2-3Z"/><circle cx="12" cy="13" r="4"/>',
  code:'<path d="m7 6-6 6 6 6M17 6l6 6-6 6M14 3l-4 18"/>',
  message:'<path d="M21 11a9 9 0 0 1-9 9H5l-3 2 1-7a9 9 0 1 1 18-4Z"/><path d="M8 10h8m-8 4h5"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-8l1-7Z"/>',
  'career-route':'<path d="M2 7c4 1 6 5 9 9C14 9 17 5 22 3m-5 0h5v5M3 22h18M5 15l2 2m10-1 2-2"/>',

  plus:'<path d="M12 4v16M4 12h16"/>',
  minus:'<path d="M4 12h16"/>',
  pause:'<rect x="7" y="5" width="3.5" height="14" rx=".6" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="3.5" height="14" rx=".6" fill="currentColor" stroke="none"/>',
  play:'<path d="m8 4 12 8-12 8V4Z"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
  institution:'<path d="m3 8 9-5 9 5M3 9h18M5 10v9m5-9v9m4-9v9m5-9v9M3 21h18"/>',
  layers:'<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
  briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12a23 23 0 0 0 18 0M10 13h4"/>',
  scales:'<path d="M12 3v18M5 21h14M3 7h18M5 7l-3 9h6L5 7Zm14 0-3 9h6l-3-9Z"/>',
  document:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm0 0v6h6M8 12h8m-8 4h8"/>',
  monitor:'<rect x="3" y="3" width="18" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  network:'<circle cx="12" cy="4" r="2"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="19" r="2"/><path d="m11 6-6 11M13 6l6 11M6 19h12"/>',
  pen:'<path d="m16 3 5 5-12 12-6 1 1-6L16 3Zm-3 3 5 5M4 15l5 5"/>',
  'check-document':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm0 0v6h6m-12 7 3 3 5-6"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  arrow:'<path d="M7 17 17 7M7 7h10v10"/>',
  up:'<path d="m5 12 7-7 7 7M12 5v15"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon:'<path d="M20.9 13a9 9 0 0 1-9.9-9.9A9 9 0 1 0 20.9 13Z"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>',
  pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>'
};
const iconSprite=()=>`<svg class="icon-sprite" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${Object.entries(paths).map(([name,path])=>`<symbol id="i-${name}" viewBox="0 0 24 24">${path}</symbol>`).join('')}</svg>`;
const domainArt={
  users:'<circle cx="9" cy="7" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2M16 4a3 3 0 0 1 0 6m6 10v-2a7 7 0 0 0-4-6"/>',
  scales:'<path d="M12 3v18M7 21h10M3 7h18M5 7 2 15h6L5 7Zm14 0-3 8h6l-3-8Z"/>',
  pen:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 9v12m3-4 5-5 2 2-5 5-3 1 1-3Z"/>',
  monitor:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4M9 7l-3 3 3 3m6-6 3 3-3 3"/>',
  code:'<path d="m8 5-6 7 6 7m8-14 6 7-6 7M14 2l-4 20"/>',
  network:'<rect x="8" y="2" width="8" height="6" rx="1.5"/><rect x="1" y="16" width="8" height="6" rx="1.5"/><rect x="15" y="16" width="8" height="6" rx="1.5"/><path d="M12 8v4H5v4m7-4h7v4"/>',
  camera:'<path d="m8 5 2-2h4l2 2h5v15H3V5Z"/><circle cx="12" cy="12" r="4"/>'
};
const domainSymbol=name=>name==='layers'?`<svg class="domain-symbol" viewBox="0 0 100 105" aria-hidden="true" focusable="false" fill="currentColor"><path opacity=".3" d="m50 7 43 23-43 23L7 30Z"/><path opacity=".65" d="m7 46 43 23 43-23v13L50 82 7 59Z"/><path d="m7 65 43 23 43-23v13L50 101 7 78Z"/></svg>`:`<svg class="domain-symbol" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${domainArt[name]||domainArt.monitor}</svg>`;
function safeLink(url) {
  if (!url) return null;
  return /^(https?:|mailto:|tel:)/i.test(url) || /^assets\/[a-zA-Z0-9_./-]+$/.test(url) ? url : null;
}
function mediaMarkup(project,index=0){
  const media=projectMedia(project);const m=media[index];
  if(!m)return `<div class="media-placeholder"><span class="placeholder-corners" aria-hidden="true"></span>${icon('monitor')}<span>Zone média</span><p>Images, documents ou vidéos</p></div>`;
  const previewable=m.type==='image'||m.type==='document'&&m.pages?.length;
  const pageUnit=m.unite==='page'?'pages':'diapositives';
  const dimensions=m.largeur&&m.hauteur?` width="${Number(m.largeur)}" height="${Number(m.hauteur)}"`:'';
  const content=previewable?`<button type="button" class="preview-button" data-enlarge="${escapeHTML(project.id)}" data-media-index="${index}" aria-label="${m.type==='document'?'Feuilleter':'Agrandir le visuel :'} ${escapeHTML(m.alt||project.titre)}"><img src="${escapeHTML(m.type==='document'?m.poster||m.pages[0]:m.src)}" alt="${escapeHTML(m.alt||project.titre)}"${dimensions} loading="lazy" decoding="async"><span>${m.type==='document'?`Feuilleter les ${m.pages.length} ${pageUnit}`:`${icon('arrow')} Ouvrir l’aperçu`}</span></button>`:m.type==='video'?`<video controls preload="none" ${m.poster?`poster="${escapeHTML(m.poster)}"`:''} aria-label="${escapeHTML(m.alt||project.titre)}"><source src="${escapeHTML(m.src)}"></video>`:`<a class="document-preview" href="${escapeHTML(m.src)}" target="_blank" rel="noopener noreferrer">${icon('document')}<strong>${escapeHTML(m.alt||'Consulter le document')}</strong><span>Ouvrir le PDF ${icon('arrow')}</span></a>`;
  return `<figure class="project-figure">${m.alt?`<h4 class="project-preview-title">${escapeHTML(m.alt)}</h4>`:''}${content}${m.legende?`<figcaption>${escapeHTML(m.legende)}</figcaption>`:''}</figure>${media.length>1?`<div class="media-navigation"><button type="button" data-media-step="-1" aria-label="Média précédent">←</button><span>${index+1} / ${media.length}</span><button type="button" data-media-step="1" aria-label="Média suivant">→</button></div>`:''}`;
}
const inlineEmphasis=text=>escapeHTML(text).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
const projectParagraphs=text=>String(text||'').split(/\n\s*\n/).filter(Boolean).map(p=>`<p>${inlineEmphasis(p)}</p>`).join('');
function projectMarkup(project){
  const e=escapeHTML,url=safeLink(project.lien);
  return `<div class="project-content" data-project-content="${e(project.id)}"><div class="project-heading"><span class="eyebrow">${e(project.categorie)}</span><h3 tabindex="-1">${e(project.titre)}</h3><p class="project-summary">${inlineEmphasis(project.resume)}</p></div><div class="project-media" data-media-current="0">${mediaMarkup(project)}</div><div class="project-case">${project.contexte?`<section class="project-context"><h4>Le contexte</h4>${projectParagraphs(project.contexte)}</section>`:""}<section class="project-contribution"><h4>${e(project.titreContribution||"Ma contribution")}</h4>${projectParagraphs(project.introductionContribution)}${project.contribution.length?`<ul>${project.contribution.map(x=>`<li>${inlineEmphasis(x)}</li>`).join('')}</ul>`: ''}</section><section class="project-result"><h4>${e(project.titreResultat||'Le résultat')}</h4>${projectParagraphs(project.resultat)}</section>${project.projetLie?`<button class="text-button project-related" type="button" data-related-project="${e(project.projetLie)}">Voir l’outil de préparation des données budgétaires</button>`:''}${url?`<a class="text-button" href="${e(url)}" target="_blank" rel="noopener noreferrer">Ouvrir la réalisation ${icon('arrow')}</a>`:''}</div></div>`;
}

return {escapeHTML,icon,iconSprite,domainSymbol,safeLink,mediaMarkup,inlineEmphasis,projectMarkup};
})();
__modules["lib/gallery.mjs"]=(()=>{
const galleryCategories=[
  {id:'web',label:'Sites & interfaces',types:['Web']},
  {id:'supports',label:'Supports & identité',types:['Édition','Affiche','Identité visuelle','Communication','Présentation','Packaging','Design']},
  {id:'illustration',label:'Illustrations',types:['Illustration']},
  {id:'composition',label:'Compositions & lettrages',types:['Composition numérique','Création graphique','Lettrage']}
];
function galleryCategory(item){return galleryCategories.find(group=>group.types.includes(item.categorie))?.id||'supports';}
function filterGallery(items,category='all'){return category==='all'?items:items.filter(item=>galleryCategory(item)===category);}
function wallOrders(items,random=Math.random){
  const master=[...items];
  for(let i=master.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[master[i],master[j]]=[master[j],master[i]];}
  const phases=[0,.5,.25,.75,.125,.625,.375,.875],count=master.length;
  return phases.map((phase,row)=>master.map((_,i)=>master[(Math.floor(phase*count)+(row%2?-i:i)+count)%count]));
}
function artworkGeometry(width,height,viewportWidth,viewportHeight,zoom=1){
  const availableWidth=Math.max(1,viewportWidth-20),availableHeight=Math.max(1,viewportHeight-20);
  const fit=Math.min(1,availableWidth/width,availableHeight/height),maxZoom=2/fit;
  const factor=Math.max(1,Math.min(maxZoom,zoom)),scale=fit*factor;
  return {fit,maxZoom,factor,width:width*scale,height:height*scale,limitX:Math.max(0,(width*scale-viewportWidth)/2),limitY:Math.max(0,(height*scale-viewportHeight)/2)};
}
function artworkPan(geometry,x,y){return {x:Math.max(-geometry.limitX,Math.min(geometry.limitX,x)),y:Math.max(-geometry.limitY,Math.min(geometry.limitY,y))};}
function artworkZoomStep(geometry,direction){
  const scale=geometry.fit*geometry.factor;
  const levels=[geometry.fit,.1,.15,.2,.25,1/3,.5,.75,1,1.5,2].filter(value=>value>=geometry.fit);
  const target=direction>0?levels.find(value=>value>scale+.005)??2:[...levels].reverse().find(value=>value<scale-.005)??geometry.fit;
  return target/geometry.fit;
}
function nextWallItem(items,blocked,seen){
  let choice=null;
  for(const item of items){
    if(blocked.has(item.id))continue;
    const score=seen.get(item.id)||{count:0,time:-1},best=choice?(seen.get(choice.id)||{count:0,time:-1}):null;
    if(!best||score.count<best.count||(score.count===best.count&&score.time<best.time))choice=item;
  }
  return choice;
}
function wallWindow(items,width,height=160,gap=18){
  if(!items.length)return {slots:[],width:0};
  const slots=[],target=Math.max(1,width)+2*(height*2.2+gap);
  let distance=0,index=0;
  while(distance<target){
    const item=items[index++%items.length],ratio=Number(Math.max(.72,Math.min(2.2,item.apercu.largeur/item.apercu.hauteur)).toFixed(4));
    slots.push({item,ratio,start:distance,width:ratio*height});distance+=ratio*height+gap;
  }
  return {slots,width:distance};
}

return {galleryCategories,galleryCategory,filterGallery,wallOrders,artworkGeometry,artworkPan,artworkZoomStep,nextWallItem,wallWindow};
})();
__modules["lib/client/images.mjs"]=(()=>{
function createImagePrefetcher(){
  let ticket=0,generation=0;
  const retained=new Map();
  function clear(){generation++;if(ticket){if('cancelIdleCallback'in window)cancelIdleCallback(ticket);else clearTimeout(ticket);}ticket=0;retained.clear();}
  function warm(sources){
    clear();
    const connection=navigator.connection;
    if(document.hidden||connection?.saveData||/^(slow-)?2g$/.test(connection?.effectiveType||''))return;
    const own=generation,list=[...new Set(sources.filter(Boolean))].slice(0,2);
    const run=async()=>{
      ticket=0;
      for(const src of list){
        if(own!==generation||document.hidden)return;
        const image=new Image();image.decoding='async';image.src=src;retained.set(src,image);
        try{await image.decode();}catch{}
      }
    };
    ticket='requestIdleCallback'in window?requestIdleCallback(run,{timeout:1000}):setTimeout(run,200);
  }
  return {warm,clear};
}

return {createImagePrefetcher};
})();
__modules["lib/client/image-gestures.mjs"]=(()=>{
// Gestes communs aux lecteurs de documents et à la galerie.
function bindImageGestures(viewport,{getView,zoom,pan,isActive=()=>true}){
  const pointers=new Map();let previous=null;
  const anchor=point=>{
    const r=viewport.getBoundingClientRect();
    return {x:point.x-r.left-r.width/2,y:point.y-r.top-r.height/2};
  };
  function snapshot(){
    const points=[...pointers.values()];
    if(points.length===2)return {x:(points[0].x+points[1].x)/2,y:(points[0].y+points[1].y)/2,distance:Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y)};
    return points[0]||null;
  }
  function reset(){
    const ids=[...pointers.keys()];pointers.clear();previous=null;
    viewport.classList.remove('is-dragging');
    for(const id of ids)if(viewport.hasPointerCapture(id))viewport.releasePointerCapture(id);
  }
  viewport.addEventListener('pointerdown',event=>{
    if(!isActive()||event.button!==0||pointers.size>=2)return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});previous=snapshot();
    viewport.setPointerCapture(event.pointerId);viewport.classList.add('is-dragging');event.preventDefault();
  });
  viewport.addEventListener('pointermove',event=>{
    if(!pointers.has(event.pointerId))return;
    if(!isActive()){reset();return;}
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    const current=snapshot();
    if(current.distance!==undefined&&previous.distance>4)zoom(getView().zoom*current.distance/previous.distance,anchor(previous));
    pan(current.x-previous.x,current.y-previous.y);
    previous=current;event.preventDefault();
  });
  function end(event){
    if(!pointers.delete(event.pointerId))return;
    previous=snapshot();viewport.classList.toggle('is-dragging',pointers.size>0);
    if(viewport.hasPointerCapture(event.pointerId))viewport.releasePointerCapture(event.pointerId);
  }
  viewport.addEventListener('pointerup',end);
  viewport.addEventListener('lostpointercapture',end);
  viewport.addEventListener('pointercancel',reset);
  viewport.addEventListener('wheel',event=>{
    if(!isActive()||!event.deltaY)return;
    event.preventDefault();
    const unit=event.deltaMode===1?16:event.deltaMode===2?viewport.clientHeight:1;
    const delta=Math.max(-600,Math.min(600,event.deltaY*unit));
    zoom(getView().zoom*Math.exp(-delta*.002),anchor({x:event.clientX,y:event.clientY}));
  },{passive:false});
  return {reset};
}

return {bindImageGestures};
})();
__modules["lib/client/project-reader.mjs"]=(()=>{
const {escapeHTML:e,icon}=__modules["lib/render.mjs"];

const {artworkGeometry,artworkPan,artworkZoomStep}=__modules["lib/gallery.mjs"];

const {createImagePrefetcher}=__modules["lib/client/images.mjs"];

const {bindImageGestures}=__modules["lib/client/image-gestures.mjs"];

function initProjectReader({dialog}){
const dialogBody=dialog.querySelector('.dialog-body'),prefetch=createImagePrefetcher();let lastModalTrigger=null;
let previewMedia=null,previewPage=0,previewView={zoom:1,x:0,y:0},previewGestures=null;
function previewLayout(zoom=previewView.zoom){
  const viewport=dialogBody.querySelector('.project-preview-viewport'),image=dialogBody.querySelector('.project-preview-image');
  if(!previewMedia||!viewport)return null;
  const width=previewMedia.largeur||image.naturalWidth,height=previewMedia.hauteur||image.naturalHeight;
  return width&&height?artworkGeometry(width,height,viewport.clientWidth,viewport.clientHeight,zoom):null;
}
function applyProjectView(){
  if(!dialog.open)return;
  const layout=previewLayout();if(!layout)return;
  const viewport=dialogBody.querySelector('.project-preview-viewport'),image=viewport.querySelector('img');
  previewView.zoom=layout.factor;Object.assign(previewView,artworkPan(layout,previewView.x,previewView.y));
  image.style.width=`${layout.width}px`;image.style.height=`${layout.height}px`;
  image.style.transform=`translate3d(calc(-50% + ${previewView.x}px),calc(-50% + ${previewView.y}px),0)`;
  viewport.classList.toggle('is-zoomed',layout.factor>1.001);
  dialogBody.querySelector('[data-preview-minus]').disabled=layout.factor<=1.001;
  dialogBody.querySelector('[data-preview-plus]').disabled=layout.factor>=layout.maxZoom-.001;
  dialogBody.querySelector('.project-preview-scale').textContent=`${Math.round(layout.fit*layout.factor*100)} %`;
  dialogBody.querySelector('[data-preview-read]').textContent=layout.factor>1.001?'Vue d’ensemble':'Agrandir pour lire';
  dialogBody.querySelector('.project-preview-help').textContent='Molette ou pincement : zoom · Glisser : déplacer.';
}
function resizeProjectPreview(){
  if(!dialog.open||!previewMedia)return;
  const stage=dialogBody.querySelector('.project-preview-stage'),viewport=dialogBody.querySelector('.project-preview-viewport');
  const width=previewMedia.largeur||viewport.querySelector('img').naturalWidth,height=previewMedia.hauteur||viewport.querySelector('img').naturalHeight;
  if(!width||!height)return;
  const other=dialogBody.querySelector('h2').offsetHeight+dialogBody.querySelector('.project-preview-controls').offsetHeight+dialogBody.querySelector('.project-preview-help').offsetHeight+100;
  stage.style.height=`${Math.max(100,Math.min(innerHeight-other,(viewport.clientWidth-20)*height/width+20))}px`;
  applyProjectView();
}
function fitProjectPreview(){previewGestures?.reset();previewView={zoom:1,x:0,y:0};applyProjectView();}
function zoomProjectPreview(factor,anchor={x:0,y:0}){
  const layout=previewLayout(factor);if(!layout)return;
  const ratio=layout.factor/previewView.zoom;
  previewView.x=anchor.x+(previewView.x-anchor.x)*ratio;previewView.y=anchor.y+(previewView.y-anchor.y)*ratio;previewView.zoom=layout.factor;applyProjectView();
}
function stepProjectZoom(direction){const layout=previewLayout();if(layout)zoomProjectPreview(artworkZoomStep(layout,direction));}
function showProjectPreview(project,media,trigger){
  lastModalTrigger=trigger;previewMedia=media;previewPage=0;
  const pageUnit=media.unite==='page'?'Page':'Diapositive';
  document.documentElement.classList.add('project-preview-open');
  dialog.classList.add('has-project-preview');dialog.setAttribute('aria-label',media.alt||project.titre);
  dialogBody.innerHTML=`<h2>${e(media.alt||project.titre)}</h2><div class="project-preview-stage${media.pages?.length?' has-pages':''}"><button class="project-page-arrow previous" type="button" data-preview-page="-1" aria-label="${pageUnit} précédente" ${media.pages?.length?'':'hidden'}>${icon('chevron')}</button><div class="project-preview-viewport" tabindex="0" aria-label="Aperçu agrandissable et déplaçable"><img class="project-preview-image" draggable="false" alt=""><span class="project-preview-loading">Chargement…</span></div><button class="project-page-arrow next" type="button" data-preview-page="1" aria-label="${pageUnit} suivante" ${media.pages?.length?'':'hidden'}>${icon('chevron')}</button></div><div class="project-preview-controls"><span class="project-page-status" role="status" aria-live="polite" ${media.pages?.length?'':'hidden'}></span><div class="project-preview-zoom"><button type="button" data-preview-minus aria-label="Réduire le zoom">−</button><output class="project-preview-scale"></output><button type="button" data-preview-plus aria-label="Augmenter le zoom">+</button></div><button type="button" class="text-button" data-preview-read>Agrandir pour lire</button><button type="button" class="text-button" data-preview-native>100 %</button></div><p class="project-preview-help"></p>`;
  const viewport=dialogBody.querySelector('.project-preview-viewport'),image=viewport.querySelector('img');
  image.addEventListener('load',()=>{viewport.classList.remove('is-loading');resizeProjectPreview();});
  image.addEventListener('error',()=>{viewport.querySelector('.project-preview-loading').textContent='Le visuel ne peut pas être chargé.';});
  previewGestures=bindImageGestures(viewport,{
    getView:()=>previewView,zoom:zoomProjectPreview,
    pan:(x,y)=>{previewView.x+=x;previewView.y+=y;applyProjectView();},
    isActive:()=>dialog.open&&!viewport.classList.contains('is-loading')
  });
  viewport.addEventListener('dblclick',event=>{const r=viewport.getBoundingClientRect();if(previewView.zoom>1.001)fitProjectPreview();else zoomProjectPreview(previewView.zoom*2,{x:event.clientX-r.left-r.width/2,y:event.clientY-r.top-r.height/2});});
  viewport.addEventListener('contextmenu',event=>event.preventDefault());
  dialog.showModal();renderProjectPage();resizeProjectPreview();
}
function renderProjectPage(){
  if(!previewMedia)return;
  const image=dialogBody.querySelector('.project-preview-image'),viewport=dialogBody.querySelector('.project-preview-viewport'),pages=previewMedia.pages;
  fitProjectPreview();viewport.classList.add('is-loading');
  image.alt=(previewMedia.alt||'Aperçu')+(pages?` — ${previewMedia.unite==='page'?'page':'diapositive'} ${previewPage+1} sur ${pages.length}`:'');
  image.src=pages?pages[previewPage]:previewMedia.src;
  if(image.complete&&image.naturalWidth)viewport.classList.remove('is-loading');
  if(pages){
    dialogBody.querySelector('.project-page-status').textContent=`${previewPage+1} / ${pages.length}`;
    dialogBody.querySelector('[data-preview-page="-1"]').disabled=previewPage===0;
    dialogBody.querySelector('[data-preview-page="1"]').disabled=previewPage===pages.length-1;
    prefetch.warm([pages[previewPage+1],pages[previewPage-1]]);
  }
}
dialog.addEventListener('click',event=>{
  const page=event.target.closest('[data-preview-page]');
  if(page&&previewMedia?.pages){previewPage=Math.max(0,Math.min(previewMedia.pages.length-1,previewPage+Number(page.dataset.previewPage)));renderProjectPage();return;}
  if(event.target.closest('[data-preview-plus]'))stepProjectZoom(1);
  if(event.target.closest('[data-preview-minus]'))stepProjectZoom(-1);
  if(event.target.closest('[data-preview-native]')){const layout=previewLayout();if(layout)zoomProjectPreview(1/layout.fit);}
  if(event.target.closest('[data-preview-read]')){
    if(previewView.zoom>1.001){fitProjectPreview();return;}
    const layout=previewLayout();if(!layout)return;
    const viewport=dialogBody.querySelector('.project-preview-viewport');zoomProjectPreview(Math.max(1.5,(viewport.clientWidth-20)/layout.width));previewView.y=previewLayout().limitY;applyProjectView();
  }
});
dialog.addEventListener('keydown',event=>{
  if(!previewMedia)return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
    if(previewView.zoom>1.001){event.preventDefault();previewView.x+=event.key==='ArrowLeft'?60:event.key==='ArrowRight'?-60:0;previewView.y+=event.key==='ArrowUp'?60:event.key==='ArrowDown'?-60:0;applyProjectView();}
    else if(previewMedia.pages&&['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();previewPage=Math.max(0,Math.min(previewMedia.pages.length-1,previewPage+(event.key==='ArrowRight'?1:-1)));renderProjectPage();}
  }else if(previewMedia.pages&&['Home','End'].includes(event.key)){event.preventDefault();previewPage=event.key==='Home'?0:previewMedia.pages.length-1;renderProjectPage();}
  else if(event.key==='+'||event.key==='='){event.preventDefault();stepProjectZoom(1);}
  else if(event.key==='-'){event.preventDefault();stepProjectZoom(-1);}
  else if(event.key==='0'){event.preventDefault();fitProjectPreview();}
});
window.addEventListener('resize',resizeProjectPreview,{passive:true});
dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{prefetch.clear();previewGestures?.reset();previewGestures=null;previewMedia=null;document.documentElement.classList.remove('project-preview-open');dialog.classList.remove('has-project-preview');dialogBody.replaceChildren();if(lastModalTrigger?.isConnected)lastModalTrigger.focus({preventScroll:true});});
dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});


return {open:showProjectPreview};
}

return {initProjectReader};
})();
__modules["lib/client/artwork-reader.mjs"]=(()=>{
const {escapeHTML:e}=__modules["lib/render.mjs"];

const {galleryCategories,filterGallery,artworkGeometry,artworkPan,artworkZoomStep}=__modules["lib/gallery.mjs"];

const {createImagePrefetcher}=__modules["lib/client/images.mjs"];

const {bindImageGestures}=__modules["lib/client/image-gestures.mjs"];

function initArtworkReader({creations,reduced,onClose}){
const artworkDialog=document.getElementById('artwork-dialog'),prefetch=createImagePrefetcher();
// Galerie : seuls les aperçus défilent. La vue complète est chargée à l’ouverture.
let artworkIndex=0,artworkVariant=0,artworkTrigger=null,artworkSelection=creations;
let artworkView={zoom:1,x:0,y:0},artworkGestures=null;
const artworkImage=document.getElementById('artwork-image'),artworkViewport=document.getElementById('artwork-viewport');
const artworkJump=document.getElementById('artwork-jump'),artworkFilter=document.getElementById('artwork-filter');
artworkFilter.innerHTML=`<option value="all">Toutes les catégories (${creations.length})</option>`+galleryCategories.map(group=>`<option value="${group.id}">${e(group.label)} (${filterGallery(creations,group.id).length})</option>`).join('');
function selectArtworkCategory(category,keepId){
  artworkFilter.value=category;artworkSelection=filterGallery(creations,category);
  artworkIndex=Math.max(0,artworkSelection.findIndex(item=>item.id===keepId));
  artworkJump.innerHTML=artworkSelection.map((item,index)=>`<option value="${e(item.id)}">${String(index+1).padStart(2,'0')} — ${e(item.titre)}</option>`).join('');
  artworkVariant=0;
}
selectArtworkCategory('all');
artworkFilter.addEventListener('change',()=>{const id=artworkSelection[artworkIndex]?.id;selectArtworkCategory(artworkFilter.value,id);paintArtwork();});
artworkJump.addEventListener('change',()=>{artworkIndex=artworkSelection.findIndex(item=>item.id===artworkJump.value);artworkVariant=0;paintArtwork();});
function artworkLayout(zoom=artworkView.zoom){
  const media=artworkSelection[artworkIndex]?.medias[artworkVariant];
  return media?artworkGeometry(media.largeur,media.hauteur,artworkViewport.clientWidth,artworkViewport.clientHeight,zoom):null;
}
function applyArtworkView(){
  if(!artworkDialog.open)return;
  const geometry=artworkLayout();if(!geometry)return;
  artworkView.zoom=geometry.factor;Object.assign(artworkView,artworkPan(geometry,artworkView.x,artworkView.y));
  artworkImage.style.width=`${geometry.width}px`;artworkImage.style.height=`${geometry.height}px`;
  artworkImage.style.transform=`translate3d(calc(-50% + ${artworkView.x}px),calc(-50% + ${artworkView.y}px),0)`;
  const zoomed=geometry.factor>1.001;
  artworkViewport.classList.toggle('is-zoomed',zoomed);
  const toggle=artworkDialog.querySelector('.artwork-zoom');toggle.setAttribute('aria-pressed',String(zoomed));toggle.textContent=zoomed?'Vue d’ensemble':'Agrandir pour lire';
  artworkDialog.querySelector('.artwork-zoom-out').disabled=!zoomed;
  artworkDialog.querySelector('.artwork-zoom-in').disabled=geometry.factor>=geometry.maxZoom-.001;
  document.getElementById('artwork-scale').textContent=`${Math.round(geometry.fit*geometry.factor*100)} %`;
  document.getElementById('artwork-help').textContent='Molette ou pincement : zoom · Glisser : déplacer.';
}
function fitArtwork(){artworkGestures?.reset();artworkView={zoom:1,x:0,y:0};applyArtworkView();}
function zoomArtwork(factor,anchor={x:0,y:0}){
  const geometry=artworkLayout(factor);if(!geometry)return;
  const ratio=geometry.factor/artworkView.zoom;
  artworkView.x=anchor.x+(artworkView.x-anchor.x)*ratio;artworkView.y=anchor.y+(artworkView.y-anchor.y)*ratio;artworkView.zoom=geometry.factor;
  applyArtworkView();
}
function stepArtworkZoom(direction){const geometry=artworkLayout();if(geometry)zoomArtwork(artworkZoomStep(geometry,direction));}
function finishArtworkLoad(){
  const source=artworkImage.src;
  const reveal=()=>{if(artworkImage.src===source&&artworkImage.naturalWidth){artworkViewport.classList.remove('is-loading');applyArtworkView();}};
  if(artworkImage.decode)artworkImage.decode().then(reveal).catch(()=>{});else reveal();
}
function paintArtwork(){
  const item=artworkSelection[artworkIndex];if(!item)return;const media=item.medias[artworkVariant];
  document.getElementById('artwork-title').textContent=item.titre;document.getElementById('artwork-category').textContent=item.categorie;
  document.getElementById('artwork-count').textContent=`${String(artworkIndex+1).padStart(2,'0')} / ${artworkSelection.length}`;
  artworkJump.value=item.id;
  const variants=document.getElementById('artwork-variants');variants.hidden=item.medias.length<2;
  variants.innerHTML=item.medias.map((view,index)=>`<button type="button" data-artwork-view="${index}" aria-pressed="${index===artworkVariant}">${e(view.label||`Vue ${index+1}`)}</button>`).join('');
  fitArtwork();artworkViewport.classList.remove('has-error');artworkViewport.querySelector('.artwork-loading').textContent='Chargement du visuel…';artworkViewport.classList.add('is-loading');
  artworkImage.width=media.largeur;artworkImage.height=media.hauteur;
  artworkImage.alt=item.titre+(item.medias.length>1?` — ${media.label}`:'');artworkImage.src=media.src;
  prefetch.warm([artworkSelection[(artworkIndex+1)%artworkSelection.length]?.medias[0]?.src,artworkSelection[(artworkIndex-1+artworkSelection.length)%artworkSelection.length]?.medias[0]?.src]);
  if(artworkImage.complete&&artworkImage.naturalWidth)finishArtworkLoad();
}
function openArtwork(id,trigger){
  if(!creations.some(item=>item.id===id))return;
  if(!artworkSelection.some(item=>item.id===id))selectArtworkCategory('all',id);
  artworkIndex=artworkSelection.findIndex(item=>item.id===id);artworkVariant=0;artworkTrigger=trigger;paintArtwork();
  document.documentElement.classList.add('artwork-open');artworkDialog.showModal();applyArtworkView();
  artworkDialog.querySelector('.artwork-close').focus({preventScroll:true});
}
function stepArtwork(step){artworkIndex=(artworkIndex+step+artworkSelection.length)%artworkSelection.length;artworkVariant=0;paintArtwork();}
artworkImage.addEventListener('load',finishArtworkLoad);
artworkImage.addEventListener('error',()=>{artworkViewport.classList.remove('is-loading');artworkViewport.querySelector('.artwork-loading').textContent='Le visuel ne peut pas être chargé.';artworkViewport.classList.add('has-error');});
document.addEventListener('click',event=>{
  const category=event.target.closest('[data-artwork-category]');if(category){selectArtworkCategory(category.dataset.artworkCategory);if(artworkSelection.length)openArtwork(artworkSelection[0].id,category);return;}
  const trigger=event.target.closest('[data-artwork]');if(trigger){openArtwork(trigger.dataset.artwork,trigger);return;}
  const variant=event.target.closest('[data-artwork-view]');if(variant){artworkVariant=Number(variant.dataset.artworkView);paintArtwork();}
});
artworkDialog.querySelector('.artwork-close').addEventListener('click',()=>artworkDialog.close());
artworkDialog.querySelector('.artwork-previous').addEventListener('click',()=>stepArtwork(-1));
artworkDialog.querySelector('.artwork-next').addEventListener('click',()=>stepArtwork(1));
artworkDialog.querySelector('.artwork-zoom-in').addEventListener('click',()=>stepArtworkZoom(1));
artworkDialog.querySelector('.artwork-zoom-out').addEventListener('click',()=>stepArtworkZoom(-1));
artworkDialog.querySelector('.artwork-zoom').addEventListener('click',()=>{
  if(artworkView.zoom>1.001){fitArtwork();return;}
  const layout=artworkLayout();if(!layout)return;
  zoomArtwork(Math.max(1.5,(artworkViewport.clientWidth-20)/layout.width));
  artworkView.y=artworkLayout().limitY;applyArtworkView();
});
artworkGestures=bindImageGestures(artworkViewport,{
  getView:()=>artworkView,zoom:zoomArtwork,
  pan:(x,y)=>{artworkView.x+=x;artworkView.y+=y;applyArtworkView();},
  isActive:()=>artworkDialog.open&&!artworkViewport.classList.contains('is-loading')
});
artworkViewport.addEventListener('contextmenu',event=>event.preventDefault());
artworkDialog.addEventListener('keydown',event=>{
  if(event.target.closest('select,input,textarea'))return;
  if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(event.key)){
    if(artworkView.zoom>1.001){event.preventDefault();const amount=event.shiftKey?120:40;artworkView.x+=event.key==='ArrowLeft'?amount:event.key==='ArrowRight'?-amount:0;artworkView.y+=event.key==='ArrowUp'?amount:event.key==='ArrowDown'?-amount:0;applyArtworkView();}
    else if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();stepArtwork(event.key==='ArrowRight'?1:-1);}
  }else if(event.key==='+'||event.key==='='){event.preventDefault();stepArtworkZoom(1);}
  else if(event.key==='-'){event.preventDefault();stepArtworkZoom(-1);}
  else if(event.key==='0'){event.preventDefault();fitArtwork();}
});
if('ResizeObserver'in window)new ResizeObserver(()=>{if(artworkDialog.open)applyArtworkView();}).observe(artworkViewport);
artworkDialog.addEventListener('close',()=>{
  artworkGestures.reset();document.documentElement.classList.remove('artwork-open');artworkImage.removeAttribute('src');
  if(artworkTrigger?.isConnected)artworkTrigger.focus({preventScroll:true});
  prefetch.clear();onClose();
});
artworkDialog.addEventListener('click',event=>{if(event.target!==artworkDialog)return;const rect=artworkDialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)artworkDialog.close();});


}

return {initArtworkReader};
})();
__modules["lib/client/artwork-wall.mjs"]=(()=>{
const {escapeHTML:e,icon}=__modules["lib/render.mjs"];

const {wallOrders,wallWindow,nextWallItem}=__modules["lib/gallery.mjs"];

function initArtworkWall({creations,reduced,isGalleryAnimating}){
  const section=document.getElementById('realisations'),wall=section.querySelector('.artwork-wall-inner');
  if(!wall||!creations.length)return {resize(){},resume(){},sync(){}};
  const header=document.getElementById('site-header'),panel=section.querySelector('.gallery-focus');
  const dialogs=[document.getElementById('artwork-dialog'),document.getElementById('project-dialog')];
  const rows=[...wall.querySelectorAll('.gallery-ribbon')],items=new Map(creations.map(item=>[item.id,item]));
  const orders=wallOrders(creations.map(item=>item.id)).map(order=>order.map(id=>items.get(id)));
  const queue=[...creations.slice(-2).reverse(),...orders[0].filter(item=>!creations.slice(-2).some(last=>last.id===item.id))];
  const seen=new Map(),pending=new Map();
  let layouts=[],exposed=new Set(),visible=false,timer=0,resizeFrame=0,resumeUntil=0;

  function card(item,ratio,duplicate=false){
    const button=document.createElement('button');button.type='button';button.className='artwork-card';
    button.style.setProperty('--tile-ratio',String(ratio));
    button.innerHTML=`<img width="${item.apercu.largeur}" height="${item.apercu.hauteur}" alt="" loading="lazy" decoding="async"><span class="artwork-caption"></span>`;
    assign(button,item);
    if(duplicate){button.tabIndex=-1;button.setAttribute('aria-hidden','true');}
    return button;
  }
  function assign(button,item){
    button.dataset.artwork=item.id;button.setAttribute('aria-label',`Agrandir : ${item.titre}`);
    const image=button.querySelector('img');image.src=item.apercu.src;image.width=item.apercu.largeur;image.height=item.apercu.hauteur;
    button.querySelector('.artwork-caption').innerHTML=e(item.titre)+icon('plus');
  }
  function size(){
    resizeFrame=0;if(isGalleryAnimating())return;
    // Une phase de mesure ; les positions des emplacements sont calculées sans lire chaque carte.
    const bounds=section.getBoundingClientRect(),angle=13*Math.PI/180;
    const width=wall.offsetWidth,height=wall.offsetHeight,first=wall.querySelector('.artwork-card');
    const tileHeight=first?.offsetHeight||160,gap=Number(getComputedStyle(wall.querySelector('.artwork-group')).columnGap.replace('px',''))||18;
    const scale=Math.max(1,(bounds.width*Math.cos(angle)+bounds.height*Math.sin(angle)+120)/width,(bounds.height*Math.cos(angle)+bounds.width*Math.sin(angle)+120)/height);
    const plans=orders.map(order=>wallWindow(order,width,tileHeight,gap));
    wall.style.setProperty('--wall-scale',String(scale));pending.clear();layouts=[];
    const accessible=new Set();
    rows.forEach((row,index)=>{
      const track=row.querySelector('.artwork-track'),plan=plans[index],group=track.firstElementChild;
      const previousCount=group.children.length;
      if(previousCount!==plan.slots.length||!track.dataset.windowed){
        group.replaceChildren(...plan.slots.map(slot=>{
          const button=card(slot.item,slot.ratio,accessible.has(slot.item.id));accessible.add(slot.item.id);return button;
        }));
        const copy=group.cloneNode(true);copy.setAttribute('aria-hidden','true');
        copy.querySelectorAll('button').forEach(button=>{button.tabIndex=-1;button.setAttribute('aria-hidden','true');});
        track.replaceChildren(group,copy);track.dataset.windowed='true';
        
        track.style.setProperty('--row-delay','0s');
      }
      track.style.setProperty('--loop-distance',`-${plan.width}px`);track.style.setProperty('--art-period',`${plan.width/22}s`);
      layouts.push({row,direction:index%2?1:-1,width:plan.width,first:group.firstElementChild,height:tileHeight,slots:plan.slots.map((slot,i)=>({...slot,prepared:false,wasInView:false,aliases:[group.children[i],track.children[1].children[i]]}))});
    });
    wall.dataset.wallCards=String(wall.querySelectorAll('.artwork-card').length);refresh();
  }
  function refresh(){
    if(!visible||document.hidden||dialogs.some(dialog=>dialog.open)||isGalleryAnimating()||reduced.matches)return;
    const rect=section.getBoundingClientRect(),front=panel.getBoundingClientRect(),top=Math.max(header.getBoundingClientRect().bottom,rect.top),bottom=Math.min(innerHeight,rect.bottom);
    if(bottom<=top)return;
    const values=getComputedStyle(wall).transform.match(/matrix(?:3d)?\(([^)]+)\)/)?.[1].split(',').map(Number)||[1,0];
    const [a,b]=values,now=performance.now(),blocked=new Set(),nextExposed=new Set(),incoming=[];
    for(const [id,until] of pending)if(until>now)blocked.add(id);else pending.delete(id);
    const intersects=(x,y,w,h)=>x+w/2>-20&&x-w/2<innerWidth+20&&y+h/2>top-20&&y-h/2<bottom+20;
    // Toutes les lectures de géométrie précèdent le remplacement des vignettes.
    const positions=layouts.map(layout=>layout.first.getBoundingClientRect());
    layouts.forEach((layout,index)=>{
      const first=positions[index],cx=first.x+first.width/2,cy=first.y+first.height/2,firstWidth=layout.slots[0].width;
      const paused=layout.row.classList.contains('is-hover-paused')||layout.row.classList.contains('is-focus-paused');
      for(const slot of layout.slots){
        const id=slot.aliases[0].dataset.artwork,w=Math.abs(a)*slot.width+Math.abs(b)*layout.height,h=Math.abs(b)*slot.width+Math.abs(a)*layout.height;
        let inView=false,soon=false;
        for(let copy=0;copy<2;copy++){
          const dx=slot.start+(slot.width-firstWidth)/2+copy*layout.width,x=cx+dx*a,y=cy+dx*b;
          if(intersects(x,y,w,h))inView=true;
          if(intersects(x+layout.direction*88*a,y+layout.direction*88*b,w,h))soon=true;
          if(x>0&&x<innerWidth&&y>top&&y<bottom&&!(x>front.left&&x<front.right&&y>front.top&&y<front.bottom))nextExposed.add(id);
        }
        if(inView)blocked.add(id);
        if(slot.wasInView&&!inView){slot.prepared=false;pending.delete(id);}
        if(!paused&&!inView&&soon&&!slot.prepared)incoming.push(slot);
        slot.wasInView=inView;
      }
    });
    for(const id of nextExposed){if(!exposed.has(id)){const previous=seen.get(id);seen.set(id,{count:(previous?.count||0)+1,time:now});}pending.delete(id);}
    exposed=nextExposed;wall.dataset.wallExposed=[...seen.keys()].join(',');
    for(const slot of incoming){
      const item=nextWallItem(queue,blocked,seen);if(!item)continue;
      slot.prepared=true;blocked.add(item.id);pending.set(item.id,now+20000);
      slot.aliases.forEach(button=>assign(button,item));
    }
  }
  function sync(){
    const running=visible&&!document.hidden&&!reduced.matches&&!dialogs.some(dialog=>dialog.open);
    section.classList.toggle('ribbons-running',running);
    if(running&&!timer){refresh();timer=setInterval(refresh,350);}
    if(!running&&timer){clearInterval(timer);timer=0;}
  }
  function resize(){if(!resizeFrame&&!isGalleryAnimating())resizeFrame=requestAnimationFrame(size);}
  rows.forEach(row=>{
    row.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch'&&!dialogs.some(dialog=>dialog.open)&&performance.now()>resumeUntil)row.classList.add('is-hover-paused');});
    row.addEventListener('pointerleave',()=>row.classList.remove('is-hover-paused'));
    row.addEventListener('focusin',event=>{if(performance.now()>resumeUntil&&event.target.matches(':focus-visible'))row.classList.add('is-focus-paused');});
    row.addEventListener('focusout',event=>{if(!row.contains(event.relatedTarget))row.classList.remove('is-focus-paused');});
  });
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{rootMargin:'100px 0px'}).observe(section);
  if('ResizeObserver'in window)new ResizeObserver(resize).observe(section);
  for(const dialog of dialogs)new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  window.addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  size();
  return {resize,sync,resume(){resumeUntil=performance.now()+700;rows.forEach(row=>row.classList.remove('is-hover-paused','is-focus-paused'));sync();}};
}

return {initArtworkWall};
})();
__modules["lib/durations.mjs"]=(()=>{
function currentMonth(date = new Date()) {
  const parts = new Intl.DateTimeFormat('fr-FR', {timeZone:'Europe/Paris',year:'numeric',month:'2-digit'}).formatToParts(date);
  return `${parts.find(p=>p.type==='year').value}-${parts.find(p=>p.type==='month').value}`;
}
function monthIndex(value) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value ?? '')) throw new TypeError('Mois attendu au format YYYY-MM.');
  const [year,month] = value.split('-').map(Number);
  return year * 12 + month - 1;
}
function monthsBetween(startMonth, endMonth, today = currentMonth()) {
  const months = monthIndex(endMonth || today) - monthIndex(startMonth);
  if (months < 0) throw new RangeError('La fin précède le début.');
  return months;
}
function formatDuration(months) {
  if (!Number.isInteger(months) || months < 0) throw new RangeError('Durée attendue en mois entiers positifs ou nuls.');
  const years = Math.floor(months/12), rest = months%12;
  if (!years) return `${rest} mois`;
  return `${years} ${years===1?'an':'ans'}${rest ? ` et ${rest} mois` : ''}`;
}
function experienceDuration(experience, today = currentMonth()) {
  // The owner confirmed that past durations must follow the CV. No start/end months are invented.
  if (experience.startMonth) return formatDuration(monthsBetween(experience.startMonth, experience.endMonth, today));
  if (Number.isInteger(experience.dureeMoisCv)) return formatDuration(experience.dureeMoisCv);
  return '';
}
function experiencePeriod(experience) {
  if (!experience.startMonth) return experience.periodeCv || '';
  const first = experience.startMonth.slice(0,4);
  if (!experience.endMonth) return `${first} — aujourd’hui`;
  const last = experience.endMonth.slice(0,4);
  return first===last ? first : `${first} — ${last}`;
}

return {currentMonth,monthIndex,monthsBetween,formatDuration,experienceDuration,experiencePeriod};
})();
__modules["lib/progress.mjs"]=(()=>{
const clamp = value => Math.min(1,Math.max(0,value));
const pageProgress = (scrollY,documentHeight,viewportHeight) => documentHeight<=viewportHeight ? 0 : clamp(scrollY/(documentHeight-viewportHeight));
const timelineProgress = (top,height,readingLine) => height>0 ? clamp((readingLine-top)/height) : 0;
const showBackToTop = scrollY => scrollY>=40;
function milestoneProgress(centers,readingLine){
  let currentIndex=-1;
  centers.forEach((center,index)=>{if(center<=readingLine)currentIndex=index;});
  const span=centers.length>1?centers.at(-1)-centers[0]:0;
  const ratio=span<=0?0:clamp((readingLine-centers[0])/span);
  return {currentIndex,ratio};
}

return {clamp,pageProgress,timelineProgress,showBackToTop,milestoneProgress};
})();
__modules["lib/client/progress.mjs"]=(()=>{
const {experienceDuration,currentMonth}=__modules["lib/durations.mjs"];

const {pageProgress,milestoneProgress,showBackToTop}=__modules["lib/progress.mjs"];

function initProgress({experiences,reduced,beforeResize}){
  const header=document.getElementById('site-header'),stage=document.getElementById('experience-stage'),list=document.getElementById('experience-list');
  const details=[...document.querySelectorAll('.experience')],markers=details.map(item=>item.querySelector('.timeline-marker'));
  const global=document.getElementById('global-progress'),topButton=document.getElementById('back-to-top'),nav=document.getElementById('main-nav');
  const rail=list.querySelector('.timeline-rail'),fill=document.getElementById('timeline-progress'),portrait=document.querySelector('.portrait-slot');
  const sections=['presentation','experiences','competences','atouts','formations','realisations','contact'].map(id=>({id,node:document.getElementById(id)}));
  const web=[...document.querySelectorAll('[data-web-practice]')],durationNodes=experiences.map(x=>document.querySelector(`[data-duration="${x.id}"]`));
  let frame=0,dirty=true,measurements=null,previousMonth=currentMonth(),currentSection='',currentIndex=-2;
  function durations(){experiences.forEach((x,i)=>{durationNodes[i].textContent=experienceDuration(x);});}
  function measure(y){
    const listRect=list.getBoundingClientRect(),transform=getComputedStyle(stage).transform;
    const entranceOffset=transform==='none'?0:new DOMMatrixReadOnly(transform).m42;
    const centers=markers.map(marker=>{const r=marker.getBoundingClientRect();return r.top+r.height/2+y-entranceOffset;});
    const portraitRect=portrait?.getBoundingClientRect();
    return {centers,listTop:listRect.top+y-entranceOffset,totalHeight:document.documentElement.scrollHeight,sectionTops:sections.map(s=>s.node.getBoundingClientRect().top+y),portrait:portraitRect?{top:portrait.offsetParent.getBoundingClientRect().top+portrait.offsetTop+y,height:portrait.offsetHeight}:null,web:web.map(node=>{const r=node.getBoundingClientRect();return {top:r.top+y,height:r.height};})};
  }
  function paint(){
    frame=0;const y=scrollY,h=innerHeight,headerBottom=header.getBoundingClientRect().bottom;
    if(dirty||!measurements){measurements=measure(y);dirty=false;}
    const m=measurements,amount=pageProgress(y,m.totalHeight,h),readingLine=Math.max(headerBottom+60,h*.5);
    const milestone=milestoneProgress(m.centers.map(center=>center-y),readingLine);
    let selected=0;m.sectionTops.forEach((top,index)=>{if(top-y<=headerBottom+130)selected=index;});
    if(y>40&&y>=m.totalHeight-h-2)selected=sections.length-1;
    // Aucune lecture de disposition après cette ligne.
    global.style.transform=`scaleX(${amount})`;global.dataset.progress=amount.toFixed(4);topButton.hidden=!showBackToTop(y);header.classList.toggle('is-compact',y>=40);
    if(m.centers.length){
      rail.style.top=(m.centers[0]-m.listTop)+'px';rail.style.height=Math.max(0,m.centers.at(-1)-m.centers[0])+'px';
      fill.style.transform=`scaleY(${milestone.ratio})`;fill.dataset.progress=milestone.ratio.toFixed(4);
      if(currentIndex!==milestone.currentIndex){currentIndex=milestone.currentIndex;details.forEach((item,index)=>{item.classList.toggle('is-passed',index<=currentIndex);item.classList.toggle('is-current',index===currentIndex);});}
    }
    if(m.portrait){const raw=reduced.matches?0:Math.max(0,Math.min(1,(headerBottom+36-m.portrait.top+y)/(m.portrait.height*.82)));portrait.style.setProperty('--portrait-exit',raw*raw*(3-2*raw));}
    web.forEach((node,index)=>{const r=m.web[index],progress=reduced.matches?1:Math.min(1,Math.max(0,(h*.9-r.top+y)/(r.height+h*.05)));node.style.setProperty('--web-progress',progress);});
    const id=sections[selected].id;
    if(id!==currentSection){currentSection=id;nav.querySelectorAll('a').forEach(link=>{if(link.hash==='#'+id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});}
    if(currentMonth()!==previousMonth){durations();previousMonth=currentMonth();}
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
  function invalidate(){dirty=true;schedule();}
  function positionButton(){if(innerWidth>960){const bounds=document.querySelector('.header-inner').getBoundingClientRect();topButton.style.left=Math.round(bounds.right+12)+'px';topButton.style.right='auto';}else{topButton.style.left='auto';topButton.style.right='12px';}}
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',()=>{beforeResize();positionButton();invalidate();},{passive:true});
  window.addEventListener('load',invalidate);window.addEventListener('focus',()=>{durations();invalidate();});
  header.addEventListener('transitionend',invalidate);
  if('ResizeObserver'in window){const observer=new ResizeObserver(invalidate);observer.observe(stage);observer.observe(document.body);}
  positionButton();durations();invalidate();return {schedule:invalidate,durations};
}

return {initProgress};
})();
__modules["lib/client/selections.mjs"]=(()=>{
const {escapeHTML:e,icon,inlineEmphasis}=__modules["lib/render.mjs"];

function initSelections({skills,facets,experiences,reduced,reveal}){
let resetSkillRotation=()=>{},resetFacetRotation=()=>{};
function selectSkill(id,{focus=false}={}){
  const skill=skills.find(x=>x.id===id);if(!skill)return;
  if(document.querySelector('[data-skill][aria-selected=true]')?.dataset.skill===id){if(focus)document.getElementById('competence-'+id).focus();return;}
  document.querySelectorAll('[data-skill]').forEach(b=>{const selected=b.dataset.skill===id;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;if(selected&&focus)b.focus();});
  const region=document.getElementById('skill-panel');region.setAttribute('aria-labelledby','competence-'+id);
  region.innerHTML=`<div class="skill-panel-copy"><p class="eyebrow">${e(skill.titre)}</p><h3>${e(skill.intitule||skill.titre)}</h3><p class="skill-description">${inlineEmphasis(skill.texte)}</p><ul>${(skill.applications||[]).map(x=>`<li>${inlineEmphasis(x)}</li>`).join('')}</ul><div class="skill-connections">${(skill.experiences||[]).map(id=>{const x=experiences.find(p=>p.id===id);return x?`<a href="#poste-${e(id)}" data-go-experience="${e(id)}">${e(x.titre)} ${icon('arrow')}</a>`:'';}).join('')}</div></div>`;reveal(region.querySelector('.skill-panel-copy'));
  resetSkillRotation();
}
document.querySelectorAll('[data-skill]').forEach((button,i)=>{
  button.addEventListener('click',()=>selectSkill(button.dataset.skill));
  button.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')selectSkill(button.dataset.skill);});
  button.addEventListener('keydown',event=>{let n;if(['ArrowDown','ArrowRight'].includes(event.key))n=(i+1)%skills.length;if(['ArrowUp','ArrowLeft'].includes(event.key))n=(i-1+skills.length)%skills.length;if(event.key==='Home')n=0;if(event.key==='End')n=skills.length-1;if(n!==undefined){event.preventDefault();selectSkill(skills[n].id,{focus:true});}});
});
const facetDisplay=document.getElementById('creative-display');
function selectFacet(button){
  if(button.getAttribute('aria-pressed')==='true')return;
  const f=facets[Number(button.dataset.facet)];document.querySelectorAll('[data-facet]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  facetDisplay.querySelector('.creative-glyph').textContent=f.mot;document.getElementById('facet-title').textContent=f.titre;document.getElementById('facet-description').innerHTML=inlineEmphasis(f.texte);document.getElementById('facet-details').textContent=f.details.join(' / ');
  const link=document.getElementById('facet-experience');link.href='#poste-'+f.experience;link.dataset.goExperience=f.experience;reveal(facetDisplay);
  resetFacetRotation();
}
document.querySelectorAll('[data-facet]').forEach(button=>{
  button.addEventListener('click',()=>selectFacet(button));
  button.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')selectFacet(button);});
  button.addEventListener('focus',()=>selectFacet(button));
});

// La lecture au survol est prioritaire ; le dernier choix reste affiché au départ de la souris.
function rotatingSelection(container,buttons,selected,select,period){
  let timer=0,visible=false,hovered=false;
  function schedule(){
    clearTimeout(timer);
    const keyboardFocus=container.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
    if(!visible||hovered||keyboardFocus||document.hidden||reduced.matches||buttons.length<2)return;
    timer=setTimeout(()=>{
      const index=buttons.findIndex(selected);
      select(buttons[(index+1)%buttons.length]);
      schedule();
    },period);
  }
  container.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch'){hovered=true;schedule();}});
  container.addEventListener('pointerleave',()=>{hovered=false;schedule();});
  container.addEventListener('focusin',schedule);
  container.addEventListener('focusout',()=>queueMicrotask(schedule));
  if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();},{threshold:.12}).observe(container);
  else{visible=true;schedule();}
  document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',schedule);
  return schedule;
}
resetSkillRotation=rotatingSelection(document.querySelector('.skills-workbench'),[...document.querySelectorAll('[data-skill]')],button=>button.getAttribute('aria-selected')==='true',button=>selectSkill(button.dataset.skill),12000);
resetFacetRotation=rotatingSelection(document.querySelector('.creative-layout'),[...document.querySelectorAll('[data-facet]')],button=>button.getAttribute('aria-pressed')==='true',selectFacet,9000);


return {selectSkill};
}

return {initSelections};
})();
__modules["lib/client/bands.mjs"]=(()=>{
const {icon,domainSymbol}=__modules["lib/render.mjs"];

function initBands({domains,reduced,reveal}){
const band=document.getElementById('polyvalence'),pause=document.getElementById('domain-pause');
let domainIndex=0,bandPaused=false,bandVisible=true,bandFocus=false,bandHover=false,domainElapsed=0,domainFrame=0,domainLast=0,bandRunning=false;
function chooseDomain(index){
  domainIndex=index;domainElapsed=0;band.style.setProperty('--domain-progress','0');const d=domains[index],link=document.getElementById('domain-current');document.getElementById('domain-pictogram').innerHTML=domainSymbol(d.icone||'users');link.href='#'+d.ancre;link.dataset.goSkill=d.ancre.replace('competence-','');
  document.getElementById('domain-title').textContent=d.titre;document.getElementById('domain-description').textContent=d.texte;document.getElementById('domain-number').textContent=String(index+1).padStart(2,'0');
  document.querySelectorAll('[data-domain]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.domain)===index)));reveal(link,600);
}
function tickDomain(now){
  domainFrame=0;if(!bandRunning)return;
  domainElapsed+=Math.min(100,now-domainLast);domainLast=now;
  if(domainElapsed>=3800)chooseDomain((domainIndex+1)%domains.length);
  band.style.setProperty('--domain-progress',String(Math.min(1,domainElapsed/3800)));
  domainFrame=requestAnimationFrame(tickDomain);
}
function runBand(){
  bandRunning=!bandPaused&&!reduced.matches&&bandVisible&&!bandFocus&&!bandHover&&!document.hidden;
  band.dataset.running=String(bandRunning);
  if(bandRunning&&!domainFrame){domainLast=performance.now();domainFrame=requestAnimationFrame(tickDomain);}
  if(!bandRunning&&domainFrame){cancelAnimationFrame(domainFrame);domainFrame=0;}
}
document.querySelectorAll('[data-domain]').forEach(b=>b.addEventListener('click',()=>{chooseDomain(Number(b.dataset.domain));runBand();}));
pause.addEventListener('click',()=>{bandPaused=!bandPaused;pause.setAttribute('aria-pressed',String(bandPaused));pause.setAttribute('aria-label',bandPaused?'Animer le bandeau':'Mettre le bandeau en pause');pause.innerHTML=icon(bandPaused?'play':'pause');runBand();});
band.addEventListener('mouseenter',()=>{bandHover=true;runBand();});band.addEventListener('mouseleave',()=>{bandHover=false;runBand();});
band.addEventListener('focusin',()=>{bandFocus=true;runBand();});band.addEventListener('focusout',event=>{if(!band.contains(event.relatedTarget)){bandFocus=false;runBand();}});
document.addEventListener('visibilitychange',runBand);reduced.addEventListener('change',runBand);
if('IntersectionObserver'in window)new IntersectionObserver(entries=>{bandVisible=entries[0].isIntersecting;runBand();},{threshold:.1}).observe(band);runBand();

const ticker=document.getElementById('ruban-creatif');
if(ticker){
  let tickerPaused=false,tickerVisible=true;
  const group=ticker.querySelector('.ticker-group'),copy=ticker.querySelector('.ticker-copy');
  const source=[...group.children];
  const sizeTicker=()=>{
    let extended=false;
    while(group.getBoundingClientRect().width<ticker.getBoundingClientRect().width){
      source.forEach(item=>{const clone=item.cloneNode(true);clone.setAttribute('aria-hidden','true');group.append(clone);});extended=true;
    }
    if(extended)copy.replaceChildren(...[...group.children].map(item=>item.cloneNode(true)));
    const width=group.getBoundingClientRect().width;
    ticker.style.setProperty('--ticker-duration',Math.max(8,width/90)+'s');
  };
  const syncTicker=()=>{ticker.dataset.running=String(!tickerPaused&&tickerVisible&&!document.hidden&&!reduced.matches);};
  ticker.addEventListener('keydown',event=>{if(event.code==='Space'){event.preventDefault();tickerPaused=!tickerPaused;syncTicker();}});
  if('IntersectionObserver'in window)new IntersectionObserver(entries=>{tickerVisible=entries[0].isIntersecting;syncTicker();}).observe(ticker);
  if('ResizeObserver'in window)new ResizeObserver(sizeTicker).observe(group);
  window.addEventListener('resize',sizeTicker,{passive:true});
  document.addEventListener('visibilitychange',syncTicker);reduced.addEventListener('change',syncTicker);sizeTicker();syncTicker();
}



}

return {initBands};
})();
__modules["lib/scroll.mjs"]=(()=>{
const {clamp}=__modules["lib/progress.mjs"];

const gaugeTiming=(index,duration=1850,stagger=190)=>({duration,delay:180+index*stagger});
const sequenceProgress=(elapsed,index,duration=1850,stagger=190)=>{const timing=gaugeTiming(index,duration,stagger);return clamp((elapsed-timing.delay)/timing.duration);};

return {gaugeTiming,sequenceProgress};
})();
__modules["lib/client/entrances.mjs"]=(()=>{
const {gaugeTiming}=__modules["lib/scroll.mjs"];

function initEntrances({reduced,scheduleProgress}){
let portraitEntrance=null;const stage=document.getElementById('experience-stage'),portraitFrame=document.querySelector('.portrait-composition');
const toolMotions=new Map(),narrowTools=matchMedia('(max-width: 700px)'),stackedTraining=matchMedia('(max-width: 960px)');
function paintTool(app,complete){
  app.querySelector('.tool-rail>i').style.clipPath=complete?'inset(0% 0 0)':'inset(100% 0 0)';
  app.querySelectorAll('.tool-node-active').forEach(node=>node.style.opacity=complete?'1':'0');
}
function measureToolLevels(app){
  const rail=app.querySelector('.tool-rail').getBoundingClientRect();if(!rail.height)return;
  app.querySelectorAll('.tool-level').forEach(level=>{
    const node=level.querySelector('.tool-node').getBoundingClientRect();
    const progress=Math.max(0,Math.min(1,(rail.bottom-node.top-node.height/2)/rail.height));
    level.dataset.level=String(progress);level.style.setProperty('--node-level',String(progress));
  });
}
function animateTool(app,visible){
  const previous=toolMotions.get(app);
  if(previous){previous.fill?.cancel();previous.entrance?.cancel();previous.milestones.forEach(animation=>animation.cancel());toolMotions.delete(app);}
  app.classList.toggle('is-visible',visible);paintTool(app,false);
  if(!visible)return;
  measureToolLevels(app);
  if(reduced.matches){paintTool(app,true);return;}
  const index=narrowTools.matches?0:Number(app.style.getPropertyValue('--card-index'));
  const {delay,duration}=gaugeTiming(index);
  const entrance=app.animate([{opacity:0,transform:'translate3d(-15px,56px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:900,delay:index*110,easing:'cubic-bezier(.2,.55,.3,1)',fill:'backwards'});
  const fill=app.querySelector('.tool-rail>i').animate([{clipPath:'inset(100% 0 0)'},{clipPath:'inset(0% 0 0)'}],{duration,delay,easing:'linear',fill:'both'});
  // Opacité native uniquement : aucun changement de texte, de classe ou d'ombre au passage du remplissage.
  const milestones=[...app.querySelectorAll('.tool-level')].map(level=>level.querySelector('.tool-node-active').animate([{opacity:0},{opacity:.88}],{duration:220,delay:delay+duration*Number(level.dataset.level),easing:'ease-out',fill:'both'}));
  toolMotions.set(app,{fill,entrance,milestones});
}
document.querySelectorAll('.skill-list>button,.skill-panel,.creative-switches,.creative-display,.gallery-item,.intro-text').forEach(element=>element.setAttribute('data-reveal',''));
document.querySelectorAll('[data-reveal]').forEach(element=>[...element.children].forEach((child,index)=>child.style.setProperty('--item-index',index)));
if('IntersectionObserver'in window){
  const entranceTargets=new Map();
  const entrance=new IntersectionObserver(entries=>entries.forEach(entry=>{
    const target=entranceTargets.get(entry.target);
    if(target.matches('.training-groups')){if(!stackedTraining.matches)target.querySelectorAll('.training-slot').forEach(card=>card.classList.toggle('is-visible',entry.isIntersecting));}
    else if(!target.matches('[data-reveal-card]')||stackedTraining.matches)target.classList.toggle('is-visible',entry.isIntersecting);
  }),{threshold:.1,rootMargin:'0px 0px -6% 0px'});
  // Une fiche ouverte peut dépasser dix écrans : toute intersection garde le parcours visible.
  // Observer le parent fixe évite que le déplacement animé modifie son propre déclenchement.
  const stageEntrance=new IntersectionObserver(entries=>entries.forEach(entry=>stage.classList.toggle('is-visible',entry.isIntersecting)),{threshold:0,rootMargin:'0px 0px -6% 0px'});
  stageEntrance.observe(stage.parentElement);
  const observeEntrances=()=>{entrance.disconnect();entranceTargets.clear();document.querySelectorAll('[data-reveal],[data-reveal-block],[data-reveal-card],.training-groups').forEach(element=>{if(element===stage)return;entranceTargets.set(element,element);entrance.observe(element);});};
  observeEntrances();stackedTraining.addEventListener('change',observeEntrances);
  const tools=new IntersectionObserver(entries=>entries.forEach(entry=>animateTool(entry.target.querySelector('.tool-graph'),entry.isIntersecting)),{threshold:.12});
  document.querySelectorAll('.tool-card-slot').forEach(element=>tools.observe(element));
  document.documentElement.classList.add('motion-enabled');
}else document.querySelectorAll('.tool-graph').forEach(app=>paintTool(app,true));
stage.addEventListener('transitionend',scheduleProgress);
document.querySelectorAll('.training-card').forEach(card=>card.addEventListener('toggle',scheduleProgress));
reduced.addEventListener('change',()=>{portraitEntrance?.cancel();document.querySelectorAll('.tool-graph').forEach(app=>animateTool(app,app.classList.contains('is-visible')));scheduleProgress();});

if(portraitFrame&&'IntersectionObserver'in window){
  new IntersectionObserver(entries=>{
    if(entries[0].isIntersecting&&!reduced.matches){
      portraitEntrance?.cancel();
      portraitEntrance=portraitFrame.animate([{opacity:0,transform:'translate3d(0,24px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:850,easing:'cubic-bezier(.2,.6,.3,1)'});
    }
  }).observe(document.getElementById('presentation'));
}



}

return {initEntrances};
})();
__modules["lib/rebound.mjs"]=(()=>{
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};

// Une seule horloge pour le tracé, sa pointe et leur disparition commune.
function reboundFrame(elapsed,bounce=.4){
  const t=((elapsed%5600)+5600)%5600/5600;
  const progress=t<.1?0:t<.38?bounce*Math.pow((t-.1)/.28,1.7):t<.68?bounce+(1-bounce)*(1-Math.pow(1-(t-.38)/.3,2.6)):1;
  const erased=smooth((t-.8)/.14),headErased=smooth((t-.92)/.06);
  const opacity=t<.1?smooth((t-.06)/.04):t<.98?1:0;
  const impact=t<.38?0:t<.405?smooth((t-.38)/.025):t<.44?1:1-smooth((t-.44)/.09);
  return {progress,erased,headErased,opacity,impact};
}

return {reboundFrame};
})();
__modules["lib/client/decorations.mjs"]=(()=>{
const {reboundFrame}=__modules["lib/rebound.mjs"];

function initDecorations({reduced}){
// L'état de survol passe d'une carte à la suivante, puis laisse le geste de l'utilisateur prioritaire.
const qualityRow=document.querySelector('.qualities-row'),qualityCards=[...document.querySelectorAll('.quality')];
let qualityTimer=0,qualityIndex=0,qualityVisible=false,qualityHovered=false;
function stopQualitySpotlight(){clearInterval(qualityTimer);qualityTimer=0;qualityCards.forEach(card=>card.classList.remove('is-spotlit'));}
function syncQualitySpotlight(){
  qualityRow?.classList.toggle('is-in-view',qualityVisible&&!document.hidden&&!reduced.matches);
  stopQualitySpotlight();
  if(!qualityVisible||qualityHovered||reduced.matches||document.hidden||!qualityCards.length)return;
  qualityIndex=0;qualityCards[qualityIndex].classList.add('is-spotlit');
  qualityTimer=setInterval(()=>{qualityCards[qualityIndex].classList.remove('is-spotlit');qualityIndex=(qualityIndex+1)%qualityCards.length;qualityCards[qualityIndex].classList.add('is-spotlit');},4200);
}
if(qualityRow){
  if('IntersectionObserver'in window)new IntersectionObserver(entries=>{qualityVisible=entries[0].isIntersecting;syncQualitySpotlight();},{threshold:.2}).observe(qualityRow);
  qualityRow.addEventListener('pointerenter',()=>{qualityHovered=true;syncQualitySpotlight();});
  qualityRow.addEventListener('pointerleave',()=>{qualityHovered=false;syncQualitySpotlight();});
  qualityRow.addEventListener('focusin',()=>{qualityHovered=true;syncQualitySpotlight();});
  qualityRow.addEventListener('focusout',event=>{if(!qualityRow.contains(event.relatedTarget)){qualityHovered=false;syncQualitySpotlight();}});
  document.addEventListener('visibilitychange',syncQualitySpotlight);reduced.addEventListener('change',syncQualitySpotlight);
}

// La fenêtre suit la position réelle du i dans la police du SVG, sans déplacer son point.
function alignNameDot(){
  const glyph=document.getElementById('name-glyph-first'),windows=document.querySelectorAll('[data-name-dot-window],[data-name-dot-cutout]');
  if(!glyph||!windows.length||typeof glyph.getExtentOfChar!=='function')return;
  const bounds=glyph.getExtentOfChar(3);
  windows.forEach(window=>{window.setAttribute('x',String(bounds.x-1));window.setAttribute('width',String(bounds.width+2));});
  const ring=document.querySelector('[data-idea-ring]');
  if(ring){
    const context=document.createElement('canvas').getContext('2d');
    context.font=`${glyph.getAttribute('font-weight')} ${glyph.getAttribute('font-size')}px ${glyph.getAttribute('font-family')}`;
    const ink=context.measureText('i'),dot=context.measureText('.'),start=glyph.getStartPositionOfChar(3);
    ring.setAttribute('cx',String(start.x+(ink.actualBoundingBoxRight-ink.actualBoundingBoxLeft)/2));
    ring.setAttribute('cy',String(88-ink.actualBoundingBoxAscent+(dot.actualBoundingBoxAscent+dot.actualBoundingBoxDescent)/2));
    document.querySelectorAll('[data-idea-core]').forEach(core=>{
      core.setAttribute('cx',ring.getAttribute('cx'));
      core.setAttribute('cy',ring.getAttribute('cy'));
    });
  }
}
alignNameDot();window.addEventListener('load',alignNameDot);
if(document.fonts)document.fonts.ready.then(alignNameDot);

// La pointe et le dernier pixel de la ligne utilisent la même abscisse curviligne.
document.querySelectorAll('.career-route-icon').forEach(svg=>{
  const trail=svg.querySelector('.route-trail'),head=svg.querySelector('.route-head');
  const motion=svg.querySelector('.route-motion'),splash=svg.querySelector('.route-splash'),tipWindow=svg.querySelector('.route-tip-window');
  const length=trail.getTotalLength();
  let bounce=.4,lowest=-Infinity;
  for(let i=0;i<=128;i++){
    const y=trail.getPointAtLength(length*i/128).y;
    if(y>lowest){lowest=y;bounce=i/128;}
  }
  let visible=false,request=0,started=0;
  function paint(elapsed){
    const frame=reboundFrame(elapsed,bounce),distance=frame.progress*length;
    const point=trail.getPointAtLength(distance),before=trail.getPointAtLength(Math.max(0,distance-.2)),after=trail.getPointAtLength(Math.min(length,distance+.2));
    const angle=Math.atan2(after.y-before.y,after.x-before.x)*180/Math.PI;
    const visible=reduced.matches?1:Math.max(0,frame.progress-frame.erased);
    trail.style.strokeDasharray=`${100*visible} 201`;
    trail.style.strokeDashoffset=String(-100*frame.erased);
    trail.style.visibility=visible>.00001?'visible':'hidden';
    tipWindow.setAttribute('x',String(-8+11*frame.headErased));
    tipWindow.setAttribute('width',String(11*(1-frame.headErased)));
    head.setAttribute('transform',`translate(${point.x} ${point.y}) rotate(${angle})`);
    motion.style.opacity=String(frame.opacity);
    splash.style.opacity=String(frame.impact*.8);
  }
  function tick(now){paint(now-started);request=requestAnimationFrame(tick);}
  function sync(){
    cancelAnimationFrame(request);paint(0);
    if(visible&&!document.hidden&&!reduced.matches){started=performance.now();request=requestAnimationFrame(tick);}
  }
  // Observer le contenant HTML : la boîte peinte d'un SVG change pendant le dessin.
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.1}).observe(svg.closest('.career-anchor'));
  document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  paint(0);
});



}

return {initDecorations};
})();
__modules["lib/client/visibility.mjs"]=(()=>{
function initAnimationVisibility(){
  const targets=[...document.querySelectorAll('.hero,.versatility,.working-qualities,.ticker-band,.education-main,.creative-top')];
  if('IntersectionObserver'in window){
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.dataset.motionVisible=String(entry.isIntersecting)),{rootMargin:'60px'});
    targets.forEach(target=>observer.observe(target));
  }
  const dialogs=[...document.querySelectorAll('dialog')];
  const sync=()=>{document.documentElement.dataset.pageMotion=document.hidden||dialogs.some(dialog=>dialog.open)?'paused':'running';};
  dialogs.forEach(dialog=>new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']}));
  document.addEventListener('visibilitychange',sync);sync();
}

return {initAnimationVisibility};
})();
__modules["app.mjs"]=(()=>{
const {initialState,transition,stateName}=__modules["lib/state.mjs"];

const {icon,projectMarkup,mediaMarkup}=__modules["lib/render.mjs"];

const {projectMedia}=__modules["lib/media.mjs"];

const {initProjectReader}=__modules["lib/client/project-reader.mjs"];

const {initArtworkReader}=__modules["lib/client/artwork-reader.mjs"];

const {initArtworkWall}=__modules["lib/client/artwork-wall.mjs"];

const {initProgress}=__modules["lib/client/progress.mjs"];

const {initSelections}=__modules["lib/client/selections.mjs"];

const {initBands}=__modules["lib/client/bands.mjs"];

const {initEntrances}=__modules["lib/client/entrances.mjs"];

const {initDecorations}=__modules["lib/client/decorations.mjs"];

const {initAnimationVisibility}=__modules["lib/client/visibility.mjs"];

const data=JSON.parse(document.getElementById('portfolio-data').textContent);
const {experiences,projects,skills,domains,facets,creations=[]}=data;
const stage=document.getElementById('experience-stage'),list=document.getElementById('experience-list');
const panel=document.getElementById('project-panel'),panelInner=panel.querySelector('.project-panel-inner');
const details=[...document.querySelectorAll('.experience')];
const mobile=matchMedia('(max-width: 960px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const header=document.getElementById('site-header'),topButton=document.getElementById('back-to-top');
const nav=document.getElementById('main-nav'),menuButton=document.getElementById('menu-toggle');
const dialog=document.getElementById('project-dialog');
const artworkDialog=document.getElementById('artwork-dialog');
let state=initialState(),lastProjectTrigger=null,progressController=null,wallController=null;
function scheduleProgress(){progressController?.schedule();}
function queueArtworkWallSize(){wallController?.resize();}
const animations=new Map(),detailFades=new Map();
function stopMedia(element){element.querySelectorAll('video').forEach(video=>video.pause());}
function reveal(element,duration=360){if(!reduced.matches)element.animate([{opacity:.15,transform:'translateY(14px)'},{opacity:1,transform:'translateY(0)'}],{duration,easing:'cubic-bezier(.22,1,.36,1)'});}
function animateDetail(item,open){
  item.querySelector('summary').setAttribute('aria-expanded',String(open));
  const previous=animations.get(item),start=item.getBoundingClientRect().height;
  if(item.open===open&&!previous)return;
  const body=item.querySelector('.experience-detail'),opacity=Number(getComputedStyle(body).opacity);
  if(previous){previous.cancel();animations.delete(item);item.style.removeProperty('overflow');}
  detailFades.get(item)?.cancel();detailFades.delete(item);
  if(open)item.open=true;
  const end=open?item.getBoundingClientRect().height:item.querySelector('summary').getBoundingClientRect().height+2;
  if(reduced.matches){item.open=open;scheduleProgress();return;}
  const distance=Math.sqrt(Math.abs(end-start));
  const duration=open?Math.min(820,560+distance*4):Math.min(560,340+distance*3);
  item.style.overflow='clip';
  const animation=item.animate([{height:start+'px'},{height:end+'px'}],{duration,easing:'cubic-bezier(.4,0,.2,1)'});
  const fade=body.animate([{opacity:open&&!previous?0:opacity,transform:open?'translateY(6px)':'none'},{opacity:open?1:0,transform:'none'}],{duration:open?440:260,delay:open?80:0,easing:'ease-in-out',fill:open?'backwards':'forwards'});
  detailFades.set(item,fade);
  fade.onfinish=()=>{if(open&&detailFades.get(item)===fade)detailFades.delete(item);};
  animations.set(item,animation);
  animation.onfinish=()=>{
    if(animations.get(item)!==animation)return;
    item.open=open;item.style.removeProperty('overflow');animations.delete(item);
    detailFades.get(item)?.cancel();detailFades.delete(item);scheduleProgress();
  };
}
// Garder le titre choisi sous l’entête pendant la fermeture du poste précédent.
let experienceFocusFrame=0;
function cancelExperienceFocus(){
  cancelAnimationFrame(experienceFocusFrame);experienceFocusFrame=0;document.documentElement.classList.remove('experience-aligning');
}
function focusExperience(item){
  cancelExperienceFocus();
  const summary=item.querySelector('summary');summary.focus({preventScroll:true});
  document.documentElement.classList.add('experience-aligning');
  const started=performance.now(),initialGap=summary.getBoundingClientRect().top-header.getBoundingClientRect().bottom-18;
  const scrollDuration=Math.min(650,380+Math.sqrt(Math.abs(initialGap))*7);
  function align(){
    if(!item.isConnected){cancelExperienceFocus();return;}
    const elapsed=performance.now()-started,t=reduced.matches?1:Math.min(1,elapsed/scrollDuration),ease=t*t*(3-2*t);
    const delta=summary.getBoundingClientRect().top-header.getBoundingClientRect().bottom-18-initialGap*(1-ease);
    if(Math.abs(delta)>.5)window.scrollTo({top:Math.max(0,window.scrollY+delta),behavior:'auto'});
    if(!reduced.matches&&elapsed<1100&&(animations.size||elapsed<scrollDuration+80))experienceFocusFrame=requestAnimationFrame(align);
    else cancelExperienceFocus();
  }
  align();
}
['wheel','touchmove','pointerdown','keydown'].forEach(type=>window.addEventListener(type,cancelExperienceFocus,{passive:true}));
function mountPanel(){
  const parent=mobile.matches&&state.experienceId?document.querySelector(`#poste-${state.experienceId} .inline-project-slot`):stage;
  if(parent&&panel.parentElement!==parent)parent.append(panel);
}
function applyState(next,{trigger=null,focusProject=false,returnProject=false}={}){
  const previous=state;state=next;
  if(!state.projectId){panel.hidden=true;panel.inert=true;panel.setAttribute('aria-hidden','true');stopMedia(panelInner);panelInner.replaceChildren();stage.classList.remove('has-project');}
  mountPanel();
  if(state.projectId){
    if(previous.projectId!==state.projectId||!panelInner.children.length){
      const project=projects.find(p=>p.id===state.projectId);
      stopMedia(panelInner);panelInner.innerHTML=`<div class="panel-topline"><span class="eyebrow">Réalisation associée</span><button type="button" class="close-project text-button" data-close-project>Fermer ${icon('close')}</button></div>${projectMarkup(project)}`;
      panelInner.querySelector('.project-heading h3').id='selected-project-title';panel.setAttribute('aria-labelledby','selected-project-title');
      reveal(panelInner);
    }
    panel.hidden=false;panel.inert=false;panel.setAttribute('aria-hidden','false');stage.classList.add('has-project');
    if(previous.projectId!==state.projectId)panelInner.scrollTop=0;
  }
  details.forEach(item=>animateDetail(item,item.dataset.experience===state.experienceId));
  stage.dataset.state=stateName(state);
  document.querySelectorAll('[data-project]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.project===state.projectId&&b.dataset.parent===state.experienceId)));
  if(trigger&&state.projectId)lastProjectTrigger=trigger;
  if(focusProject&&state.projectId){panelInner.querySelector('.project-heading h3').focus({preventScroll:true});if(mobile.matches)panel.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});}
  if(returnProject&&lastProjectTrigger?.isConnected)lastProjectTrigger.focus({preventScroll:true});
  scheduleProgress();
}
details.forEach(item=>item.querySelector('summary').addEventListener('click',event=>{event.preventDefault();applyState(transition(state,{type:'experience',id:item.dataset.experience},experiences,projects));focusExperience(item);}));

let galleryId=null;
const galleryAnimations=new Map();
function animateGallery(body,open){
  const end=body.getBoundingClientRect().height;
  if(reduced.matches){if(!open){body.hidden=true;body.replaceChildren();}return;}
  body.style.overflow='clip';
  const animation=body.animate(open?[{height:'0px',opacity:0},{height:end+'px',opacity:1}]:[{height:end+'px',opacity:1},{height:'0px',opacity:0}],{duration:open?420:260,easing:'cubic-bezier(.22,1,.36,1)'});
  galleryAnimations.set(body,animation);
  animation.onfinish=()=>{if(galleryAnimations.get(body)!==animation)return;body.style.removeProperty('overflow');galleryAnimations.delete(body);if(!open){body.hidden=true;body.replaceChildren();}queueArtworkWallSize();scheduleProgress();};
}
function openGallery(id,{focus=false}={}){
  const next=id===galleryId?null:id;galleryId=next;
  document.querySelectorAll('[data-gallery]').forEach(button=>{
    const open=button.dataset.gallery===next,body=document.getElementById(button.getAttribute('aria-controls'));stopMedia(body);
    const animation=galleryAnimations.get(body);if(animation){animation.cancel();galleryAnimations.delete(body);body.style.removeProperty('overflow');}
    button.setAttribute('aria-expanded',String(open));button.querySelector('.strip-action').innerHTML=`${open?'Replier':'Déployer'} ${icon('plus')}`;button.closest('.gallery-item').classList.toggle('is-open',open);
    if(open){const p=projects.find(x=>x.id===next);body.innerHTML=`${projectMarkup(p)}<div class="gallery-navigation"><button type="button" class="text-button" data-gallery-step="-1">← Précédente</button><button type="button" class="text-button" data-close-gallery>Replier ${icon('minus')}</button><button type="button" class="text-button" data-gallery-step="1">Suivante →</button></div>`;body.hidden=false;animateGallery(body,true);if(focus)button.focus({preventScroll:true});}
    else if(next===null&&!body.hidden){animateGallery(body,false);}else{body.hidden=true;body.replaceChildren();}
  });scheduleProgress();
}
function moveMedia(button){
  const content=button.closest('[data-project-content]'),project=projects.find(x=>x.id===content.dataset.projectContent),region=content.querySelector('.project-media');
  const all=projectMedia(project),index=(Number(region.dataset.mediaCurrent)+Number(button.dataset.mediaStep)+all.length)%all.length;
  stopMedia(region);region.dataset.mediaCurrent=String(index);region.innerHTML=mediaMarkup(project,index);reveal(region,250);
  region.querySelector(`[data-media-step="${button.dataset.mediaStep}"]`)?.focus({preventScroll:true});
}

const projectReader=initProjectReader({dialog});

document.addEventListener('click',event=>{
  const target=event.target;
  const p=target.closest('[data-project]');if(p){applyState(transition(state,{type:'project',id:p.dataset.project},experiences,projects),{trigger:p,focusProject:true});return;}
  if(target.closest('[data-close-project]')){applyState({...state,projectId:null},{returnProject:true});return;}
  const close=target.closest('[data-close-experience]');if(close){const item=close.closest('.experience');applyState(initialState());focusExperience(item);return;}
  const g=target.closest('[data-gallery]');if(g){openGallery(g.dataset.gallery);return;}
  const related=target.closest('[data-related-project]');if(related){
    if(state.experienceId&&experiences.find(x=>x.id===state.experienceId)?.realisations.includes(related.dataset.relatedProject))applyState({...state,projectId:related.dataset.relatedProject},{focusProject:true});
    else{galleryId=null;openGallery(related.dataset.relatedProject,{focus:true});document.querySelector(`[data-gallery="${related.dataset.relatedProject}"]`).scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});}return;
  }
  if(target.closest('[data-close-gallery]')){const id=galleryId;openGallery(galleryId);const strip=document.querySelector(`[data-gallery="${id}"]`);strip.focus({preventScroll:true});strip.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});return;}
  const step=target.closest('[data-gallery-step]');if(step){const n=projects.findIndex(x=>x.id===galleryId);const p=projects[(n+Number(step.dataset.galleryStep)+projects.length)%projects.length];galleryId=null;openGallery(p.id,{focus:true});document.querySelector(`[data-gallery="${p.id}"]`).scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});return;}
  const mediaStep=target.closest('[data-media-step]');if(mediaStep){moveMedia(mediaStep);return;}
  const enlarge=target.closest('[data-enlarge]');if(enlarge){const p=projects.find(x=>x.id===enlarge.dataset.enlarge),m=projectMedia(p)[Number(enlarge.dataset.mediaIndex||0)];if(m)projectReader.open(p,m,enlarge);return;}
  const goExperience=target.closest('[data-go-experience]');if(goExperience){event.preventDefault();const id=goExperience.dataset.goExperience;applyState({experienceId:id,projectId:null});focusExperience(document.querySelector(`#poste-${id}`));return;}
  const goSkill=target.closest('[data-go-skill]');if(goSkill){event.preventDefault();selectSkill(goSkill.dataset.goSkill);document.getElementById('competences').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});}
});
const selections=initSelections({skills,facets,experiences,reduced,reveal});
function selectSkill(id){selections.selectSkill(id);}

initBands({domains,reduced,reveal});

function syncTheme(){const dark=document.documentElement.dataset.theme==='sombre',button=document.getElementById('theme-toggle');button.setAttribute('aria-pressed',String(dark));button.setAttribute('aria-label',dark?'Activer le thème clair':'Activer le thème sombre');const favicon=document.getElementById('site-favicon');if(favicon)favicon.href=dark?favicon.dataset.dark:favicon.dataset.light;document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue('--header').trim();}
document.getElementById('theme-toggle').addEventListener('click',()=>{const theme=document.documentElement.dataset.theme==='sombre'?'clair':'sombre';document.documentElement.dataset.theme=theme;try{localStorage.setItem('yazid-portfolio-theme',theme);}catch{}syncTheme();});syncTheme();
function closeMenu(){nav.classList.remove('is-open');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Ouvrir le menu');}
menuButton.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')!=='true';nav.classList.toggle('is-open',open);menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu');});nav.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||dialog.open||artworkDialog?.open)return;
  if(menuButton.getAttribute('aria-expanded')==='true'){event.preventDefault();closeMenu();menuButton.focus({preventScroll:true});return;}
  if(state.projectId)applyState({...state,projectId:null},{returnProject:true});else closeMenu();
});
topButton.addEventListener('click',()=>window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'}));
progressController=initProgress({experiences,reduced,beforeResize:()=>{animations.forEach(a=>a.finish());galleryAnimations.forEach(a=>a.finish());}});
mobile.addEventListener('change',()=>{mountPanel();scheduleProgress();});
initEntrances({reduced,scheduleProgress});
scheduleProgress();

initDecorations({reduced});

initArtworkReader({creations,reduced,onClose:()=>wallController?.resume()});
wallController=initArtworkWall({creations,reduced,isGalleryAnimating:()=>galleryAnimations.size>0});
initAnimationVisibility();

return {};
})();
return __modules["app.mjs"];
})();
