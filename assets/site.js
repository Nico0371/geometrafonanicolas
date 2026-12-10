const btn=document.querySelector('.menu-btn'),nav=document.getElementById('nav');
btn.addEventListener('click',()=>{const o=nav.classList.toggle('open');btn.setAttribute('aria-expanded',o)});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');btn.setAttribute('aria-expanded',false)}));

/* Modulo richieste.
   FORM_ENDPOINT: incollare qui l'indirizzo Formspree (es. https://formspree.io/f/xxxxxxx)
   quando l'account è attivo. Finché è vuoto, il modulo apre l'app di posta del visitatore
   con il messaggio già compilato verso l'email dello studio. */
const FORM_ENDPOINT='https://formspree.io/f/mdeglarr';
const STUDIO_EMAIL='geom.fonanicolas@gmail.com';
const MAX_PAROLE=300;
const contaParole=t=>(t.trim().match(/\S+/g)||[]).length;
(function(){
  const ta=document.getElementById('msg'),out=document.getElementById('msg-count');
  let avvisato=false;
  const agg=()=>{const n=contaParole(ta.value),over=n>MAX_PAROLE;
    out.textContent=n+(n===1?' parola':' parole')+' su '+MAX_PAROLE;
    out.classList.toggle('over',over);
    if(over&&!avvisato){out.setAttribute('role','status');avvisato=true}
    if(!over){out.removeAttribute('role');avvisato=false}
    if(over)ta.setAttribute('aria-invalid','true');else ta.removeAttribute('aria-invalid')};
  ta.addEventListener('input',agg);agg();
})();
document.getElementById('form').addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target,note=document.getElementById('note');
  const nome=f.nome.value.trim(),email=f.email.value.trim(),msg=f.msg.value.trim();
  note.classList.add('show');
  ['nome','email','msg'].forEach(id=>f[id].removeAttribute('aria-invalid'));
  const bad=id=>{f[id].setAttribute('aria-invalid','true');f[id].focus()};
  if(!nome){note.textContent='Inserisci nome e cognome.';bad('nome');return}
  if(!email){note.textContent="Inserisci l'indirizzo email.";bad('email');return}
  if(!msg){note.textContent='Descrivi la tua necessità.';bad('msg');return}
  if(contaParole(msg)>MAX_PAROLE){note.textContent='La descrizione supera le '+MAX_PAROLE+' parole: accorciala per inviare la richiesta.';bad('msg');return}
  if(!/^\S+@\S+\.\S+$/.test(email)){note.textContent="Controlla l'indirizzo email: sembra incompleto.";bad('email');return}
  if(!f.privacy.checked){f.privacy.focus();note.textContent="Per inviare la richiesta conferma di aver letto l'informativa privacy.";return}
  if(f._gotcha.value){return} /* campo trappola per i bot: se compilato la richiesta viene ignorata */
  const dati={nome,email,telefono:f.telefono.value.trim(),servizio:f.servizio.value,budget:f.budget.value,messaggio:msg};
  if(FORM_ENDPOINT){
    try{
      const r=await fetch(FORM_ENDPOINT,{method:'POST',headers:{'Accept':'application/json','Content-Type':'application/json'},
        body:JSON.stringify({...dati,_subject:'Richiesta preventivo – '+dati.servizio,_replyto:dati.email,_gotcha:f._gotcha.value})});
      if(!r.ok)throw 0;
      f.reset();note.textContent='Richiesta inviata. Ti ricontatto al più presto.';
    }catch(err){note.textContent='Invio non riuscito. Scrivi a '+STUDIO_EMAIL+' oppure chiama il 345 995 7047.'}
    return;
  }
  const corpo=`Nome: ${dati.nome}\nEmail: ${dati.email}\nTelefono: ${dati.telefono}\nServizio: ${dati.servizio}\nBudget: ${dati.budget}\n\n${dati.messaggio}`;
  location.href='mailto:'+STUDIO_EMAIL+'?subject='+encodeURIComponent('Richiesta preventivo – '+dati.servizio)+'&body='+encodeURIComponent(corpo);
  note.textContent="Si è aperta la tua app di posta con la richiesta già compilata: premi Invia per spedirla. Se non si apre, scrivi a "+STUDIO_EMAIL+'.';
});

/* Mappa 3D: MapLibre + OpenFreeMap (dati OpenStreetMap) + rilievo AWS Terrain Tiles */
(function(){
  const box=document.getElementById('map'),fb=document.getElementById('map-fallback');
  let ok=false;
  const fallback=()=>{if(ok)return;box.hidden=true;fb.hidden=false};
  if(!window.maplibregl){fallback();return}
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let map;
  try{
    map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',
      center:[10.25,46.04],zoom:8.8,pitch:still?60:20,bearing:still?-18:0,maxPitch:75,
      cooperativeGestures:true,attributionControl:{compact:true}});
  }catch(e){fallback();return}
  map.on('error',()=>{if(!ok)fallback()});
  setTimeout(fallback,10000);
  map.on('load',()=>{
    ok=true;
    const dem={type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,maxzoom:13,attribution:'Rilievo: Terrain Tiles (AWS Open Data)'};
    map.addSource('dem',dem);map.addSource('dem-hs',dem);
    const firstSymbol=(map.getStyle().layers.find(l=>l.type==='symbol')||{}).id;
    map.addLayer({id:'rilievo',type:'hillshade',source:'dem-hs',paint:{'hillshade-shadow-color':'#16263D','hillshade-highlight-color':'#FFFFFF','hillshade-exaggeration':0.45}},firstSymbol);
    map.setTerrain({source:'dem',exaggeration:1.5});
    map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'top-right');
    const places=[
      ['Malonno – studio',10.317,46.117,'home'],['Ponte di Legno',10.509,46.259],['Edolo',10.333,46.178],
      ['Breno',10.303,45.957],['Darfo Boario Terme',10.183,45.880],['Pisogne',10.107,45.808],
      ];
    places.forEach(([n,lng,lat,c])=>{const el=document.createElement('div');el.className='pin'+(c?' '+c:'');el.textContent=n;
      new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat([lng,lat]).addTo(map)});
    if(!still) map.flyTo({center:[10.25,46.04],zoom:9.3,pitch:62,bearing:-18,duration:4000,essential:false});
  });
})();
