'use strict';
const $=x=>document.getElementById(x);
const sb=window.supabase?.createClient('https://xnqhbicvmjzqxzqnatqp.supabase.co','sb_publishable_mVvI7bFqNltSEXdX_qjPGw_zyK8v6Q4',{auth:{storageKey:'piao-auth-v1'}});
const TABLE='piao_state';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID().replace(/-/g,'').slice(0,16);
const today=()=>{let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fmtDate=s=>s?s.split('-').reverse().join('/'):'';
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const n1=x=>x==null?'–':x.toLocaleString('pt-BR',{maximumFractionDigits:1,minimumFractionDigits:1});

// ---------- Períodos ----------
const curQ=()=>{let d=new Date();return d.getFullYear()+'-T'+(Math.floor(d.getMonth()/3)+1)};
const qYear=q=>+q.slice(0,4), qNum=q=>+q.slice(-1);
const qLabel=q=>qNum(q)+'º trimestre '+qYear(q), qShort=q=>'T'+qNum(q)+'/'+String(qYear(q)).slice(2);
const semOf=q=>qYear(q)+'-S'+(qNum(q)<=2?1:2);
const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const isMonth=p=>/^\d{4}-(0[1-9]|1[0-2])$/.test(p);
const mQ=p=>p.slice(0,4)+'-T'+(Math.floor((+p.slice(5)-1)/3)+1);
const curM=()=>{let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const covers=(p,q)=>p===String(qYear(q))||p===semOf(q)||p===q||(isMonth(p)&&mQ(p)===q);
const pScope=p=>p.length===4?'ano':p.includes('-S')?'semestre':p.includes('-T')?'trimestre':'mes';
const pLabel=p=>{let y=p.slice(0,4);if(p.length===4)return 'Ano '+y;if(isMonth(p))return MESES[+p.slice(5)-1]+' '+y;let k=p.slice(-1);return p.includes('-S')?k+'º semestre '+y:k+'º trimestre '+y};
const pRank={ano:3,semestre:2,trimestre:1,mes:0};
const pContains=(big,small)=>{if(big===small||small.slice(0,4)!==big.slice(0,4))return false;let b=pScope(big),sm=pScope(small);if(b==='ano')return sm!=='ano';if(b==='semestre')return sm==='trimestre'?semOf(small)===big:sm==='mes'?semOf(mQ(small))===big:false;if(b==='trimestre')return sm==='mes'&&mQ(small)===big;return false};
const periodsOf=y=>{let out=[String(y)];[1,2].forEach(sm=>{out.push(y+'-S'+sm);[1,2].forEach(k=>{let q=(sm-1)*2+k;out.push(y+'-T'+q);[1,2,3].forEach(m=>out.push(y+'-'+String((q-1)*3+m).padStart(2,'0')))})});return out};
const qMonths=q=>['jan–mar','abr–jun','jul–set','out–dez'][qNum(q)-1];

// ---------- Estado ----------
const GROUPS={Pessoal:'#d39a7c',Profissional:'#d9b866',Relacionamentos:'#8fb08b','Qualidade de vida':'#8fa3c9'};
const DEFAULT_AREAS=[['Saúde e disposição','Pessoal'],['Desenvolvimento intelectual','Pessoal'],['Equilíbrio emocional','Pessoal'],['Realização e propósito','Profissional'],['Recursos financeiros','Profissional'],['Contribuição social','Profissional'],['Família','Relacionamentos'],['Relacionamento amoroso','Relacionamentos'],['Vida social','Relacionamentos'],['Diversão e hobbies','Qualidade de vida'],['Plenitude e felicidade','Qualidade de vida'],['Espiritualidade','Qualidade de vida']];
const initial=()=>({version:1,areas:DEFAULT_AREAS.map(([name,group])=>({id:uid(),name,group,color:GROUPS[group]})),reviews:[],goals:[]});
const QUESTIONS={
 'Saúde e disposição':['Tenho energia para o meu dia a dia.','Durmo bem e acordo descansada.','Cuido do corpo com movimento e boa alimentação.'],
 'Desenvolvimento intelectual':['Estou aprendendo coisas novas com frequência.','Tenho tempo para estudar o que me interessa.','Sinto que estou evoluindo intelectualmente.'],
 'Equilíbrio emocional':['Lido bem com estresse e frustrações.','Me sinto em paz na maior parte dos dias.','Consigo reconhecer e expressar o que sinto.'],
 'Realização e propósito':['Meu trabalho ou estudo tem sentido para mim.','Sinto que estou no caminho que quero.','Uso bem as minhas capacidades.'],
 'Recursos financeiros':['Meu dinheiro cobre minhas necessidades com folga.','Tenho reserva para imprevistos.','Me sinto no controle das minhas finanças.'],
 'Contribuição social':['Contribuo de alguma forma com outras pessoas ou com a comunidade.','Sinto que faço diferença onde estou.','Tenho tempo para causas que importam pra mim.'],
 'Família':['Me sinto próxima da minha família.','As relações familiares estão leves.','Passo tempo de qualidade com a família.'],
 'Relacionamento amoroso':['Me sinto amada e respeitada na relação.','Conversamos bem e resolvemos os conflitos.','Temos tempo de qualidade juntos.'],
 'Vida social':['Tenho amigos com quem posso contar.','Vejo meus amigos com a frequência que gostaria.','Me sinto parte de grupos de que gosto.'],
 'Diversão e hobbies':['Tenho tempo para o que me dá prazer.','Me divirto com frequência.','Tenho hobbies que me renovam.'],
 'Plenitude e felicidade':['Estou satisfeita com a vida que levo.','Sinto gratidão no dia a dia.','Me sinto feliz na maior parte do tempo.'],
 'Espiritualidade':['Me sinto conectada com algo maior ou com meus valores.','Tenho momentos de silêncio, fé ou reflexão.','Minha espiritualidade me sustenta nos dias difíceis.']};
const GENERIC_Q=['Estou satisfeita com esta área.','Tenho dedicado a ela o tempo que ela pede.','Sinto que ela está evoluindo.'];
const questionsOf=a=>QUESTIONS[a.name]||GENERIC_Q;
const AGREE=['Discordo totalmente','Discordo','Mais ou menos','Concordo','Concordo totalmente'];
const IMP=['Nada','Pouco','Médio','Muito','Essencial'];
const ansScore=arr=>{let v=(arr||[]).filter(x=>x>=1&&x<=5);return v.length?Math.round((avg(v)-1)/4*10):null};
const impOf=(r,id)=>r?.importance?.[id]??3;
const STATUS={andamento:'Em andamento',concluida:'Concluída',parcial:'Parcial',pausada:'Pausada',abandonada:'Abandonada'};
const ID=/^[a-zA-Z0-9_-]{1,40}$/, num=(x,a,b)=>typeof x==='number'&&isFinite(x)&&x>=a&&x<=b;
const valid=s=>s&&s.version===1&&Array.isArray(s.areas)&&Array.isArray(s.reviews)&&Array.isArray(s.goals)
 &&s.areas.every(a=>a&&ID.test(a.id)&&typeof a.name==='string'&&typeof a.group==='string'&&/^#[0-9a-fA-F]{6}$/.test(a.color||''))
 &&s.reviews.every(r=>r&&ID.test(r.id)&&/^\d{4}-T[1-4]$/.test(r.q)&&r.scores&&typeof r.scores==='object'&&Object.values(r.scores).every(v=>num(v,0,10))&&(!r.notes||typeof r.notes==='object')&&(!r.importance||Object.values(r.importance).every(v=>Number.isInteger(v)&&v>=1&&v<=5))&&(!r.answers||Object.values(r.answers).every(a=>Array.isArray(a)&&a.every(v=>v===null||Number.isInteger(v)&&v>=1&&v<=5))))
 &&s.goals.every(g=>g&&ID.test(g.id)&&typeof g.title==='string'&&(/^\d{4}(-S[12]|-T[1-4])?$/.test(g.period)||isMonth(g.period))&&num(g.progress,0,100)&&STATUS[g.status]&&Array.isArray(g.log||[])&&(!g.hist||Array.isArray(g.hist)&&g.hist.every(x=>x&&isMonth(x.m)&&num(x.p,0,100)))&&(!g.link||validLink(g.link)));

const validLink=l=>l&&typeof l==='object'&&SOURCES[l.src]&&num(l.target,0.01,1e8)&&(l.type==null||typeof l.type==='string'&&l.type.length<=40)&&(l.topic==null||ID.test(l.topic))&&(l.box==null||typeof l.box==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(l.box))&&(l.metric==null||['boxes','sobra'].includes(l.metric));

// ---------- Integração com Ritmo, Fichário e Bolso ----------
const SOURCES={
 ritmo:{app:'Ritmo',table:'ritmo_state',col:'payload',unit:'dias',what:'Dias com atividade registrada no Ritmo'},
 fichario:{app:'Fichário',table:'fichario_state',col:'data',unit:'horas',what:'Horas estudadas no Fichário'},
 bolso:{app:'Bolso',table:'bolso_state',col:'data',unit:'reais',what:'Dinheiro guardado no Bolso'}};
let ext={},extErr={},extLoading=false;
async function loadExt(){if(!user||extLoading)return;extLoading=true;
 await Promise.all(Object.entries(SOURCES).map(async([k,S])=>{try{let {data,error}=await sb.from(S.table).select(S.col).eq('user_id',user.id).maybeSingle();if(error)throw error;ext[k]=data?.[S.col]||{};extErr[k]=null}catch(e){extErr[k]=e.message||'erro'}}));
 extLoading=false;if(user&&!$('dlg').open&&!draft)render()}
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pRange=p=>{let y=+p.slice(0,4),m0=0,m1=12,k=+p.slice(-1);if(isMonth(p)){m0=+p.slice(5)-1;m1=m0+1}else if(p.includes('-S')){m0=(k-1)*6;m1=m0+6}else if(p.includes('-T')){m0=(k-1)*3;m1=m0+3}return [ymd(new Date(y,m0,1)),ymd(new Date(y,m1,1))]};
const addMonth=(m,n)=>{let [y,mm]=m.split('-').map(Number),d=new Date(y,mm-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const fmtVal=(l,v)=>l.src==='bolso'?v.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0}):l.src==='fichario'?(Math.round(v*10)/10).toLocaleString('pt-BR')+' h':Math.round(v)+' dia'+(Math.round(v)===1?'':'s');
function topicSet(d,id){let set=new Set([id]),grew=true,ts=d.topics||[];while(grew){grew=false;ts.forEach(t=>{if(t.parent&&set.has(t.parent)&&!set.has(t.id)){set.add(t.id);grew=true}})}return set}
// valor medido no período (até "until", exclusivo), ou null se o app ainda não carregou
function measure(l,period,until){let d=ext[l.src];if(!d)return null;let [a,b]=pRange(period);if(until&&until<b)b=until;
 if(l.src==='ritmo')return new Set((d.activities||[]).filter(x=>typeof x?.date==='string'&&x.date>=a&&x.date<b&&(!l.type||x.type===l.type)).map(x=>x.date)).size;
 if(l.src==='fichario'){let ts=l.topic?topicSet(d,l.topic):null;return (d.sessions||[]).filter(x=>typeof x?.date==='string'&&x.date>=a&&x.date<b&&(!ts||ts.has(x.topic))).reduce((n,x)=>n+(+x.min||0),0)/60}
 if(l.src==='bolso'){let tx=(d.tx||[]).filter(t=>t&&typeof t.date==='string'),t0=today();
  if((l.metric||'boxes')==='boxes'){let own=new Set((d.boxes||[]).filter(x=>x.owner!=='third').map(x=>x.id));return tx.filter(t=>t.date>=a&&t.date<b&&t.date<=t0&&(l.box?t.box===l.box:own.has(t.box))).reduce((n,t)=>n+(t.kind==='deposit'?t.amount:t.kind==='withdraw'?-t.amount:0),0)/100}
  // sobra = receitas − despesas de cada mês (compras no crédito entram no mês da fatura, parcela por parcela)
  let cards=Object.fromEntries((d.cards||[]).map(c=>[c.id,c])),first=t=>{let c=cards[t.card];return t.firstMonth||addMonth(t.date.slice(0,7),c?(+t.date.slice(8)>+c.close?1:0)+(+c.due<=+c.close?1:0):0)};
  let m0=a.slice(0,7),m1=b.slice(0,7),cur=t0.slice(0,7),tot=0;let inM=m=>m>=m0&&m<m1&&m<=cur;
  tx.forEach(t=>{if(t.kind==='income'&&inM(t.date.slice(0,7)))tot+=t.amount;else if(t.kind==='expense'){if(t.method!=='credit'){if(inM(t.date.slice(0,7)))tot-=t.amount}else{let n=+t.installments||1,q=Math.floor(t.amount/n),r=t.amount%n,f=first(t);for(let i=0;i<n;i++)if(inM(addMonth(f,i)))tot-=q+(i<r?1:0)}}});
  return tot/100}
 return null}
const liveOf=g=>g.link?measure(g.link,g.period):null;
const setHist=(g,m,p)=>{g.hist=(g.hist||[]).filter(x=>x.m!==m);g.hist.push({m,p});g.hist.sort((a,b)=>a.m<b.m?-1:1)};
const monthsOf=p=>{let [a,b]=pRange(p),out=[],m=a.slice(0,7);while(m<b.slice(0,7)){out.push(m);m=addMonth(m,1)}return out};
// progresso no fim de cada mês do período (null = sem registro)
function series(g){let ms=monthsOf(g.period),cm=curM(),dt=new Date(),frac=dt.getDate()/new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate();return ms.map((m,i)=>{let exp=Math.round((i+(m===cm?frac:1))/ms.length*100);if(m>cm)return {m,v:null,exp:Math.round((i+1)/ms.length*100)};let v=null;
 if(g.link){let x=measure(g.link,g.period,addMonth(m,1)+'-01');if(x!=null)v=Math.max(0,Math.min(100,Math.round(x/g.link.target*100)))}
 else{let pts=[...(g.hist||[]).map(h=>[h.m,h.p]),...(g.log||[]).map(l=>[(l.date||'').slice(0,7),l.progress])].filter(([mm])=>mm&&mm<=m).sort((a,b)=>a[0]<b[0]?-1:1);if(pts.length)v=pts[pts.length-1][1];else if(m===cm)v=g.progress}
 return {m,v,exp}})}
const MES3=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],mShort=m=>MES3[+m.slice(5)-1];
function goalChart(g){let se=series(g),n=se.length,W=380,H=200,bw=Math.min(40,(W-44)/n*.66),px=i=>38+(i+.5)*(W-42)/n,py=v=>H-24-(v/100)*(H-48);
 let s=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;display:block" role="img" aria-label="Progresso mês a mês">`+[0,50,100].map(v=>`<line x1="34" x2="${W-6}" y1="${py(v)}" y2="${py(v)}" stroke="#2d344518"/><text x="0" y="${py(v)+4}" font-size="10" fill="#6d7180">${v}%</text>`).join('');
 se.forEach((x,i)=>{if(x.v!=null)s+=`<rect x="${px(i)-bw/2}" y="${py(x.v)}" width="${bw}" height="${Math.max(1,py(0)-py(x.v))}" rx="5" fill="${x.v>=x.exp?'#6f8f7a':'#c9a27e'}"/><text x="${px(i)}" y="${py(x.v)-6}" text-anchor="middle" font-size="${n>8?9:11}" font-weight="700" fill="#2d3445">${x.v}</text>`;
  s+=`<text x="${px(i)}" y="${H-8}" text-anchor="middle" font-size="10" fill="#6d7180">${mShort(x.m)}</text>`});
 if(n>1)s+=`<polyline fill="none" stroke="#3d4f6b" stroke-width="2" stroke-dasharray="5 5" points="${se.map((x,i)=>px(i)+','+py(x.exp)).join(' ')}"/>`;
 return s+'</svg>'}
function spark(g){let se=series(g),n=se.length,W=120,H=34;return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">`+se.map((x,i)=>{let w=W/n,hh=x.v==null?0:Math.max(2,x.v/100*(H-4));return `<rect x="${i*w+w*.15}" y="${H-2-(x.v==null?2:hh)}" width="${w*.7}" height="${x.v==null?2:hh}" rx="2" fill="${x.v==null?'#e2ddd2':x.v>=x.exp?'#6f8f7a':'#c9a27e'}"/>`}).join('')+'</svg>'}
let selGoal=null;
const prog=g=>{let v=liveOf(g);return v==null?g.progress:Math.max(0,Math.min(100,Math.round(v/g.link.target*100)))};
// quanto já devia ter feito hoje, se o período está em curso
function expected(g){let [a,b]=pRange(g.period),t=today();if(t<a||t>=b)return null;let A=new Date(a+'T00:00'),B=new Date(b+'T00:00'),T=new Date(t+'T00:00');return g.link.target*((T-A)/864e5+1)/((B-A)/864e5)}
function linkInfo(g){if(!g.link)return '';let S=SOURCES[g.link.src];if(extErr[g.link.src])return `<div class="muted">⚠ Não consegui ler o ${S.app}: ${esc(extErr[g.link.src])}</div>`;let v=liveOf(g);if(v==null)return `<div class="muted">↻ Lendo o ${S.app}…</div>`;
 let e=expected(g),pace=e==null?'':v>=g.link.target?' · <span class="up">meta batida</span>':` · esperado até hoje: ${fmtVal(g.link,e)} ${v>=e?'<span class="up">✓ no ritmo</span>':`<span class="down">faltam ${fmtVal(g.link,e-v)}</span>`}`;
 return `<div class="muted"><span class="tag src">↻ ${S.app}</span>${fmtVal(g.link,v)} de ${fmtVal(g.link,g.link.target)}${pace}</div>`}
const guessTarget=t=>{let m=String(t).replace(/\./g,'').match(/(\d+(?:,\d+)?)\s*(mil)?/i);if(!m)return null;let v=parseFloat(m[1].replace(',','.'));return m[2]?v*1000:v};
const guessSrc=(t,areaName)=>/estud|hora|ler|leitura/i.test(t)?'fichario':/junt|guard|poup|reais|r\$|dinheiro|reserva/i.test(t)||/financ/i.test(areaName||'')?'bolso':/movim|trein|exerc|academ|muscul|corr|caminh|nad/i.test(t)?'ritmo':'';

let state=initial(),user=null,revision=null,busy=false,tab='roda',year=new Date().getFullYear(),selQ=null,draft=null;
const status=s=>$('status').textContent=s;
const area=id=>state.areas.find(a=>a.id===id);
const activeAreas=()=>state.areas.filter(a=>!a.off);
const sortedReviews=()=>[...state.reviews].sort((a,b)=>a.q<b.q?-1:1);
const reviewOf=q=>state.reviews.find(r=>r.q===q);
const prevReview=q=>sortedReviews().filter(r=>r.q<q).pop();
const revAvg=r=>{let w=0,t=0;activeAreas().forEach(a=>{let v=r.scores[a.id];if(typeof v!=='number')return;let i=r.importance?impOf(r,a.id):1;w+=i;t+=i*v});return w?t/w:null};
const plainAvg=r=>avg(activeAreas().map(a=>r.scores[a.id]).filter(v=>typeof v==='number'));
const gap=(r,id)=>impOf(r,id)/5*(10-r.scores[id]);

// ---------- Nuvem ----------
async function load(u){user=u;revision=null;state=initial();$('login').hidden=true;$('app').hidden=true;
 let {data,error}=await sb.from(TABLE).select('data,updated_at').eq('user_id',u.id).maybeSingle();
 if(error){$('login').hidden=false;$('loginmsg').textContent='Erro ao carregar: '+error.message;return}
 if(data){if(!valid(data.data)){$('login').hidden=false;$('loginmsg').textContent='Dados incompatíveis. Nenhum dado foi substituído.';return}state=data.data;revision=data.updated_at}
 $('app').hidden=false;status(data?'✓ Dados carregados da nuvem':'Bem-vinda! Comece pela revisão do trimestre.');render();loadExt()}
async function persist(next){if(!user||busy)throw Error('Aguarde a operação anterior.');if(!valid(next))throw Error('Dados inválidos; nada foi salvo.');busy=true;status('Salvando…');
 try{let updated_at=new Date().toISOString();
  let q=revision?sb.from(TABLE).update({data:next,updated_at}).eq('user_id',user.id).eq('updated_at',revision):sb.from(TABLE).insert({user_id:user.id,data:next,updated_at});
  let {data,error}=await q.select('updated_at').maybeSingle();if(error)throw error;if(!data)throw Error('Os dados mudaram em outro aparelho. Recarregue antes de editar.');
  state=next;revision=data.updated_at;status('✓ Salvo na nuvem · '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}));render()}
 catch(e){status('⚠ Alteração não salva: '+e.message);throw e}finally{busy=false}}
async function modify(fn){let next=structuredClone(state);fn(next);await persist(next)}

// ---------- Roda (SVG) ----------
function wheel(areas,scores,prev){
 const C=260,R=150,n=areas.length;if(!n)return '';const step=2*Math.PI/n,pt=(r,a)=>[C+r*Math.cos(a),230+r*Math.sin(a)].map(v=>v.toFixed(1));
 const wedge=(r,a0,a1)=>{if(r<=0)return '';let [x0,y0]=pt(r,a0),[x1,y1]=pt(r,a1);return `M${C} 230L${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}Z`};
 let s='<svg class="wheel" viewBox="0 0 520 460" role="img" aria-label="Roda da vida">';
 areas.forEach((a,i)=>{let a0=-Math.PI/2+i*step,a1=a0+step;s+=`<path d="${wedge(R,a0,a1)}" fill="${a.color}" opacity=".16"/>`});
 for(let k=1;k<=10;k++)s+=`<circle cx="${C}" cy="230" r="${R*k/10}" fill="none" stroke="${k%5?'#2d344520':'#2d344545'}" stroke-width="${k===10?1.5:k===5?1.1:.7}"/>`;
 areas.forEach((a,i)=>{let a0=-Math.PI/2+i*step,a1=a0+step,v=scores[a.id];if(typeof v==='number')s+=`<path d="${wedge(R*v/10,a0,a1)}" fill="${a.color}" opacity=".92" stroke="#fffdf8" stroke-width="1.5"/>`;
  let [lx,ly]=pt(R,a0);s+=`<line x1="${C}" y1="230" x2="${lx}" y2="${ly}" stroke="#fffdf8" stroke-width="2"/>`;
  let p=prev?.[a.id];if(typeof p==='number'&&p>0){let [x0,y0]=pt(R*p/10,a0),[x1,y1]=pt(R*p/10,a1);s+=`<path d="M${x0} ${y0}A${R*p/10} ${R*p/10} 0 0 1 ${x1} ${y1}" fill="none" stroke="#2d3445" stroke-width="2" stroke-dasharray="4 4"/>`}
  let mid=a0+step/2,[tx,ty]=pt(R+16,mid),cos=Math.cos(mid),anchor=Math.abs(cos)<.25?'middle':cos>0?'start':'end';
  let words=a.name.split(' '),lines=[],cur='';words.forEach(w=>{if((cur+' '+w).trim().length>14&&cur){lines.push(cur);cur=w}else cur=(cur+' '+w).trim()});lines.push(cur);lines=lines.slice(0,2);
  let dy=Math.sin(mid)<-.5?-(lines.length)*13+4:Math.sin(mid)>.5?10:-(lines.length-1)*6.5+4;
  s+=`<text x="${tx}" y="${(+ty+dy).toFixed(1)}" text-anchor="${anchor}" font-size="12.5" fill="#2d3445">`+lines.map((l,j)=>`<tspan x="${tx}" dy="${j?14:0}">${esc(l)}</tspan>`).join('')+(typeof v==='number'?`<tspan font-weight="700" dx="5">${v}</tspan>`:'')+'</text>'});
 for(let k=1;k<=10;k++)s+=`<text x="${C+3}" y="${(230-R*k/10+4).toFixed(1)}" font-size="8.5" fill="#2d3445" opacity=".75" paint-order="stroke" stroke="#fffdf8" stroke-width="2.5">${k}</text>`;return s+'</svg>'}

// ---------- Telas ----------
const TABS=[['roda','◎ Roda'],['revisao','✎ Revisão'],['metas','◇ Metas'],['evolucao','↗ Evolução'],['ajustes','⚙ Ajustes']];
function render(){
 $('year').textContent=year;
 $('nav').innerHTML=TABS.map(([k,l])=>`<button type="button" data-tab="${k}" class="${tab===k?'on':''}">${l}</button>`).join('');
 $('content').innerHTML=({roda:renderRoda,revisao:renderRevisao,metas:renderMetas,evolucao:renderEvolucao,ajustes:renderAjustes})[tab]();
 if(tab==='revisao'&&draft)bindDraft();}

function qChips(sel,attr){return '<div class="chips">'+[1,2,3,4].map(k=>{let q=year+'-T'+k,r=reviewOf(q);return `<button type="button" ${attr}="${q}" class="${q===sel?'on':''}">T${k}${r?' ✓':''}</button>`}).join('')+'</div>'}

function renderRoda(){
 let inYear=sortedReviews().filter(r=>qYear(r.q)===year);
 if(!selQ||qYear(selQ)!==year)selQ=inYear.length?inYear[inYear.length-1].q:(qYear(curQ())===year?curQ():year+'-T1');
 let r=reviewOf(selQ),areas=activeAreas();
 let h=`<div class="row section"><h2>Roda da vida</h2>${qChips(selQ,'data-q')}</div>`;
 if(!r)return h+`<div class="card empty"><p>Sem revisão no ${qLabel(selQ)} (${qMonths(selQ)}).</p><p class="section"><button class="primary" data-review="${selQ}">Fazer a revisão do trimestre</button></p></div>`;
 let p=prevReview(selQ),a=revAvg(r),pa=p?revAvg(p):null,d=pa==null?null:a-pa;
 let sorted=[...areas].filter(x=>typeof r.scores[x.id]==='number').sort((x,y)=>r.scores[y.id]-r.scores[x.id]);
 let withImp=!!r.importance,attn=sorted.filter(x=>impOf(r,x.id)>=3&&r.scores[x.id]<=7).sort((x,y)=>gap(r,y.id)-gap(r,x.id)).slice(0,4),wait=withImp?sorted.filter(x=>impOf(r,x.id)<=2&&r.scores[x.id]<=6):[],low=withImp?attn:sorted.slice(-3).reverse(),goals=state.goals.filter(g=>covers(g.period,selQ)&&g.status!=='abandonada');
 h+=`<div class="card hero"><div class="row"><div><small>${qLabel(selQ)} · revisado em ${fmtDate(r.date)}</small><h2 style="font-size:34px;margin-top:6px">${n1(a)} <span style="font-size:15px">${withImp?'pelo que importa':'de média'}</span></h2>${withImp?`<small>média simples ${n1(plainAvg(r))}</small>`:''}</div><div style="text-align:right"><small>${p?'vs '+qShort(p.q):'primeira revisão'}</small><div style="font:bold 22px Georgia">${d==null?'–':(d>0?'+':'')+n1(d)}</div></div></div></div>`;
 h+=`<div class="two"><div class="card">${wheel(areas,r.scores,p?.scores)}<p class="muted" style="text-align:center">${p?'Linha tracejada: '+qShort(p.q):''}</p></div><div>`;
 h+=`<div class="card"><h3>Áreas</h3>`+sorted.map(x=>{let v=r.scores[x.id],pv=p?.scores[x.id],dd=typeof pv==='number'?v-pv:null;return `<div class="entry"><div><span class="dot" style="background:${x.color}"></span>${esc(x.name)}${withImp?`<div class="muted">importância: ${IMP[impOf(r,x.id)-1]}</div>`:''}${r.notes?.[x.id]?`<div class="muted">${esc(r.notes[x.id])}</div>`:''}</div><div><strong>${v}</strong> ${dd==null||dd===0?'<span class="muted">=</span>':`<span class="${dd>0?'up':'down'}">${dd>0?'▲':'▼'}${Math.abs(dd)}</span>`}</div></div>`}).join('')+`</div>`;
 if(r.focus||r.wins||r.lessons)h+=`<div class="card">${r.wins?`<h3>Conquistas</h3><p style="white-space:pre-wrap">${esc(r.wins)}</p>`:''}${r.lessons?`<h3 class="section">Aprendizados</h3><p style="white-space:pre-wrap">${esc(r.lessons)}</p>`:''}${r.focus?`<h3 class="section">Foco do próximo trimestre</h3><p style="white-space:pre-wrap">${esc(r.focus)}</p>`:''}</div>`;
 h+=`<div class="card"><h3>Pedem atenção</h3><p class="muted">${withImp?'Importantes pra você e ainda não estão bem.':'As três notas mais baixas.'}</p>${low.length?low.map(x=>`<div class="entry"><div><span class="dot" style="background:${x.color}"></span>${esc(x.name)}${withImp?`<div class="muted">importância: ${IMP[impOf(r,x.id)-1]}</div>`:''}</div><strong>${r.scores[x.id]}</strong></div>`).join(''):'<p class="section">Nada importante está mal. 🎉</p>'}</div>`;
 if(wait.length)h+=`<div class="card"><h3>Pode esperar</h3><p class="muted">Estão baixas, mas não são prioridade agora. Tudo bem.</p>${wait.map(x=>`<div class="entry"><div><span class="dot" style="background:${x.color}"></span>${esc(x.name)}<div class="muted">importância: ${IMP[impOf(r,x.id)-1]}</div></div><strong>${r.scores[x.id]}</strong></div>`).join('')}</div>`;
 h+=`<div class="card"><div class="row"><h3>Metas deste trimestre</h3><button class="small" data-gotab="metas">Ver metas</button></div>${goals.length?goals.map(goalLine).join(''):'<p class="muted section">Nenhuma meta cobre este trimestre.</p>'}</div>`;
 return h+`<p><button data-review="${selQ}">Editar esta revisão</button></p></div></div>`}

function goalLine(g){let a=area(g.area),kids=state.goals.filter(k=>k.parent===g.id&&k.status!=='abandonada'),ka=avg(kids.map(prog)),p=prog(g);
 return `<div class="entry" data-goal="${g.id}" style="cursor:pointer"><div><strong>${esc(g.title)}</strong><div>${a?`<span class="tag" style="background:${a.color}44">${esc(a.name)}</span>`:''}<span class="tag">${pLabel(g.period)}</span><span class="tag">${STATUS[g.status]}</span></div><div class="bar"><i style="width:${p}%;${g.status==='concluida'||p>=100?'background:#3d7a5a':''}"></i></div>${linkInfo(g)}${kids.length?`<div class="muted">${kids.length} meta${kids.length>1?'s':''} ligada${kids.length>1?'s':''} · média ${Math.round(ka)}%</div>`:''}${g.parent&&state.goals.find(x=>x.id===g.parent)?`<div class="muted">↳ parte de: ${esc(state.goals.find(x=>x.id===g.parent).title)}</div>`:''}</div><strong>${p}%</strong></div>`}

function renderRevisao(){
 if(draft)return renderDraft();
 let h=`<div class="row section"><h2>Revisões de ${year}</h2></div><p class="muted">A cada trimestre: dê nota de 0 a 10 para cada área, atualize as metas do ano, do semestre e do trimestre e anote o que aprendeu.</p>`;
 [1,2,3,4].forEach(k=>{let q=year+'-T'+k,r=reviewOf(q),isCur=q===curQ(),gs=state.goals.filter(g=>covers(g.period,q)&&g.status!=='abandonada');
  h+=`<div class="card"${isCur?' style="border:2px solid #3d4f6b"':''}><div class="row"><div><h3>${k}º trimestre <span class="muted">${qMonths(q)}${isCur?' · atual':''}</span></h3><p class="muted">${r?'Revisado em '+fmtDate(r.date)+' · média '+n1(revAvg(r)):'Ainda não revisado'} · ${gs.length} meta${gs.length===1?'':'s'} no período</p></div><button class="${r?'':'primary'}" data-review="${q}">${r?'Editar':'Revisar'}</button></div></div>`});
 return h}

function startDraft(q){let r=reviewOf(q),p=prevReview(q),scores={};
 activeAreas().forEach(a=>{let v=r?.scores[a.id]??p?.scores[a.id];scores[a.id]=typeof v==='number'?v:5});
 let goals={};state.goals.filter(g=>covers(g.period,q)&&(g.status!=='abandonada'||g.log?.some(l=>l.q===q))).forEach(g=>{let l=g.log?.find(x=>x.q===q);let lv=g.link?measure(g.link,g.period,pRange(q)[1]):null;goals[g.id]={progress:lv!=null?Math.max(0,Math.min(100,Math.round(lv/g.link.target*100))):l?l.progress:g.progress,auto:lv!=null,status:l?l.status:g.status,note:l?.note||''}});
 let importance={},answers={};activeAreas().forEach(a=>{importance[a.id]=r?.importance?.[a.id]??p?.importance?.[a.id]??3;answers[a.id]=[...(r?.answers?.[a.id]||[null,null,null])]});
 draft={q,importance,answers,id:r?.id||uid(),date:r?.date||today(),scores,notes:{...(r?.notes||{})},wins:r?.wins||'',lessons:r?.lessons||'',focus:r?.focus||'',goals,isNew:!r};
 tab='revisao';render();scrollTo(0,0)}

function renderDraft(){let d=draft,p=prevReview(d.q);
 let h=`<div class="card hero"><small>Revisão</small><h2 style="margin-top:4px">${qLabel(d.q)}</h2><p class="muted">${qMonths(d.q)}${p?' · comparando com '+qShort(p.q):''}</p></div>`;
 h+=`<div class="card"><h3>1. Como está cada área?</h3><p class="muted">Marque o quanto cada frase vale pra você hoje e quanto a área importa agora. A nota de 0 a 10 sai das respostas.</p><label>Data da revisão</label><input type="date" id="d-date" value="${d.date}">`;
 activeAreas().forEach(a=>{let pv=p?.scores[a.id];h+=`<div class="qarea"><div class="row"><h3><span class="dot" style="background:${a.color}"></span>${esc(a.name)}</h3>${typeof pv==='number'?`<span class="muted">antes: ${pv}</span>`:''}</div>
  <p class="qq">Quanto isso importa pra você agora?</p><div class="opts">${IMP.map((l,i)=>`<button type="button" data-imp="${a.id}|${i+1}" class="${d.importance[a.id]===i+1?'on':''}">${l}</button>`).join('')}</div>
  ${questionsOf(a).map((q,qi)=>`<p class="qq">${esc(q)}</p><div class="opts">${AGREE.map((l,i)=>`<button type="button" data-ans="${a.id}|${qi}|${i+1}" class="${d.answers[a.id][qi]===i+1?'on':''}" title="${l}">${['😞','🙁','😐','🙂','😄'][i]}<small>${l}</small></button>`).join('')}</div>`).join('')}
  <div class="score"><div><strong>Nota</strong> <span class="muted">calculada pelas respostas; ajuste se quiser</span></div><span class="val" id="v-${a.id}">${d.scores[a.id]}</span><input type="range" min="0" max="10" step="1" value="${d.scores[a.id]}" data-score="${a.id}" aria-label="Nota de ${esc(a.name)}"><input placeholder="Por quê? (opcional)" data-note="${a.id}" value="${esc(d.notes[a.id]||'')}" style="grid-column:1/3"></div></div>`});
 h+=`</div><div class="card"><h3>2. Metas do período</h3><p class="muted">Metas do ano, do semestre, do trimestre e dos meses dele.</p>`;
 let gs=state.goals.filter(g=>d.goals[g.id]).sort((a,b)=>pRank[pScope(b.period)]-pRank[pScope(a.period)]||(a.period<b.period?-1:1));
 if(!gs.length)h+=`<p class="section muted">Nenhuma meta cobre este trimestre ainda. Você pode criar em Metas depois.</p>`;
 let lastScope='';gs.forEach(g=>{let x=d.goals[g.id],sc=g.period,a=area(g.area);if(sc!==lastScope){h+=`<h3 class="section" style="font-size:14px;color:#6d7180">${pLabel(g.period)}</h3>`;lastScope=sc}
  h+=`<div class="goalrev"><div class="row"><strong>${esc(g.title)}</strong><span class="val" id="gp-${g.id}" style="font-weight:700">${x.progress}%</span></div>${a?`<span class="tag" style="background:${a.color}44">${esc(a.name)}</span>`:''}${x.auto?`<div class="muted">↻ calculado pelo ${SOURCES[g.link.src].app} até o fim do trimestre</div>`:''}<input type="range" min="0" max="100" step="${x.auto?1:5}" value="${x.progress}" data-gprog="${g.id}"${x.auto?' disabled':''} aria-label="Progresso de ${esc(g.title)}"><div class="grid"><select data-gstat="${g.id}">${Object.entries(STATUS).map(([k,l])=>`<option value="${k}"${x.status===k?' selected':''}>${l}</option>`).join('')}</select><input placeholder="Comentário" data-gnote="${g.id}" value="${esc(x.note)}"></div></div>`});
 h+=`</div><div class="card"><h3>3. Reflexão</h3><label>O que deu certo / conquistas</label><textarea id="d-wins">${esc(d.wins)}</textarea><label>O que aprendi / o que não funcionou</label><textarea id="d-lessons">${esc(d.lessons)}</textarea><label>Foco do próximo trimestre</label><textarea id="d-focus">${esc(d.focus)}</textarea></div>`;
 return h+`<div class="sticky">${d.isNew?'':'<button type="button" class="danger" id="d-del">Excluir revisão</button>'}<button type="button" id="d-cancel">Cancelar</button><button type="button" class="primary" id="d-save">Salvar revisão</button></div>`}

function bindDraft(){let c=$('content');
 c.oninput=e=>{let t=e.target,d=draft;if(!d)return;
  if(t.dataset.score){d.scores[t.dataset.score]=+t.value;$('v-'+t.dataset.score).textContent=t.value}
  else if(t.dataset.note)d.notes[t.dataset.note]=t.value;
  else if(t.dataset.gprog){d.goals[t.dataset.gprog].progress=+t.value;$('gp-'+t.dataset.gprog).textContent=t.value+'%';let s=c.querySelector(`[data-gstat="${t.dataset.gprog}"]`);if(+t.value===100&&s.value==='andamento'){s.value='concluida';d.goals[t.dataset.gprog].status='concluida'}}
  else if(t.dataset.gnote)d.goals[t.dataset.gnote].note=t.value;
  else if(t.dataset.gstat)d.goals[t.dataset.gstat].status=t.value;
  else if(t.id==='d-date')d.date=t.value;else if(t.id==='d-wins')d.wins=t.value;else if(t.id==='d-lessons')d.lessons=t.value;else if(t.id==='d-focus')d.focus=t.value};
 c.onchange=c.oninput;
 c.onclick=e=>{let b=e.target.closest('[data-imp],[data-ans]');if(!b||!draft)return;let d=draft;
  if(b.dataset.imp){let [id,v]=b.dataset.imp.split('|');d.importance[id]=+v}
  else{let [id,qi,v]=b.dataset.ans.split('|');d.answers[id][+qi]=+v;let sc=ansScore(d.answers[id]);if(sc!=null){d.scores[id]=sc;$('v-'+id).textContent=sc;c.querySelector(`[data-score="${id}"]`).value=sc}}
  [...b.parentNode.children].forEach(x=>x.classList.toggle('on',x===b))};
 $('d-cancel').onclick=()=>{draft=null;render()};
 if($('d-del'))$('d-del').onclick=async()=>{if(!confirm('Excluir a revisão do '+qLabel(draft.q)+'? As metas continuam como estão.'))return;let q=draft.q;try{await modify(s=>{s.reviews=s.reviews.filter(r=>r.q!==q);s.goals.forEach(g=>g.log=(g.log||[]).filter(l=>l.q!==q))});draft=null;render()}catch(e){alert(e.message)}};
 $('d-save').onclick=async()=>{let d=draft;if(!/^\d{4}-\d{2}-\d{2}$/.test(d.date)){alert('Informe a data da revisão.');return}
  let notes={};Object.entries(d.notes).forEach(([k,v])=>{if(v.trim())notes[k]=v.trim()});
  try{await modify(s=>{let r={id:d.id,q:d.q,date:d.date,scores:{...d.scores},importance:{...d.importance},answers:Object.fromEntries(Object.entries(d.answers).filter(([k,v])=>v.some(x=>x))),notes,wins:d.wins.trim(),lessons:d.lessons.trim(),focus:d.focus.trim()};
   let i=s.reviews.findIndex(x=>x.q===d.q);if(i>=0)s.reviews[i]=r;else s.reviews.push(r);
   Object.entries(d.goals).forEach(([id,x])=>{let g=s.goals.find(g=>g.id===id);if(!g)return;g.log=(g.log||[]).filter(l=>l.q!==d.q);g.log.push({q:d.q,date:d.date,progress:x.progress,status:x.status,note:x.note.trim()});g.log.sort((a,b)=>a.q<b.q?-1:1);
    let last=g.log[g.log.length-1];if(last.q===d.q){g.progress=x.progress;g.status=x.status}if(!g.link)setHist(g,d.date.slice(0,7),x.progress)})});
   selQ=d.q;draft=null;tab='roda';render();scrollTo(0,0)}catch(e){alert(e.message)}}}

function renderMetas(){
 let h=`<div class="row section"><h2>Metas de ${year}</h2><button class="primary" data-newgoal="${year}">＋ Meta</button></div>`;
 let ny=new Date().getFullYear();if(year===ny&&new Date().getMonth()>=9)h+=`<div class="card hero"><div class="row"><div><h3>Planejar ${ny+1}</h3><small>Já dá para definir as metas do próximo ano.</small></div><button data-gotoyear="${ny+1}">Ir para ${ny+1} ›</button></div></div>`;
 let ys=state.goals.filter(g=>g.period.startsWith(String(year))),done=ys.filter(g=>g.status==='concluida').length,act=ys.filter(g=>g.status!=='abandonada');
 h+=`<div class="grid g4"><div class="tile"><small>Metas</small><strong>${ys.length}</strong></div><div class="tile"><small>Concluídas</small><strong>${done}</strong></div><div class="tile"><small>Progresso médio</small><strong>${act.length?Math.round(avg(act.map(prog)))+'%':'–'}</strong></div><div class="tile"><small>Trimestre atual</small><strong>${qYear(curQ())===year?'T'+qNum(curQ()):'–'}</strong></div></div>`;
 periodsOf(year).forEach(p=>{let gs=ys.filter(g=>g.period===p);let sc=pScope(p),isCur=sc==='mes'?p===curM():qYear(curQ())===year&&covers(p,curQ()),ind=sc==='mes'?' style="margin-left:18px;padding:10px 14px"':'';
  let sub=sc==='trimestre'?` <span class="muted">${qMonths(p)}</span>`:'',tag=isCur&&sc!=='ano'?' <span class="tag">atual</span>':'',hs=sc==='mes'?' style="font-size:14px"':'';
  if(!gs.length&&(sc==='trimestre'||sc==='mes')&&!isCur){h+=`<div class="card"${ind||' style="padding:12px 16px"'}><div class="row"><h3${hs}>${pLabel(p)}${sub}</h3><button class="small" data-newgoal="${p}">＋</button></div></div>`;return}
  h+=`<div class="card"${ind}><div class="row"><h3${hs}>${pLabel(p)}${sub}${tag}</h3><button class="small" data-newgoal="${p}">＋</button></div>${gs.length?gs.map(goalLine).join(''):`<p class="muted section">${sc==='ano'?'Comece pelas metas grandes do ano. Depois quebre em semestres, trimestres e meses.':'Nenhuma meta.'}</p>`}</div>`});
 return h}

function goalDialog(g,preset){let isNew=!g;g=g||{id:uid(),title:'',area:'',period:preset||String(year),parent:'',progress:0,status:'andamento',note:'',log:[]};let L=g.link?{...g.link}:null;
 let parents=p=>state.goals.filter(x=>x.id!==g.id&&pContains(x.period,p));
 let parentOpts=p=>'<option value="">Nenhuma</option>'+parents(p).map(x=>`<option value="${x.id}"${x.id===g.parent?' selected':''}>${esc(x.title)} (${pLabel(x.period)})</option>`).join('');
 let ys=[...new Set([year,year+1,qYear(g.period)])].sort();
 $('dt').textContent=isNew?'Nova meta':'Editar meta';
 $('fields').innerHTML=`<label>Meta</label><input id="g-title" required maxlength="160" value="${esc(g.title)}" placeholder="Ex.: Correr 10 km"><label>Área da vida</label><select id="g-area"><option value="">Sem área</option>${state.areas.filter(a=>!a.off||a.id===g.area).map(a=>`<option value="${a.id}"${a.id===g.area?' selected':''}>${esc(a.name)}</option>`).join('')}</select><label>Horizonte</label><select id="g-period">${ys.map(y=>periodsOf(y).map(p=>`<option value="${p}"${p===g.period?' selected':''}>${pLabel(p)}</option>`).join('')).join('')}</select><label>Faz parte de</label><select id="g-parent">${parentOpts(g.period)}</select><label>Progresso vem de</label><select id="g-src"><option value="">Eu marco à mão</option>${Object.entries(SOURCES).map(([k,S])=>`<option value="${k}"${L?.src===k?' selected':''}>${S.app} · ${S.what.split(' no ')[0].toLowerCase()}</option>`).join('')}</select><div id="g-link"></div><div id="g-manual"><label>Progresso: <span id="g-pv">${g.progress}%</span></label><input type="range" id="g-prog" min="0" max="100" step="5" value="${g.progress}" style="padding:0"></div><label>Situação</label><select id="g-status">${Object.entries(STATUS).map(([k,l])=>`<option value="${k}"${k===g.status?' selected':''}>${l}</option>`).join('')}</select><label>Como vou medir / observações</label><textarea id="g-note">${esc(g.note||'')}</textarea>${g.log?.length?`<h3 class="section">Histórico das revisões</h3>${g.log.map(l=>`<div class="entry"><div>${qShort(l.q)} · ${STATUS[l.status]}${l.note?`<div class="muted">${esc(l.note)}</div>`:''}</div><strong>${l.progress}%</strong></div>`).join('')}`:''}`;
 $('g-period').onchange=()=>{let cur=$('g-parent').value;$('g-parent').innerHTML=parentOpts($('g-period').value);if([...$('g-parent').options].some(o=>o.value===cur))$('g-parent').value=cur};
 $('g-prog').oninput=()=>$('g-pv').textContent=$('g-prog').value+'%';
 const linkUI=()=>{let src=$('g-src').value;$('g-manual').hidden=!!src;if(!src){$('g-link').innerHTML='';return}
  let d=ext[src]||{},S=SOURCES[src],cur=L&&L.src===src?L:{src},tg=cur.target??guessTarget($('g-title').value)??'';
  let h=`<label>Meta em ${S.unit}</label><input type="number" id="l-target" min="0" step="any" value="${tg}" placeholder="Ex.: ${src==='bolso'?'3000':src==='fichario'?'156':'250'}">`;
  if(src==='ritmo'){let ts=[...new Set((d.activities||[]).map(a=>a.type).filter(x=>typeof x==='string'))].sort();h+=`<label>Contam as atividades</label><select id="l-type"><option value="">Todas</option>${ts.map(t=>`<option${cur.type===t?' selected':''}>${esc(t)}</option>`).join('')}</select><p class="muted">Conta cada dia com pelo menos uma atividade registrada no Ritmo.</p>`}
  if(src==='fichario'){let ts=(d.topics||[]).filter(t=>t&&!t.archived),walk=(pid,dep)=>ts.filter(t=>(t.parent||null)===pid).sort((a,b)=>(a.order||0)-(b.order||0)).map(t=>`<option value="${esc(t.id)}"${cur.topic===t.id?' selected':''}>${'— '.repeat(dep)+esc(t.name)}</option>`+(dep<3?walk(t.id,dep+1):'')).join('');h+=`<label>Contam os estudos de</label><select id="l-topic"><option value="">Todas as áreas</option>${walk(null,0)}</select><p class="muted">Soma o tempo das sessões registradas no Fichário.</p>`}
  if(src==='bolso'){let bx=(d.boxes||[]).filter(b=>b.owner!=='third'),met=cur.metric||(bx.length?'boxes':'sobra');h+=`<label>Como contar</label><select id="l-metric"><option value="boxes"${met==='boxes'?' selected':''}>Aportes nas caixinhas (menos resgates)</option><option value="sobra"${met==='sobra'?' selected':''}>Sobra do mês (receitas menos despesas)</option></select><div id="l-boxwrap"${met==='boxes'?'':' hidden'}><label>Caixinha</label><select id="l-box"><option value="">Todas as minhas caixinhas</option>${bx.map(b=>`<option value="${esc(b.id)}"${cur.box===b.id?' selected':''}>${esc(b.name||'Caixinha')}</option>`).join('')}</select>${bx.length?'':'<p class="muted">Você ainda não tem caixinhas no Bolso.</p>'}</div>`}
  if(extErr[src])h+=`<p class="muted">⚠ Não consegui ler o ${S.app} agora (${esc(extErr[src])}). A ligação fica salva e o progresso aparece quando ele carregar.</p>`;
  $('g-link').innerHTML=h;if($('l-metric'))$('l-metric').onchange=()=>$('l-boxwrap').hidden=$('l-metric').value!=='boxes'};
 $('g-src').onchange=()=>{if(L&&$('g-src').value!==L.src)L=null;linkUI()};
 $('g-parent').addEventListener('change',()=>{let par=state.goals.find(x=>x.id===$('g-parent').value);if(par?.link&&!$('g-src').value){L={...par.link};delete L.target;$('g-src').value=par.link.src;linkUI()}});
 if(!L&&isNew){let par=state.goals.find(x=>x.id===g.parent);if(par?.link){L={...par.link};delete L.target;$('g-src').value=L.src}}
 $('g-title').addEventListener('change',()=>{if(!$('g-src').value){let gs=guessSrc($('g-title').value,area($('g-area').value)?.name);if(gs&&isNew){$('g-src').value=gs;linkUI()}}else if($('l-target')&&!$('l-target').value){let t=guessTarget($('g-title').value);if(t)$('l-target').value=t}});
 linkUI();
 $('delete').hidden=isNew;$('err').textContent='';
 $('delete').onclick=async()=>{if(!confirm('Excluir esta meta? Metas ligadas a ela ficam soltas.'))return;try{await modify(s=>{s.goals=s.goals.filter(x=>x.id!==g.id);s.goals.forEach(x=>{if(x.parent===g.id)x.parent=''})});$('dlg').close()}catch(e){$('err').textContent=e.message}};
 $('editor').onsubmit=async e=>{e.preventDefault();let t=$('g-title').value.trim();if(!t){$('err').textContent='Dê um nome para a meta.';return}
  let next={...g,title:t,area:$('g-area').value,period:$('g-period').value,parent:$('g-parent').value,progress:+$('g-prog').value,status:$('g-status').value,note:$('g-note').value.trim()};delete next.link;next.hist=[...(g.hist||[])];if(isNew||next.progress!==g.progress)setHist(next,curM(),next.progress);
  let src=$('g-src').value;if(src){let tg=parseFloat(String($('l-target').value).replace(',','.'));if(!(tg>0)){$('err').textContent='Informe a meta em '+SOURCES[src].unit+'.';return}let l={src,target:tg};
   if(src==='ritmo'&&$('l-type').value)l.type=$('l-type').value;if(src==='fichario'&&$('l-topic').value)l.topic=$('l-topic').value;if(src==='bolso'){l.metric=$('l-metric').value;if(l.metric==='boxes'&&$('l-box').value)l.box=$('l-box').value}
   next.link=l;let v=measure(l,next.period);if(v!=null)next.progress=Math.max(0,Math.min(100,Math.round(v/tg*100)))}
  if(next.parent&&!pContains(state.goals.find(x=>x.id===next.parent)?.period||'',next.period))next.parent='';
  try{await modify(s=>{let i=s.goals.findIndex(x=>x.id===g.id);if(i>=0)s.goals[i]=next;else s.goals.push(next);if(pScope(next.period)!==pScope(g.period)||next.period!==g.period)s.goals.forEach(x=>{if(x.parent===next.id&&!pContains(next.period,x.period))x.parent=''})});$('dlg').close()}catch(e){$('err').textContent=e.message}};
 $('dlg').showModal()}

function heatColor(v){return `hsl(${8+v*12} 50% ${88-Math.abs(v-5)*1.2}%)`}
function renderEvolucao(){let rs=sortedReviews(),areas=activeAreas();
 let h=`<div class="row section"><h2>Evolução</h2></div>`;
 let gh='';
 let yg=state.goals.filter(g=>g.period.startsWith(String(year))&&!isMonth(g.period)).sort((a,b)=>pRank[pScope(b.period)]-pRank[pScope(a.period)]||(a.period<b.period?-1:1));
 if(yg.length){if(!yg.some(g=>g.id===selGoal))selGoal=yg[0].id;let g=yg.find(x=>x.id===selGoal),se=series(g),last=[...se].reverse().find(x=>x.v!=null);
  gh+=`<div class="card"><h3>Metas mês a mês · ${year}</h3><label>Meta</label><select id="evo-goal">${yg.map(x=>`<option value="${x.id}"${x.id===selGoal?' selected':''}>${esc(x.title)} (${pLabel(x.period)})</option>`).join('')}</select>
  <div class="section">${goalChart(g)}</div><p class="muted">Barras: progresso (%) no fim de cada mês${g.link?` (calculado pelo ${SOURCES[g.link.src].app})`:' (pelo que você registrou nas revisões e na meta)'}. Linha tracejada: ritmo para terminar no prazo. <span style="color:#4d7a5c">■</span> no ritmo · <span style="color:#b0855d">■</span> abaixo do ritmo</p>
  ${last?`<p class="section">${last.m===curM()?'Agora':'Em '+MESES[+last.m.slice(5)-1].toLowerCase()}: <strong>${last.v}%</strong> · o esperado ${last.m===curM()?'até hoje':'era'} ${last.exp}% ${last.v>=last.exp?'<span class="up">✓ no ritmo</span>':`<span class="down">${last.exp-last.v} pontos abaixo</span>`}</p>`:''}</div>`;
  gh+=`<div class="card"><h3>Todas as metas de ${year}</h3><p class="muted">Toque para ver o gráfico.</p>`+yg.map(x=>{let l=[...series(x)].reverse().find(y=>y.v!=null);return `<div class="entry" data-evogoal="${x.id}" style="cursor:pointer${x.id===selGoal?';background:#f1efe9;border-radius:10px;padding-left:8px':''}"><div><strong>${esc(x.title)}</strong><div class="muted">${pLabel(x.period)}${l?' · '+l.v+'%':''}</div></div>${spark(x)}</div>`}).join('')+`</div>`}
 if(!rs.length)return h+`<div class="card empty">Faça a primeira revisão para ver a evolução da roda.</div>`+gh;
 let pts=rs.map(r=>revAvg(r)),W=600,H=180,px=i=>rs.length===1?W/2:30+i*(W-60)/(rs.length-1),py=v=>H-25-(v/10)*(H-45);
 h+=`<div class="card"><h3>Média da roda</h3><svg viewBox="0 0 ${W} ${H}" style="width:100%;display:block">`+[0,5,10].map(v=>`<line x1="20" x2="${W-10}" y1="${py(v)}" y2="${py(v)}" stroke="#2d344518"/><text x="2" y="${py(v)+4}" font-size="11" fill="#6d7180">${v}</text>`).join('')+`<polyline fill="none" stroke="#3d4f6b" stroke-width="2.5" points="${pts.map((v,i)=>px(i)+','+py(v)).join(' ')}"/>`+pts.map((v,i)=>`<circle cx="${px(i)}" cy="${py(v)}" r="4.5" fill="#3d4f6b"/><text x="${px(i)}" y="${py(v)-10}" text-anchor="middle" font-size="12" font-weight="700" fill="#2d3445">${n1(v)}</text><text x="${px(i)}" y="${H-6}" text-anchor="middle" font-size="11" fill="#6d7180">${qShort(rs[i].q)}</text>`).join('')+`</svg></div>`;
 let last=rs.slice(-8);
 h+=`<div class="card"><h3>Notas por área</h3><p class="muted">Últimas ${last.length} revisões.</p><div class="heat section"><table><tr><th>Área</th>${last.map(r=>`<th>${qShort(r.q)}</th>`).join('')}<th>Δ</th></tr>`+areas.map(a=>{let vals=last.map(r=>r.scores[a.id]),f=vals.find(v=>typeof v==='number'),l=[...vals].reverse().find(v=>typeof v==='number'),dd=f!=null&&l!=null?l-f:null;return `<tr><td><span class="dot" style="background:${a.color}"></span>${esc(a.name)}</td>${vals.map(v=>typeof v==='number'?`<td style="background:${heatColor(v)}">${v}</td>`:'<td>–</td>').join('')}<td>${dd==null||dd===0?'=':`<span class="${dd>0?'up':'down'}">${dd>0?'+':''}${dd}</span>`}</td></tr>`}).join('')+`</table></div></div>`;
 let years=[...new Set(state.goals.map(g=>+g.period.slice(0,4)))].sort();
 if(years.length)h+=`<div class="card"><h3>Metas por ano</h3>`+years.map(y=>{let gs=state.goals.filter(g=>+g.period.slice(0,4)===y),act=gs.filter(g=>g.status!=='abandonada'),dn=gs.filter(g=>g.status==='concluida').length;return `<div class="entry"><div><strong>${y}</strong><div class="muted">${gs.length} metas · ${dn} concluídas</div><div class="bar"><i style="width:${act.length?avg(act.map(prog)):0}%"></i></div></div><strong>${act.length?Math.round(avg(act.map(prog)))+'%':'–'}</strong></div>`}).join('')+`</div>`;
 return h+gh}

function renderAjustes(){
 let h=`<div class="row section"><h2>Áreas da roda</h2><button class="primary" id="addarea">＋ Área</button></div><div class="card">`+state.areas.map(a=>`<div class="entry" data-area="${a.id}" style="cursor:pointer;${a.off?'opacity:.5':''}"><div><span class="dot" style="background:${a.color}"></span>${esc(a.name)}<div class="muted">${esc(a.group)}${a.off?' · fora da roda':''}</div></div><span class="muted">editar</span></div>`).join('')+`</div>`;
 h+=`<div class="card"><h3>Cópia de segurança</h3><p class="muted">Baixe seus dados em JSON ou restaure uma cópia.</p><div class="row section"><button id="export">Baixar backup</button><label class="small" style="margin:0"><input type="file" id="import" accept="application/json" hidden><span style="display:inline-block;padding:10px;border-radius:10px;background:#e6e9f0;cursor:pointer">Restaurar backup</span></label></div></div>`;
 return h}

function areaDialog(a){let isNew=!a;a=a||{id:uid(),name:'',group:'Pessoal',color:GROUPS.Pessoal};
 let used=state.reviews.some(r=>a.id in r.scores)||state.goals.some(g=>g.area===a.id);
 $('dt').textContent=isNew?'Nova área':'Editar área';
 $('fields').innerHTML=`<label>Nome</label><input id="a-name" required maxlength="40" value="${esc(a.name)}"><label>Grupo</label><input id="a-group" list="groups" maxlength="30" value="${esc(a.group)}"><datalist id="groups">${[...new Set([...Object.keys(GROUPS),...state.areas.map(x=>x.group)])].map(g=>`<option value="${esc(g)}">`).join('')}</datalist><label>Cor</label><input type="color" id="a-color" value="${a.color}" style="height:44px">${isNew?'':`<label><input type="checkbox" id="a-off" style="width:auto"${a.off?' checked':''}> Tirar da roda (mantém o histórico)</label>`}`;
 $('a-group').onchange=()=>{let c=GROUPS[$('a-group').value];if(c)$('a-color').value=c};
 $('delete').hidden=isNew;$('err').textContent='';
 $('delete').onclick=async()=>{if(used){$('err').textContent='Esta área já tem notas ou metas. Use "Tirar da roda" para escondê-la sem perder o histórico.';return}if(!confirm('Excluir esta área?'))return;try{await modify(s=>{s.areas=s.areas.filter(x=>x.id!==a.id)});$('dlg').close()}catch(e){$('err').textContent=e.message}};
 $('editor').onsubmit=async e=>{e.preventDefault();let nm=$('a-name').value.trim();if(!nm){$('err').textContent='Dê um nome.';return}
  let next={...a,name:nm,group:$('a-group').value.trim()||'Outros',color:$('a-color').value};if(!isNew){if($('a-off').checked)next.off=true;else delete next.off}
  try{await modify(s=>{let i=s.areas.findIndex(x=>x.id===a.id);if(i>=0)s.areas[i]=next;else s.areas.push(next)});$('dlg').close()}catch(e){$('err').textContent=e.message}};
 $('dlg').showModal()}

// ---------- Eventos ----------
document.addEventListener('click',e=>{let t=e.target.closest('button,[data-goal],[data-area],[data-evogoal]');if(!t)return;let ds=t.dataset;
 if(ds.tab){if(draft&&ds.tab!=='revisao'&&!confirm('Sair sem salvar a revisão?'))return;if(ds.tab!=='revisao')draft=null;tab=ds.tab;render()}
 else if(ds.gotab){tab=ds.gotab;render()}
 else if(ds.evogoal){selGoal=ds.evogoal;render();$("evo-goal")?.closest(".card").scrollIntoView({behavior:"smooth",block:"start"})}
 else if(ds.gotoyear){year=+ds.gotoyear;render();scrollTo(0,0)}
 else if(ds.q){selQ=ds.q;render()}
 else if(ds.review)startDraft(ds.review);
 else if(ds.newgoal)goalDialog(null,ds.newgoal);
 else if(ds.goal)goalDialog(state.goals.find(g=>g.id===ds.goal));
 else if(ds.area)areaDialog(area(ds.area));
 else if(t.id==='addarea')areaDialog(null);
 else if(t.id==='export'){let b=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='piao-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}});
document.addEventListener('change',async e=>{if(e.target.id==='evo-goal'){selGoal=e.target.value;render();return}if(e.target.id!=='import')return;let f=e.target.files[0];e.target.value='';if(!f)return;
 try{let s=JSON.parse(await f.text());if(!valid(s))throw Error('Arquivo incompatível. Nada foi alterado.');if(!confirm('Substituir todos os dados atuais por este backup?'))return;await persist(s)}catch(err){alert(err.message)}});
$('cancel').onclick=()=>$('dlg').close();
$('prevy').onclick=()=>{if(draft)return;year--;render()};$('nexty').onclick=()=>{if(draft)return;year++;render()};

// ---------- Login ----------
$('loginform').onsubmit=async e=>{e.preventDefault();$('loginmsg').textContent='Entrando…';try{let {data,error}=await sb.auth.signInWithPassword({email:$('email').value,password:$('password').value});if(error)throw error;await load(data.user)}catch(e){$('loginmsg').textContent=e.message}};
$('signup').onclick=async()=>{if(!$('loginform').reportValidity())return;$('loginmsg').textContent='Criando conta…';try{let {data,error}=await sb.auth.signUp({email:$('email').value,password:$('password').value,options:{emailRedirectTo:location.origin+location.pathname}});if(error)throw error;if(data.session)await load(data.user);else $('loginmsg').textContent='Confira seu e-mail para confirmar a conta.'}catch(e){$('loginmsg').textContent=e.message}};
$('google').onclick=async()=>{try{let {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});if(error)throw error}catch(e){$('loginmsg').textContent=e.message}};
$('logout').onclick=async()=>{if(draft&&!confirm('Sair sem salvar a revisão?'))return;await sb.auth.signOut();user=null;revision=null;draft=null;state=initial();$('app').hidden=true;$('login').hidden=false;$('loginmsg').textContent=''};
(async()=>{if(!sb){$('loginmsg').textContent='Não foi possível carregar o Supabase. Verifique a conexão.';return}try{let {data,error}=await sb.auth.getSession();if(error)throw error;if(data.session)await load(data.session.user)}catch(e){$('loginmsg').textContent=e.message}})();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')loadExt()});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
