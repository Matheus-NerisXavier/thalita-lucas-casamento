const $=id=>document.getElementById(id);const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
let state={};async function api(url,data){const r=await fetch(url,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok){const e=Error(j.error);e.status=r.status;throw e}return j}
function node(tag,s,cls){const el=document.createElement(tag);el.textContent=s;if(cls)el.className=cls;return el}
function row(tbody,vals){const tr=document.createElement('tr');for(const v of vals){const td=document.createElement('td');if(v instanceof Node)td.append(v);else td.textContent=v??'';tr.append(td)}tbody.append(tr)}
function empty(tbody,n,msg){const tr=document.createElement('tr'),td=node('td',msg);td.colSpan=n;tr.append(td);tbody.append(tr)}
function action(text,fn){const b=node('button',text,'tiny');b.type='button';b.onclick=fn;return b}
function status(s){$('adminStatus').textContent=s}
function show(s){$('loginPanel').hidden=s;$('dashboard').hidden=!s;$('logout').hidden=!s}
const label={pending:'Pendente',paid:'Confirmado',cancelled:'Cancelado'};
function render(){const {rsvps,gifts,orders,settings}=state;
 $('confirmed').textContent=rsvps.filter(x=>x.attendance==='yes').reduce((a,x)=>a+x.guests,0);
 $('declined').textContent=rsvps.filter(x=>x.attendance==='no').length;
 $('paid').textContent=money(orders.filter(x=>x.status==='paid').reduce((a,x)=>a+x.amount,0));
 $('pending').textContent=money(orders.filter(x=>x.status==='pending').reduce((a,x)=>a+x.amount,0));
 for(const id of ['rsvpRows','giftRows','orderRows'])$(id).textContent='';
 if(!rsvps.length)empty($('rsvpRows'),6,'Nenhuma resposta recebida.');
 for(const x of rsvps)row($('rsvpRows'),[x.name,x.contact,x.attendance==='yes'?'Confirmado':'Não comparecerá',x.guests,x.message,x.created]);
 if(!gifts.length)empty($('giftRows'),5,'Nenhum presente cadastrado.');
 for(const g of gifts)row($('giftRows'),[g.title,money(g.price),g.available+' / '+g.quantity,g.active?'Publicado':'Oculto',action('Editar',()=>{const f=$('giftEdit');for(const k of ['id','title','description','category','quantity'])f.elements[k].value=g[k];f.elements.price.value=(g.price/100).toFixed(2);f.elements.active.checked=!!g.active;f.scrollIntoView({behavior:'smooth'})})]);
 if(!orders.length)empty($('orderRows'),5,'Nenhuma reserva registrada.');
 for(const o of orders){const actions=document.createElement('div');if(o.status==='pending'){actions.append(action('Confirmar Pix',()=>changeOrder(o,'paid')),action('Cancelar',()=>changeOrder(o,'cancelled')))}row($('orderRows'),[o.name+' · '+o.contact,o.gift_title+' · '+o.id,money(o.amount),node('span',label[o.status],'tag '+o.status),actions])}
 $('pixKey').value=settings.pixKey;$('pixRecipient').value=settings.pixRecipient;
}
async function refresh(){try{state=await api('/api/admin/data');show(true);render()}catch(e){if(e.status===401)show(false);else status(e.message)}}
$('login').onsubmit=async e=>{e.preventDefault();try{await api('/api/login',{password:$('password').value});$('password').value='';$('loginStatus').textContent='';await refresh()}catch(e){$('loginStatus').textContent=e.message}};
$('logout').onclick=async()=>{try{await api('/api/admin/logout',{});show(false)}catch(e){status(e.message)}};
for(const b of document.querySelectorAll('.tab'))b.onclick=()=>{for(const v of document.querySelectorAll('.tab')){v.classList.toggle('active',v===b);$(v.dataset.panel).hidden=v!==b}};
$('giftEdit').onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.currentTarget));b.active=e.currentTarget.elements.active.checked;b.price=Math.round(Number(b.price)*100);b.quantity=Number(b.quantity);try{await api('/api/admin/gifts',b);$('giftReset').click();await refresh();status('Presente salvo. O site já está atualizado.')}catch(e){status(e.message)}};
$('giftReset').onclick=()=>{$('giftEdit').reset();$('giftEdit').elements.id.value=''};
$('settings').onsubmit=async e=>{e.preventDefault();try{await api('/api/admin/settings',Object.fromEntries(new FormData(e.currentTarget)));await refresh();status('Configurações salvas.')}catch(e){status(e.message)}};
async function changeOrder(o,s){if(!confirm(s==='paid'?'Você conferiu o crédito deste Pix no extrato?':'Cancelar esta reserva e liberar o presente?'))return;try{await api('/api/admin/order',{id:o.id,status:s});await refresh();status('Status atualizado.')}catch(e){status(e.message)}}
function csv(filename,headers,rows){const cell=v=>{let x=String(v??'');if(/^[=+@\-\t\r]/.test(x))x="'"+x;return '"'+x.replaceAll('"','""')+'"'};const text=[headers,...rows].map(r=>r.map(cell).join(';')).join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}
$('exportRsvp').onclick=()=>csv('presencas.csv',['Nome','Contato','Resposta','Pessoas','Mensagem','Data'],state.rsvps.map(x=>[x.name,x.contact,x.attendance,x.guests,x.message,x.created]));
$('exportOrders').onclick=()=>csv('presentes.csv',['Nome','Contato','Presente','Valor','Status','Referência'],state.orders.map(x=>[x.name,x.contact,x.gift_title,money(x.amount),label[x.status],x.id]));
refresh();
