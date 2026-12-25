const $=id=>document.getElementById(id);
const preview=document.documentElement.dataset.preview==='true'||location.hostname.endsWith('.github.io');
const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
async function api(url,data){if(preview)throw Error('Operação indisponível na prévia.');const r=await fetch(url,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error||'Não foi possível concluir.');return j}
if(preview){document.querySelectorAll('.preview-note').forEach(e=>e.hidden=false)}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const gate=$('inviteGate');
if(gate){
  const enter=$('enterWedding'),card=$('openedCard'),close=$('closeInvite'),cover=$('openInviteCover'),openAction=$('openInviteAction'),actionLabel=$('inviteActionLabel');
  let opener, animationTimer, closingTimer;
  const reset=()=>{
    clearTimeout(animationTimer);clearTimeout(closingTimer);
    gate.classList.remove('viewer-opening','viewer-opened','viewer-closing');
    card.setAttribute('aria-hidden','true');cover.disabled=false;cover.removeAttribute('aria-hidden');cover.setAttribute('aria-expanded','false');
    actionLabel.textContent='Desatar o laço';openAction.hidden=false;openAction.disabled=false;openAction.setAttribute('aria-expanded','false');enter.hidden=true;
  };
  const finish=()=>{
    clearTimeout(animationTimer);
    if(!gate.open||gate.classList.contains('viewer-closing'))return;
    const done=()=>{gate.close();reset();document.body.classList.remove('invite-active');opener?.focus({preventScroll:true})};
    if(reducedMotion){done();return}
    gate.classList.add('viewer-closing');closingTimer=setTimeout(done,180);
  };
  const reveal=()=>{
    if(!gate.open||gate.classList.contains('viewer-closing')||gate.classList.contains('viewer-opened'))return;
    clearTimeout(animationTimer);gate.classList.add('viewer-opened');card.removeAttribute('aria-hidden');
    cover.setAttribute('aria-hidden','true');openAction.hidden=true;enter.hidden=false;enter.focus({preventScroll:true});
  };
  const openCover=()=>{
    if(!gate.open||gate.classList.contains('viewer-opening')||gate.classList.contains('viewer-opened')||gate.classList.contains('viewer-closing'))return;
    cover.disabled=true;openAction.disabled=true;cover.setAttribute('aria-expanded','true');openAction.setAttribute('aria-expanded','true');
    actionLabel.textContent='Abrindo o convite…';gate.classList.add('viewer-opening');animationTimer=setTimeout(reveal,reducedMotion?300:3260);
  };
  const show=e=>{
    opener=e.currentTarget;reset();
    gate.showModal();document.body.classList.add('invite-active');openAction.focus({preventScroll:true});
  };
  cover.addEventListener('animationend',e=>{if(e.animationName==='invite-physical-reveal')reveal()});
  cover.addEventListener('click',openCover);openAction.addEventListener('click',openCover);
  enter.addEventListener('click',finish);close.addEventListener('click',finish);
  gate.addEventListener('cancel',e=>{e.preventDefault();finish()});
  gate.addEventListener('click',e=>{if(e.target===gate)finish()});
  $('viewInvitation').addEventListener('click',show);$('heroInvitation').addEventListener('click',show);
}

