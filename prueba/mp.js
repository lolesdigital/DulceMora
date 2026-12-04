/* Checkout Pro · Dulce Mora */
const dmMpRequestKey='dm_mp_orders_test_v1';
async function dmMpApi(action,data){if(!DM_API_URL)throw Error("Falta conectar Apps Script de prueba.");const r=await fetch(DM_API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,data})});const x=await r.json();if(!x.ok)throw Error(x.error||'No pudimos consultar Mercado Pago.');return x;}
function dmMpRead(){try{return JSON.parse(sessionStorage.getItem(dmMpRequestKey)||'null');}catch(e){return null;}}
function dmMpWrite(v){try{sessionStorage.setItem(dmMpRequestKey,JSON.stringify(v));}catch(e){}}
let dmTransferAlias='',dmTransferTitular='',dmAliasLoading=false;
async function dmLoadTransferAlias(){
 if(dmAliasLoading)return;dmAliasLoading=true;dmTransferAlias='';dmTransferTitular='';
 const status=document.getElementById('dmTransferStatus'),row=document.getElementById('dmAliasRow'),retry=document.getElementById('dmAliasRetry');
 row.hidden=true;document.getElementById('dmTitularRow').hidden=true;retry.hidden=true;status.textContent='Cargando datos de transferencia…';
 try{const x=await dmMpApi('paymentConfig',{});dmTransferAlias=String(x.alias||'');if(!dmTransferAlias)throw Error('La transferencia bancaria todavía no está habilitada.');document.getElementById('dmAliasText').textContent=dmTransferAlias;dmTransferTitular=String(x.titular||'');document.getElementById('dmTitularText').textContent=dmTransferTitular;document.getElementById('dmTitularRow').hidden=!dmTransferTitular;row.hidden=false;status.textContent='Transferí el total del pedido al siguiente alias:';}
 catch(e){status.textContent=e.message+' Elegí otro medio de pago o reintentá.';retry.hidden=false;}finally{dmAliasLoading=false;}
}
function dmMpUpdateButton(){const method=document.getElementById('webPago').value,mp=method==='Mercado Pago',transfer=method==='Transferencia';document.getElementById('dmTransferInfo').hidden=!transfer;document.getElementById('dmConfirmBtn').textContent=mp?'Pagar con Mercado Pago':'📲 Confirmar por WhatsApp';document.getElementById('dmPayNote').textContent=mp?'Modo de prueba: vas a abrir Mercado Pago sin registrar una venta real. No uses tarjetas reales.':transfer?'Transferí al alias indicado y adjuntá el comprobante en WhatsApp.':'Al confirmar se abrirá WhatsApp con tu pedido completo 🐾';if(transfer)dmLoadTransferAlias();}
async function dmMpStart(){
 const b=document.getElementById('dmConfirmBtn');if(b.disabled)return;
 const c=dmGetCheckoutData();if(!c.nombre||!c.telefono){alert('Completá nombre y teléfono.');return;}
 if(!cart.length){alert('Tu carrito está vacío.');return;}
 if(c.delivery&&!c.referencia){alert('Completá la referencia de la casa.');goStep(5);return;}
 if(c.delivery&&!dmQuote){alert('Primero calculá el envío.');return;}
 const payload={...dmPayloadPedido().data,items:cart.map(i=>i.kind==='producto'?{id:i.product.id,cantidad:1,precio:Number(i.product.price)}:{id:i.pote.id,cantidad:1,precio:Number(i.price),promo:!!i.promoLabel,gustos:i.gustos.filter(Boolean).map(g=>g.ticketName||g.name).join(', '),toppings:i.toppings.map(t=>t.id)}),total:cart.reduce((s,i)=>s+i.price,0)+costoEnvioActual()};
 const fingerprint=JSON.stringify(payload);let old=dmMpRead();if(old?.paid)old=null;
 if(old&&old.id&&old.fingerprint!==fingerprint){if(!confirm('Ya iniciaste un pago anterior. Verificá que no lo hayas abonado antes de iniciar otro. ¿Continuar?'))return;old=null;}
 const id=old?.id||crypto.randomUUID();dmMpWrite({id,fingerprint});b.disabled=true;b.textContent='Abriendo Mercado Pago…';
 try{const x=await dmMpApi('mpCreate',{...payload,request_id:id});location.assign(x.url);}catch(e){alert(e.message+'\nSi ya habías iniciado el pago, consultá su estado antes de volver a intentar.');}finally{b.disabled=false;dmMpUpdateButton();}
}
function dmMpShow(id){
 const box=document.getElementById('dmMpReturn');box.hidden=false;box.scrollIntoView({behavior:'smooth'});const status=document.getElementById('dmMpStatus'),check=document.getElementById('dmMpCheck'),wa=document.getElementById('dmMpWhatsApp'),note=document.getElementById('dmMpSendNote');
 check.onclick=async()=>{check.disabled=true;status.textContent='Verificando directamente con Mercado Pago…';wa.hidden=true;note.hidden=true;
 try{const x=await dmMpApi('mpStatus',{id});if(x.status==='Pagado'){throw Error('Estado real inesperado en copia de prueba. No se enviará WhatsApp.');}else if(x.status==='Prueba aprobada'){status.textContent='Pago de prueba aprobado. No se registró una venta real ni se envió WhatsApp.';dmMpWrite(null);}else if(['Rechazado','Cancelado','Reembolsado'].includes(x.status)){status.textContent='Pago de prueba: '+x.status+'. Podés iniciar una nueva prueba.';dmMpWrite(null);}else if(['Revisión manual','Registrando'].includes(x.status)){status.textContent='Estamos revisando tu pedido. No vuelvas a pagar. Referencia: '+id;}else{status.textContent='Estado: '+x.status+'. Si ya pagaste, esperá la acreditación y volvé a verificar. Referencia: '+id;}}catch(e){status.textContent=e.message+' · No vuelvas a pagar sin verificar.';}finally{check.disabled=false;}};
 check.click();
}
window.addEventListener('DOMContentLoaded',()=>{
 document.getElementById('webPago').addEventListener('change',dmMpUpdateButton);document.getElementById('dmAliasRetry').onclick=dmLoadTransferAlias;
 document.getElementById('dmCopyAlias').onclick=async()=>{try{await navigator.clipboard.writeText(dmTransferAlias);document.getElementById('dmCopyAlias').textContent='¡Copiado!';}catch(e){alert('Copiá este alias: '+dmTransferAlias);}};
 dmMpUpdateButton();const id=new URLSearchParams(location.search).get('dm_mp');if(id&&/^[a-f0-9-]{36}$/i.test(id))dmMpShow(id);const old=dmMpRead();if(old?.id){const b=document.getElementById('dmMpResume');b.hidden=false;b.onclick=()=>dmMpShow(old.id);}
});
