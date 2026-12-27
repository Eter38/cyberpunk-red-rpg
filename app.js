(()=>{
const $=id=>document.getElementById(id);
const attrs=['Inteligência','Reflexos','Destreza','Técnica','Cool','Força de Vontade','Sorte','Movimento','Corpo','Empatia'];
const roles=['Rockerboy','Solo','Netrunner','Tech','Medtech','Media','Exec','Lawman','Fixer','Nomad'];
const categories={
'Percepção':['Concentration','Conceal/Reveal Object','Lip Reading','Perception','Tracking'],
'Corpo':['Athletics','Contortionist','Dance','Endurance','Resist Torture/Drugs','Stealth'],
'Controle':['Drive Land Vehicle','Pilot Air Vehicle','Pilot Sea Vehicle','Riding'],
'Educação':['Accounting','Animal Handling','Bureaucracy','Business','Composition','Criminology','Cryptography','Deduction','Education','Gamble','Language','Library Search','Local Expert','Science','Tactics','Wilderness Survival'],
'Luta':['Brawling','Evasion','Martial Arts','Melee Weapon'],
'Performance':['Acting','Play Instrument'],
'Armas de distância':['Archery','Autofire','Handgun','Heavy Weapons','Shoulder Arms'],
'Social':['Bribery','Conversation','Human Perception','Interrogation','Persuasion','Personal Grooming','Streetwise','Trading','Wardrobe & Style'],
'Técnica':['Air Vehicle Tech','Basic Tech','Cybertech','Demolitions','Electronics/Security Tech','First Aid','Forgery','Land Vehicle Tech','Paint/Draw/Sculpt','Paramedic','Photography/Film','Pick Lock','Pick Pocket','Sea Vehicle Tech','Weaponstech']
};
let client=null,user=null,campaign=null,skillValues={},characterId=null;
const ready=()=>window.SUPABASE_URL&&window.SUPABASE_ANON_KEY&&!window.SUPABASE_URL.includes('COLE_')&&!window.SUPABASE_ANON_KEY.includes('COLE_');
$('role').innerHTML=roles.map(x=>`<option>${x}</option>`).join('');
$('stats').innerHTML=attrs.map((x,i)=>`<div class="stat"><small>${x.toUpperCase()}</small><input id="a${i}" type="number" min="1" max="10" value="5"></div>`).join('');
$('skills').innerHTML=Object.entries(categories).map(([c,ss])=>`<details class="skillcat" open><summary>${c.toUpperCase()}</summary><div class="skillgrid">${ss.map(s=>`<label class="skill">${s}<input data-skill="${s}" type="number" min="0" max="10" value="0"></label>`).join('')}</div></details>`).join('');
$('skills').querySelectorAll('[data-skill]').forEach(x=>x.oninput=()=>skillValues[x.dataset.skill]=Number(x.value)||0);
function hp(){let a=Number($('a8').value)||1,b=Number($('a5').value)||1;return Math.ceil(10+5*(a+b)/2)}
function updateHp(){$('hpmax').textContent=hp();$('hpcurrent').max=hp()}
for(let i=0;i<10;i++)$('a'+i).oninput=updateHp;updateHp();
function msg(id,t){$(id).textContent=t}
function showApp(){ $('auth').hidden=true;$('app').hidden=false;$('who').textContent=user.email;loadCampaigns()}
function tab(v){document.querySelectorAll('nav button[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==v)}
document.querySelectorAll('nav button[data-view]').forEach(b=>b.onclick=()=>tab(b.dataset.view));
async function init(){if(!ready()){msg('authmsg','Falta configurar o Supabase. Siga o README_SETUP.md antes de entrar.');$('signup').disabled=true;$('login').disabled=true;return}
client=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
const {data:{session}}=await client.auth.getSession();if(session){user=session.user;showApp()}
client.auth.onAuthStateChange((_e,s)=>{if(s){user=s.user;showApp()}else{user=null;$('auth').hidden=false;$('app').hidden=true;$('who').textContent='OFFLINE'}})
}
$('signup').onclick=async()=>{let {error}=await client.auth.signUp({email:$('email').value,password:$('password').value});msg('authmsg',error?error.message:'Conta criada! Verifique seu e-mail para confirmar o cadastro.')};
$('login').onclick=async()=>{let {error}=await client.auth.signInWithPassword({email:$('email').value,password:$('password').value});msg('authmsg',error?error.message:'Entrando...')};
$('logout').onclick=()=>client.auth.signOut();
async function loadCampaigns(){let {data,error}=await client.from('memberships').select('campaign_id,role,campaigns(id,name,invite_code,owner_id)').eq('user_id',user.id);if(error){msg('activecampaign','Erro ao carregar campanhas: '+error.message);return}
$('campaignlist').innerHTML='';(data||[]).forEach(m=>{let c=m.campaigns;let b=document.createElement('button');b.className='secondary';b.textContent=c.name+' — '+m.role;b.onclick=()=>selectCampaign(c,m.role);$('campaignlist').append(b)});if(!campaign&&data?.length)selectCampaign(data[0].campaigns,data[0].role)}
async function selectCampaign(c,r){campaign={...c,memberRole:r};$('activecampaign').textContent=`${c.name} | Código: ${c.invite_code} | Seu acesso: ${r}`;await loadRoster();await loadEnemies();await loadNotes()}
$('createcampaign').onclick=async()=>{let name=$('newcampaign').value.trim();if(!name)return;let code=Math.random().toString(36).slice(2,8).toUpperCase();let {data,error}=await client.from('campaigns').insert({name,invite_code:code,owner_id:user.id}).select().single();if(error)return alert(error.message);let m=await client.from('memberships').insert({campaign_id:data.id,user_id:user.id,role:'master'});if(m.error)return alert(m.error.message);await loadCampaigns();selectCampaign(data,'master')};
$('joincampaign').onclick=async()=>{let {data,error}=await client.rpc('join_campaign',{invite:$('invite').value.trim().toUpperCase()});if(error)return alert(error.message);await loadCampaigns();alert('Você entrou na campanha!')};
$('savechar').onclick=async()=>{if(!campaign)return alert('Entre em uma campanha primeiro.');let stats=Array.from({length:10},(_,i)=>Number($('a'+i).value)||1);let skills={};$('skills').querySelectorAll('[data-skill]').forEach(x=>skills[x.dataset.skill]=Number(x.value)||0);let payload={campaign_id:campaign.id,user_id:user.id,name:$('charname').value,player_name:$('playername').value,role:$('role').value,origin:$('origin').value,stats,skills,hp_max:hp(),hp_current:Number($('hpcurrent').value)||hp()};if(!payload.name)return alert('Informe o nome do personagem.');let q=characterId?client.from('characters').update(payload).eq('id',characterId):client.from('characters').insert(payload);let {error}=await q;if(error)return msg('charmsg',error.message);msg('charmsg','Ficha salva e sincronizada com a campanha!');await loadRoster()};
async function loadRoster(){if(!campaign)return;let {data,error}=await client.from('characters').select('*').eq('campaign_id',campaign.id);if(error)return msg('roster',error.message);$('roster').innerHTML=(data||[]).map(c=>`<div class="card"><b>${escapeHtml(c.name)}</b> — ${escapeHtml(c.role)}<br><span class="muted">Jogador: ${escapeHtml(c.player_name||'—')} | PV: ${c.hp_current}/${c.hp_max}</span><div class="muted">Atributos: ${(c.stats||[]).join(' / ')}</div><button class="secondary" data-openchar="${c.id}">VER / EDITAR</button></div>`).join('')||'Nenhuma ficha cadastrada.';$('roster').querySelectorAll('[data-openchar]').forEach(b=>b.onclick=()=>{let c=data.find(x=>x.id===b.dataset.openchar);if(c.user_id!==user.id&&campaign.memberRole!=='master')return alert('Somente o dono da ficha ou o mestre pode abrir.');fillCharacter(c);tab('character')})}
function fillCharacter(c){characterId=c.id;$('charname').value=c.name;$('playername').value=c.player_name||'';$('role').value=c.role;$('origin').value=c.origin||'';(c.stats||[]).forEach((v,i)=>$('a'+i).value=v);skillValues=c.skills||{};$('skills').querySelectorAll('[data-skill]').forEach(x=>x.value=skillValues[x.dataset.skill]||0);updateHp();$('hpcurrent').value=c.hp_current}
$('savenotes').onclick=async()=>{if(!campaign||campaign.memberRole!=='master')return alert('Somente o mestre pode salvar anotações.');let {error}=await client.from('campaigns').update({notes:$('notes').value}).eq('id',campaign.id);alert(error?error.message:'Anotações salvas!')};
async function loadNotes(){if(!campaign)return;let {data}=await client.from('campaigns').select('notes').eq('id',campaign.id).single();$('notes').value=data?.notes||''}
$('addenemy').onclick=async()=>{if(!campaign||campaign.memberRole!=='master')return alert('Somente o mestre pode cadastrar inimigos.');let {error}=await client.from('enemies').insert({campaign_id:campaign.id,name:$('enemyname').value,type:$('enemytype').value,hp:Number($('enemyhp').value),armor:Number($('enemyarmor').value),attack:$('enemyattack').value,notes:$('enemynotes').value});if(error)return alert(error.message);await loadEnemies()};
async function loadEnemies(){if(!campaign)return;let {data,error}=await client.from('enemies').select('*').eq('campaign_id',campaign.id);if(error)return;$('enemies').innerHTML=(data||[]).map(e=>`<div class="card"><b>${escapeHtml(e.name)}</b> — ${escapeHtml(e.type||'')}<p class="muted">PV ${e.hp} | Armadura ${e.armor} | ${escapeHtml(e.attack||'')} | ${escapeHtml(e.notes||'')}</p></div>`).join('')}
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
init();
})();