if(!reducedMotion&&'IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('revealed');observer.unobserve(entry.target)}}),{threshold:0.08});
  document.querySelectorAll('.story,.church-preview,.reception-preview,.closing,.ceremony-detail,.rsvp-card,.gift-intro').forEach(el=>{el.classList.add('reveal-ready');observer.observe(el)});
}
let navigationTimer;
const loader=document.createElement('div');loader.className='page-loader';loader.hidden=true;loader.setAttribute('role','status');loader.setAttribute('aria-label','Carregando página');loader.innerHTML='<span class="monogram" aria-hidden="true"><span>T</span><span>L</span></span><span class="loader-ring" aria-hidden="true"></span>';document.body.append(loader);
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target==='_blank'||a.hasAttribute('download'))return;const target=new URL(a.href,location.href);if(target.origin!==location.origin||target.pathname===location.pathname||target.hash)return;clearTimeout(navigationTimer);navigationTimer=setTimeout(()=>{loader.hidden=false},180)});
addEventListener('pageshow',()=>{clearTimeout(navigationTimer);loader.hidden=true});
const menu=document.querySelector('.menu-toggle'),nav=$('nav');
if(menu){menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',open);menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu')});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}))}
if($('days')){const date=new Date('2027-05-29T18:30:00-03:00');function tick(){let s=Math.max(0,Math.floor((date-Date.now())/1000));$('days').textContent=Math.floor(s/86400);$('hours').textContent=String(Math.floor(s%86400/3600)).padStart(2,'0');$('minutes').textContent=String(Math.floor(s%3600/60)).padStart(2,'0');$('seconds').textContent=String(s%60).padStart(2,'0')}tick();setInterval(tick,1000)}
if($('rsvp')){const form=$('rsvp');form.querySelectorAll('[name=attendance]').forEach(el=>el.addEventListener('change',()=>{$('guestsField').hidden=el.checked&&el.value==='no'}));if(preview)form.querySelector('button').textContent='Simular confirmação';form.addEventListener('submit',async e=>{e.preventDefault();const b=form.querySelector('button');b.disabled=true;const original=b.textContent;const spinner=elem('span','','loader-ring');spinner.setAttribute('aria-hidden','true');b.replaceChildren(spinner,document.createTextNode(' Enviando…'));$('rsvpStatus').textContent='';try{if(!preview)await api('/api/rsvp',Object.fromEntries(new FormData(form)));$('successText').textContent=preview?'Simulação concluída. Nenhuma informação foi enviada ou armazenada.':'Sua resposta foi recebida com sucesso.';form.reset();form.hidden=true;$('rsvpSuccess').hidden=false}catch(e){$('rsvpStatus').textContent=e.message}finally{b.disabled=false;b.textContent=original}})}
function elem(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
if($('giftList')){
const demo=[{id:'d1',title:'Jantar a dois',description:'Uma noite especial para celebrar o amor.',price:15000,category:'Experiências',available:1},{id:'d2',title:'Cota da lua de mel',description:'Uma contribuição para novas memórias.',price:25000,category:'Lua de mel',available:1},{id:'d3',title:'Um carinho para o novo lar',description:'Um gesto para nossa nova etapa.',price:10000,category:'Novo lar',available:1},{id:'d4',title:'Café da manhã especial',description:'Um começo de dia cheio de carinho.',price:8000,category:'Experiências',available:1},{id:'d5',title:'Passeio inesquecível',description:'Memórias para guardar para sempre.',price:18000,category:'Lua de mel',available:1},{id:'d6',title:'Cota para a casa',description:'Uma ajuda para nosso cantinho.',price:30000,category:'Novo lar',available:1}];
let items=[],pixConfigured=false,selectedCategory='Todos',selection=null;
function filters(){const select=$('giftFilters');select.replaceChildren();for(const cat of ['Todos',...new Set(items.map(g=>g.category).filter(Boolean))]){const opt=elem('option',cat==='Todos'?'Todos os presentes':cat);opt.value=cat;select.append(opt)}if(!Array.from(select.options).some(o=>o.value===selectedCategory))selectedCategory='Todos';select.value=selectedCategory}
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function render(){const list=$('giftList');list.textContent='';const query=normalize($('giftSearch').value.trim());let shown=items.filter(g=>(selectedCategory==='Todos'||g.category===selectedCategory)&&(!query||normalize(g.title+' '+g.description+' '+g.category).includes(query)));$('giftCount').textContent=shown.length+' '+(shown.length===1?'presente':'presentes');$('clearFilters').hidden=!query&&selectedCategory==='Todos'&&$('sort').value==='default';if($('sort').value==='low')shown.sort((a,b)=>a.price-b.price);if($('sort').value==='high')shown.sort((a,b)=>b.price-a.price);if(!shown.length){list.append(elem('p',items.length?'Nenhum presente encontrado. Experimente outra busca.':'A lista de presentes estará disponível em breve.','empty'));return}for(const [i,g] of shown.entries()){const card=elem('article','','gift-card');const art=elem('div','','gift-art'+(i%2?' rose':''));const photoPositions=['0% 0%','50% 0%','100% 0%','0% 100%','50% 100%','100% 100%'];if(preview){const idx=demo.findIndex(item=>item.id===g.id);art.classList.add('has-photo','gift-photo-'+idx);art.setAttribute('aria-hidden','true')}else art.append(elem('span','♡'));const body=elem('div','','gift-card-body');body.append(elem('span',g.category||'Presentes','category'),elem('h3',g.title),elem('p',g.description),elem('p',money(g.price),'price'));const b=elem('button',preview?'Ver presente':g.available<=0?'Indisponível':!pixConfigured?'Em breve':'Presentear','button');b.disabled=!preview&&(g.available<=0||!pixConfigured);b.onclick=()=>{selection=g;$('giftTitle').textContent=g.title;$('giftValue').textContent=money(g.price);$('giftFields').hidden=preview;$('pixResult').hidden=true;$('giftStatus').textContent=preview?'Este é um presente ilustrativo. Nenhum pagamento pode ser realizado nesta prévia.':'';$('giftForm').reset();$('giftDialog').showModal()};body.append(b);card.append(art,body);list.append(card)}}
async function load(){const list=$('giftList');const loading=elem('div','','loading-state');loading.setAttribute('role','status');loading.append(elem('span','','loader-ring'),elem('span','Preparando a lista de presentes…'));list.replaceChildren(loading);try{const data=preview?{items:demo,pixConfigured:false}:await api('/api/gifts');items=data.items;pixConfigured=data.pixConfigured;filters();render()}catch{$('giftList').textContent='Não foi possível carregar os presentes.'}}
$('giftSearch').addEventListener('input',render);$('giftFilters').addEventListener('change',e=>{selectedCategory=e.target.value;render()});$('clearFilters').addEventListener('click',()=>{selectedCategory='Todos';$('giftSearch').value='';$('giftFilters').value='Todos';$('sort').value='default';render();$('giftSearch').focus()});$('sort').addEventListener('change',render);$('closeGift').onclick=()=>$('giftDialog').close();$('giftForm').addEventListener('submit',async e=>{e.preventDefault();if(preview||!selection||$('giftFields').hidden)return;const b=$('giftFields').querySelector('button');b.disabled=true;try{const j=await api('/api/orders',{...Object.fromEntries(new FormData(e.currentTarget)),id:selection.id});$('giftFields').hidden=true;$('pixRecipient').textContent=j.recipient;$('pixKey').value=j.pixKey;$('giftValue').textContent=money(j.amount);$('reference').textContent='Referência do presente: '+j.id;$('pixResult').hidden=false;$('giftStatus').textContent='';load()}catch(e){$('giftStatus').textContent=e.message}finally{b.disabled=false}});$('copyPix').onclick=async()=>{try{await navigator.clipboard.writeText($('pixKey').value);$('giftStatus').textContent='Chave copiada.'}catch{$('pixKey').select();$('giftStatus').textContent='Selecione e copie a chave.'}};load()
}
