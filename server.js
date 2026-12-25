import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const data=process.env.DATA_DIR||path.join(root,'data');
mkdirSync(data,{recursive:true});
const db=new DatabaseSync(path.join(data,'wedding.sqlite'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS rsvp(id TEXT PRIMARY KEY,name TEXT NOT NULL,contact TEXT NOT NULL,attendance TEXT NOT NULL,guests INTEGER NOT NULL,message TEXT NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS gifts(id TEXT PRIMARY KEY,title TEXT NOT NULL,description TEXT NOT NULL,price INTEGER NOT NULL,quantity INTEGER NOT NULL,active INTEGER NOT NULL DEFAULT 1,category TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,gift_id TEXT NOT NULL REFERENCES gifts(id),gift_title TEXT NOT NULL,amount INTEGER NOT NULL,name TEXT NOT NULL,contact TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,expires INTEGER NOT NULL);`);
const get=k=>db.prepare('SELECT value FROM settings WHERE key=?').get(k)?.value;
const set=(k,v)=>db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k,v);
if(!get('password')){
 const pw=process.env.ADMIN_PASSWORD||randomBytes(15).toString('base64url');
 const salt=randomBytes(16).toString('hex');set('password',salt+':'+scryptSync(pw,salt,64).toString('hex'));
 console.log('Senha inicial do painel (guarde em segurança): '+pw);
}
const validPassword=pw=>{try{const [salt,hash]=get('password').split(':');return timingSafeEqual(Buffer.from(hash,'hex'),scryptSync(pw,salt,64))}catch{return false}};
const sessions=db.prepare('SELECT expires FROM sessions WHERE token=?');
const auth=req=>{const t=(req.headers.cookie||'').match(/(?:^|; )tl_session=([^;]+)/)?.[1];return t&&sessions.get(t)?.expires>Date.now()?t:null};
const json=(res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(obj))};
const body=async req=>{if(!req.headers['content-type']?.startsWith('application/json'))throw Object.assign(new Error('Formato inválido'),{status:415});let b='';for await(const chunk of req){b+=chunk;if(b.length>32768)throw Object.assign(new Error('Dados muito grandes'),{status:413})}try{return JSON.parse(b)}catch{throw Object.assign(new Error('Dados inválidos'),{status:400})}};
const str=(x,max=200)=>typeof x==='string'?x.trim().slice(0,max):'';
const fail=(m,status=400)=>{throw Object.assign(new Error(m),{status})};
const gifts=()=>db.prepare(`SELECT g.*,g.quantity-COALESCE((SELECT count(*) FROM orders o WHERE o.gift_id=g.id AND o.status IN ('pending','paid')),0) AS available FROM gifts g ORDER BY rowid DESC`).all();
const allowed=new Set(['/','/admin','/styles.css','/app.js','/admin.js','/assets/igreja.webp','/assets/convite.webp','/assets/convite-sem-laco.webp','/assets/jardim.webp','/assets/presentes.webp','/assets/recepcao.webp','/assets/serif.woff','/assets/serif-italic.woff','/assets/sans.woff','/assets/great-vibes.ttf','/index.html','/presenca.html','/presentes.html','/casamento.html','/wedding.css','/wedding.js']);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.woff':'font/woff','.ttf':'font/ttf'};
const limiter=new Map();
function limit(req,key,max){const id=(req.socket.remoteAddress||'local')+':'+key;const now=Date.now();const v=limiter.get(id)||{n:0,t:now};if(now-v.t>60000){v.n=0;v.t=now}v.n++;limiter.set(id,v);if(v.n>max)fail('Tente novamente em instantes.',429)}
const server=http.createServer(async(req,res)=>{
 try{
 const u=new URL(req.url,'http://localhost');const p=u.pathname;const m=req.method;
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
 if(m!=='GET'&&m!=='HEAD'&&req.headers.origin){const trusted=process.env.PUBLIC_ORIGIN||'http://'+req.headers.host;if(req.headers.origin!==trusted)fail('Origem não autorizada.',403)}
 if(p==='/api/gifts'&&m==='GET')return json(res,200,{items:gifts().filter(g=>g.active).map(({id,title,description,price,available,category})=>({id,title,description,price,available,category})),pixConfigured:!!get('pix_key')});
 if(p==='/api/rsvp'&&m==='POST'){limit(req,'rsvp',15);const b=await body(req),name=str(b.name),contact=str(b.contact,100),attendance=b.attendance,guests=Number(b.guests);if(!name||!contact||!['yes','no'].includes(attendance)||!Number.isInteger(guests)||guests<1||guests>10)fail('Confira nome, contato e número de pessoas.');db.prepare('INSERT INTO rsvp(id,name,contact,attendance,guests,message) VALUES(?,?,?,?,?,?)').run(randomUUID(),name,contact,attendance,attendance==='yes'?guests:0,str(b.message,500));return json(res,201,{ok:true})}
 if(p==='/api/orders'&&m==='POST'){limit(req,'orders',10);const b=await body(req),name=str(b.name),contact=str(b.contact,100);if(!name||!contact)fail('Informe nome e contato.');if(!get('pix_key'))fail('Lista de presentes ainda não está recebendo Pix.');const g=gifts().find(g=>g.id===b.id&&g.active);if(!g||g.available<=0)fail('Presente indisponível.',409);const id=randomUUID();db.prepare('INSERT INTO orders(id,gift_id,gift_title,amount,name,contact) VALUES(?,?,?,?,?,?)').run(id,g.id,g.title,g.price,name,contact);return json(res,201,{id,amount:g.price,pixKey:get('pix_key'),recipient:get('pix_recipient')||'',status:'pending'})}
 if(p==='/api/login'&&m==='POST'){limit(req,'login',5);const b=await body(req);if(!validPassword(str(b.password,200)))fail('Senha inválida.',401);const t=randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES(?,?)').run(t,Date.now()+8*3600000);res.setHeader('Set-Cookie','tl_session='+t+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800'+(process.env.PUBLIC_ORIGIN?.startsWith('https:')?'; Secure':''));return json(res,200,{ok:true})}
 if(p.startsWith('/api/admin')){
 const t=auth(req);if(!t)fail('Acesso não autorizado.',401);
 if(p==='/api/admin/logout'&&m==='POST'){db.prepare('DELETE FROM sessions WHERE token=?').run(t);res.setHeader('Set-Cookie','tl_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict');return json(res,200,{ok:true})}
 if(p==='/api/admin/data'&&m==='GET')return json(res,200,{gifts:gifts(),rsvps:db.prepare('SELECT * FROM rsvp ORDER BY created DESC').all(),orders:db.prepare('SELECT * FROM orders ORDER BY created DESC').all(),settings:{pixKey:get('pix_key')||'',pixRecipient:get('pix_recipient')||''}});
 if(p==='/api/admin/gifts'&&m==='POST'){const b=await body(req),title=str(b.title),description=str(b.description,500),price=Number(b.price),quantity=Number(b.quantity),category=str(b.category,80)||'Outros';if(!title||!Number.isInteger(price)||price<100||price>10000000||!Number.isInteger(quantity)||quantity<1||quantity>500)fail('Confira título, preço e quantidade.');if(b.id){const g=gifts().find(g=>g.id===b.id);if(!g)fail('Presente não encontrado.',404);if(quantity<g.quantity-g.available)fail('Quantidade inferior às reservas existentes.');db.prepare('UPDATE gifts SET title=?,description=?,price=?,quantity=?,category=?,active=? WHERE id=?').run(title,description,price,quantity,category,b.active?1:0,b.id)}else db.prepare('INSERT INTO gifts(id,title,description,price,quantity,category,active) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),title,description,price,quantity,category,b.active===false?0:1);return json(res,200,{ok:true})}
 if(p==='/api/admin/order'&&m==='POST'){const b=await body(req);if(!['paid','cancelled'].includes(b.status))fail('Status inválido.');const o=db.prepare('SELECT * FROM orders WHERE id=?').get(b.id);if(!o||o.status!=='pending')fail('Somente reservas pendentes podem ser alteradas.',409);db.prepare('UPDATE orders SET status=? WHERE id=?').run(b.status,b.id);return json(res,200,{ok:true})}
 if(p==='/api/admin/settings'&&m==='POST'){const b=await body(req);const key=str(b.pixKey,200),recipient=str(b.pixRecipient,150);if(key&&!recipient)fail('Informe o nome do recebedor.');set('pix_key',key);set('pix_recipient',recipient);return json(res,200,{ok:true})}
 }
 if(p.startsWith('/api/'))fail('Rota inexistente.',404);
 if(m!=='GET'&&m!=='HEAD')fail('Método não permitido.',405);
 if(!allowed.has(p))fail('Página não encontrada.',404);
 const file=p==='/'?'index.html':p==='/admin'?'admin.html':p.slice(1);
 const fp=path.join(root,'public',file);if(!existsSync(fp))fail('Arquivo não encontrado.',404);
 res.writeHead(200,{'Content-Type':mime[path.extname(fp)]||'application/octet-stream'});res.end(m==='HEAD'?undefined:readFileSync(fp))
 }catch(e){if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Não foi possível concluir. Tente novamente.'});if(!e.status)console.error(e)}
});
server.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('Site: http://localhost:'+server.address().port+' | Painel: /admin'));
