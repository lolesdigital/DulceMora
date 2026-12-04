/* Dulce Mora · barrios habilitados */
window.DMZones = (() => {
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
 const warning='Si tu barrio no aparece en la lista, por el momento no llegamos a tu zona.';
 function mount(input, list, status, onChange){
  let zones=[], ready=false;
  const match=()=>zones.find(z=>norm(z.name)===norm(input.value));
  const show=()=>{
   list.replaceChildren();
   if(!ready) return;
   const q=norm(input.value);
   const hits=zones.filter(z=>norm(z.name).includes(q));
   for(const z of hits){ const b=document.createElement('button'); b.type='button'; b.className='dm-zone-option'; b.textContent=z.name; b.addEventListener('mousedown',e=>e.preventDefault()); b.addEventListener('click',()=>{input.value=z.name;list.hidden=true;onChange();});list.append(b); }
   list.hidden=!hits.length;
  };
  input.addEventListener('input',()=>{onChange();show();});
  input.addEventListener('focus',show);
  input.addEventListener('blur',()=>{setTimeout(()=>{if(!list.contains(document.activeElement))list.hidden=true;},160);});
  input.addEventListener('keydown',e=>{if(e.key==='Escape') list.hidden=true;if(e.key==='Enter'&&list.children.length===1&&!list.hidden){e.preventDefault();list.children[0].click();}});
  return {match,setZones(v){zones=v.filter(z=>z.active);ready=true;status.textContent=zones.length?warning:'Todavía no hay barrios habilitados para delivery.';onChange();if(document.activeElement===input)show();},fail(){zones=[];ready=false;list.hidden=true;status.textContent='No pudimos cargar las zonas de envío. Reintentá o elegí retiro.';onChange();}};
 }
 return {norm,mount,warning};
})();
