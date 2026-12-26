const $=id=>document.getElementById(id), W=19, H=13, T=40, PREFIX='miamk95-';
const COLORS=['#ff5d5d','#4dc3ff','#6ee06e','#d58bff'], SPAWN=[[9,11],[1,3],[17,3],[9,3]], DIRS=[[0,0],[0,-1],[0,1],[-1,0],[1,0]];
let peer, host=false, hostConn, code='', myId=0, players=[], S=null;
const HEROS=['fox','frog','panda','octopus','cat','dog','koala','tiger'];
const NOMS=['Renard','Grenouille','Panda','Pieuvre','Chat','Chien','Koala','Tigre'];
const load=k=>{try{return localStorage.getItem('miam_'+k)}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem('miam_'+k,v)}catch{}};
let hero=Number(load('hero'))||0;if(!HEROS[hero])hero=0;
const libre=()=>{const l=HEROS.map((_,i)=>i).filter(i=>!players.some(q=>q.hero===i));return l[Math.random()*l.length|0]};
const pris=n=>players.some(q=>q.name.toLowerCase()===n.toLowerCase());
let liste=[], vu=0;
const msg=t=>$('msg').textContent=t;
const name=()=>$('pseudo').value.trim().slice(0,12)||'Anonyme';

function enter(){
  save('pseudo',$('pseudo').value);document.body.classList.add('salon');$('code-salle').textContent=code;
  $('menu').hidden=true;$('room').hidden=false;$('game').hidden=false;$('pad').hidden=false;
  document.activeElement.blur();
}

/* ---------- HÔTE ---------- */
function create(){
  code=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random()*24|0]).join('');
  msg('Création de la salle…');
  peer=new Peer(PREFIX+code);
  peer.on('open',()=>{host=true;players=[newPlayer(0,name(),null,Math.random()*HEROS.length|0)];enter();$('start').hidden=false;msg('Salle '+code+' : envoie le code à tes potes.');newMap(false);lobby();setInterval(tick,1000/30)});
  peer.on('connection',c=>{
    let p;
    c.on('data',d=>{
      if(!p&&d.t==='hello'){
        const id=[1,2,3].find(i=>!players.some(q=>q.id===i));
        if(id===undefined){c.send({t:'bye',why:'Salle pleine.'});return}
        const pseudo=String(d.name).trim().slice(0,12)||'Anonyme';
        if(pris(pseudo)){c.send({t:'refus',why:'Le pseudo « '+pseudo+' » est déjà pris, choisis-en un autre.'});return}
        p=newPlayer(id,pseudo,c,libre());players.push(p);if(!S.play){const [x,y]=SPAWN[id];Object.assign(p,{x,y,tx:x,ty:y,alive:true,cur:0,ghost:false,lives:3,score:0,safe:0,wait:0,want:0})}c.send({t:'welcome',id});lobby();
      }else if(p&&d.t==='skin'){skin(p,d.hero);
      }else if(p&&d.t==='input'){
        if([1,2,3,4].includes(d.dir))p.want=d.dir;
        if(d.bomb)p.wantBomb=true;
      }
    });
    c.on('close',()=>{if(p){if(players.includes(p))msg(p.name+' a quitté la partie.');players=players.filter(q=>q!==p);lobby()}});
  });
  peer.on('error',e=>msg('Erreur réseau : '+e.type+'. Recharge la page.'));
}
function skin(p,i){
  if(S.play||!Number.isInteger(i)||!HEROS[i]||players.some(q=>q.hero===i))return;
  p.hero=i;lobby();
}
function newPlayer(id,n,conn,hero){return{id,hero,name:n,conn,wins:0,alive:false,x:0,y:0,tx:0,ty:0,dir:0,max:1,range:1}}
const send=d=>players.forEach(p=>p.conn&&p.conn.open&&p.conn.send(d));
function lobby(){
  const list=players.map(({id,name,wins,hero})=>({id,name,wins,hero}));
  send({t:'lobby',list});showPlayers(list);
}
const MAZE=["###################","#o.......#.......o#","#.##.###.#.###.##.#","#.................#","#.##.#.#####.#.##.#","#....#...#...#....#","####.###.#.###.####","#....#.......#....#","#.##.#.## ##.#.##.#","#..#...#   #...#..#","##.#.#.#####.#.#.##","#o...#.......#...o#","###################"];
const MAISON=[[9,9],[8,9],[10,9]];
let tour=0;
const place=(e,[x,y])=>Object.assign(e,{x,y,tx:x,ty:y,cur:0});
function newMap(play){
  const grid=MAZE.join('').split('').map(c=>c==='#'?1:!play?0:c==='.'?2:c==='o'?3:0);
  const mode=$('mode').value;
  S={grid,play,mode,text:'',peur:0,bots:[]};
  const chasseur=players[tour%players.length];
  if(play&&mode==='chasse')tour++;
  let g=0;
  players.forEach(p=>{
    p.ghost=play&&mode==='chasse'&&p!==chasseur;
    p.home=p.ghost?MAISON[g++]:SPAWN[p.id];
    place(p,p.home);
    Object.assign(p,{alive:true,lives:3,score:0,wait:p.ghost?3:0,safe:0,want:0,dir:0});
  });
  if(play)for(let i=g;i<3;i++)S.bots.push(place({home:MAISON[i],wait:3+i*2},MAISON[i]));
}
const libreCase=(x,y)=>S.grid[y*W+x]!==1;
const peut=(e,d)=>d&&libreCase(e.tx+DIRS[d][0],e.ty+DIRS[d][1]);
function avance(e,vitesse,choisir){
  let reste=vitesse/30;
  while(reste>0){
    if(e.x===e.tx&&e.y===e.ty){
      e.cur=choisir(e);
      if(!peut(e,e.cur))return;
      e.tx+=DIRS[e.cur][0];e.ty+=DIRS[e.cur][1];
    }
    const d=Math.abs(e.tx-e.x)+Math.abs(e.ty-e.y), pas=Math.min(reste,d);
    e.x=pas===d?e.tx:e.x+Math.sign(e.tx-e.x)*pas;
    e.y=pas===d?e.ty:e.y+Math.sign(e.ty-e.y)*pas;
    reste-=pas;
  }
}
const joueur=p=>peut(p,p.want)?p.want:p.cur;
function robot(b){
  const inverse=[0,2,1,4,3][b.cur];
  let choix=[1,2,3,4].filter(d=>peut(b,d)&&d!==inverse);
  if(!choix.length)return inverse;
  const proies=players.filter(p=>p.alive&&!p.ghost);
  if(!proies.length||Math.random()<.3)return choix[Math.random()*choix.length|0];
  const loin=d=>Math.min(...proies.map(p=>Math.hypot(b.tx+DIRS[d][0]-p.x,b.ty+DIRS[d][1]-p.y)));
  return choix.sort((a,c)=>(loin(a)-loin(c))*(S.peur>0?-1:1))[0];
}
function tick(){
  const dt=1/30;
  if(S.play){
    S.peur=Math.max(0,S.peur-dt);
    const fantomes=[...S.bots,...players.filter(p=>p.ghost)];
    for(const e of fantomes){
      if(e.wait>0){e.wait-=dt;continue}
      avance(e,S.peur>0?2.8:e.id===undefined?4.2:4.7,e.id===undefined?robot:joueur);
    }
    for(const p of players){
      if(p.ghost||!p.alive)continue;
      p.safe=Math.max(0,p.safe-dt);
      avance(p,5,joueur);
      const i=Math.round(p.y)*W+Math.round(p.x), c=S.grid[i];
      if(c===2){S.grid[i]=0;p.score+=10}
      if(c===3){S.grid[i]=0;p.score+=50;S.peur=7}
      for(const f of fantomes){
        if(f.wait>0||Math.hypot(f.x-p.x,f.y-p.y)>.6)continue;
        if(S.peur>0){p.score+=200;place(f,f.home);f.wait=3}
        else if(!p.safe){p.lives--;p.alive=p.lives>0;place(p,p.home);p.safe=2;break}
      }
    }
    const mangeurs=players.filter(p=>!p.ghost), fini=!S.grid.some(c=>c>1);
    if(fini||!mangeurs.some(p=>p.alive))termine(mangeurs,fini);
  }else players.forEach(p=>avance(p,5,joueur));
  const state={...S,bots:S.bots.map(({x,y,wait})=>({x,y,wait})),p:players.map(({id,name,x,y,alive,hero,ghost,lives,score,safe})=>({id,name,x,y,alive,hero,ghost,lives,score,safe}))};
  send({t:'state',state});draw(state);
}
function termine(mangeurs,vide){
  S.play=false;
  let gagnants;
  if(S.mode==='chasse'){
    gagnants=vide?mangeurs:players.filter(p=>p.ghost);
    S.text=vide?mangeurs[0].name+' a tout mangé !':'Les fantômes gagnent !';
  }else{
    const top=Math.max(...mangeurs.map(p=>p.score));
    gagnants=mangeurs.filter(p=>p.score===top);
    S.text=gagnants.map(p=>p.name).join(' et ')+' : '+top+' points !';
  }
  gagnants.forEach(p=>p.wins++);lobby();
  setTimeout(()=>{newMap(false);$('start').hidden=false},4000);
}

/* ---------- INVITÉ ---------- */
function join(){
  code=$('code').value.trim().toUpperCase();
  if(code.length!==5)return msg('Le code fait 5 lettres.');
  msg('Connexion…');
  if(peer)peer.destroy();
  peer=new Peer();
  peer.on('open',()=>{
    hostConn=peer.connect(PREFIX+code);
    hostConn.on('open',()=>hostConn.send({t:'hello',name:name(),hero}));
    hostConn.on('data',d=>{
      if(d.t==='welcome'){myId=d.id;enter();msg('Salle '+code+' : attends le lancement.')}
      if(d.t==='lobby')showPlayers(d.list);
      if(d.t==='state'){vu=Date.now();draw(d.state)}
      if(d.t==='bye')fin(d.why);
      if(d.t==='refus'){msg(d.why);hostConn.off('close');hostConn.close();$('pseudo').focus()}
    });
    hostConn.on('close',()=>fin('Le maître de jeu a quitté la partie.'));
  });
  peer.on('error',e=>msg(e.type==='peer-unavailable'?'Aucune salle avec ce code.':'Erreur réseau : '+e.type));
}

let fini=false, devant=false;
function fin(texte){
  if(fini)return;fini=true;
  $('fin-texte').textContent=texte;$('fin').hidden=false;
  for(const i of ['menu','room','vestiaire','habits','players','game','pad','msg'])$(i).hidden=true;
  peer.destroy();
}
setInterval(()=>{if(!host&&vu&&Date.now()-vu>6000)fin('Le maître de jeu a quitté la partie.')},1000);
addEventListener('pagehide',()=>{if(host)send({t:'bye',why:'Le maître de jeu a quitté la partie.'})});
$('retour').onclick=()=>location.href=location.pathname;

/* ---------- AFFICHAGE ---------- */
function showPlayers(list){
  liste=list;
  [...$('heros').children].forEach((b,i)=>{
    const q=list.find(p=>p.hero===i);
    b.setAttribute('aria-pressed',!!q&&q.id===myId);
    b.disabled=!!q&&q.id!==myId;
  });
  $('players').replaceChildren(...list.map(p=>{
    const li=document.createElement('li');
    li.style.borderColor=COLORS[p.id];
    const av=new Image();av.src='assets/'+HEROS[p.hero]+'.svg';av.alt=NOMS[p.hero];
    li.append(av,p.name+(p.id===myId?' (toi)':'')+' 🏆 '+p.wins);
    if(host&&p.id){
      const k=document.createElement('button');k.textContent='✕';k.title='Virer';
      k.onclick=()=>{const q=players.find(o=>o.id===p.id);if(!q)return;q.conn.send({t:'bye',why:'Le maître de session t’a viré.'});players=players.filter(o=>o!==q);lobby();setTimeout(()=>q.conn.close(),300)};
      li.append(k);
    }
    return li;
  }));
}
const g=$('game').getContext('2d');g.scale(2,2);
const IMG={};for(const n of [...HEROS,'ghost']){IMG[n]=new Image();IMG[n].src='assets/'+n+'.svg'}
const img=(n,x,y,s)=>{if(IMG[n].naturalWidth)g.drawImage(IMG[n],x-s/2,y-s/2,s,s)};
function rond(x,y,r,couleur){g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=couleur;g.fill()}
function label(t,x,y,size){g.font=size+'px Titre,system-ui';g.lineJoin='round';g.lineWidth=4;g.strokeStyle='#1b1230';g.strokeText(t,x,y);g.fillStyle='#fff';g.fillText(t,x,y)}
function fantome(x,y,peur){
  if(peur)rond(x,y,19,'#2f6bff');
  g.globalAlpha=peur?.6:1;img('ghost',x,y,42);g.globalAlpha=1;
}
function draw(s){
  if(fini)return;
  $('habits').hidden=$('mode').hidden=s.play;
  if(!host)$('mode').hidden=true;
  if(s.play)$('vestiaire').hidden=true;
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#1d1440';g.fillRect(0,0,W*T,H*T);
  s.grid.forEach((c,i)=>{
    const x=i%W*T,y=(i/W|0)*T;
    if(c===1){g.beginPath();g.roundRect(x+2,y+2,T-4,T-4,10);g.fillStyle='#4b3aa8';g.fill();g.lineWidth=3;g.strokeStyle='#8f7bff';g.stroke()}
    if(c===2)rond(x+20,y+20,4,'#ffe9a8');
    if(c===3)rond(x+20,y+20,10+Math.sin(Date.now()/150)*2,'#ffd23f');
  });
  s.bots.forEach(b=>fantome(b.x*T+20,b.y*T+20,s.peur>0));
  for(const p of s.p){
    if(!p.alive)continue;
    const x=p.x*T+20,y=p.y*T+20;
    g.globalAlpha=p.safe>0&&Date.now()%300<150?.3:1;
    rond(x,y,18,COLORS[p.id]);
    if(p.ghost)fantome(x,y,s.peur>0);else img(HEROS[p.hero],x,y,38);
    g.globalAlpha=1;
    label(p.name,x,y<60?y+26:y-26,13);
  }
  if(s.play)s.p.forEach((p,i)=>label(p.name+(p.ghost?' 👻':' '+'❤'.repeat(p.lives)+' '+p.score),95+i*190,20,15));
  if(s.text){label(s.text,W*T/2,H*T/2,34)}
}

/* ---------- COMMANDES ---------- */
const KEYS={ArrowUp:1,KeyW:1,ArrowDown:2,KeyS:2,ArrowLeft:3,KeyA:3,ArrowRight:4,KeyD:4};
let held=[];
function input(bomb){
  const dir=held[held.length-1]||0;
  if(host){if(dir)players[0].want=dir}
  else if(hostConn&&hostConn.open)hostConn.send({t:'input',dir,bomb});
}
const press=d=>{held=held.filter(x=>x!==d).concat(d);input()}, release=d=>{held=held.filter(x=>x!==d);input()};
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||(!KEYS[e.code]&&e.code!=='Space'))return;
  e.preventDefault();if(e.repeat)return;
  e.code==='Space'?input(true):press(KEYS[e.code]);
});
addEventListener('keyup',e=>{if(KEYS[e.code])release(KEYS[e.code])});
addEventListener('blur',()=>{held=[];input()});
document.querySelectorAll('#pad button').forEach(b=>{
  const d=+b.dataset.d;
  b.onpointerdown=()=>d?press(d):input(true);
  b.onpointerup=b.onpointerleave=b.onpointercancel=()=>{if(d)release(d)};
});
$('create').onclick=()=>{$('create').disabled=true;create()};
$('join').onclick=join;
$('start').onclick=()=>{$('start').hidden=true;$('start').blur();newMap(true);lobby()};
$('copy').onclick=()=>navigator.clipboard.writeText(code).then(()=>msg('Code copié : '+code),()=>msg('Code : '+code));
$('code').value=new URLSearchParams(location.search).get('salle')||'';

/* ---------- MENU ---------- */
$('heros').replaceChildren(...HEROS.map((h,i)=>{
  const b=document.createElement('button'),av=new Image();
  b.className='hero';b.title=NOMS[i];av.src='assets/'+h+'.svg';av.alt=NOMS[i];
  b.append(av);
  b.onclick=()=>{
    $('vestiaire').hidden=true;b.blur();hero=i;save('hero',i);
    if(host)skin(players[0],i);else if(hostConn&&hostConn.open)hostConn.send({t:'skin',hero:i});
  };
  return b;
}));
$('pseudo').value=load('pseudo')||'';
$('habits').onclick=()=>{$('vestiaire').hidden=!$('vestiaire').hidden;$('habits').blur()};
$('fermer').onclick=()=>$('vestiaire').hidden=true;

/* ---------- NAVIGATION AU CLAVIER ---------- */
addEventListener('keydown',e=>{
  const vest=!$('vestiaire').hidden, menu=!$('menu').hidden;
  if(!vest&&!menu)return;
  const el=document.activeElement, champ=el.tagName==='INPUT';
  if(e.code==='Escape'&&vest){$('vestiaire').hidden=true;el.blur();return}
  if(e.code==='Enter'&&champ){e.preventDefault();$(el.id==='code'?'join':'create').click();return}
  if(e.code==='Enter'||(e.code==='Space'&&!champ)){e.stopImmediatePropagation();return}
  // dans un champ de texte, seules les flèches haut et bas naviguent
  const d=champ?{ArrowUp:1,ArrowDown:2}[e.code]:KEYS[e.code];
  if(!d)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  const items=[...$(vest?'vestiaire':'menu').querySelectorAll('input,button')].filter(x=>!x.disabled);
  const i=items.indexOf(el);
  if(i<0)return items[0].focus();
  let cible;
  if(vest&&(d===1||d===2)){
    // on va vers le bouton le plus proche dans la rangée au-dessus ou en dessous
    const r=el.getBoundingClientRect(), sens=d===2?1:-1;
    const ecart=x=>{const q=x.getBoundingClientRect();return{x,dy:(q.top-r.top)*sens,dx:Math.abs(q.left+q.width/2-r.left-r.width/2)}};
    cible=items.map(ecart).filter(o=>o.dy>r.height/2).sort((a,b)=>a.dy-b.dy||a.dx-b.dx)[0]?.x;
  }else cible=items[(i+(d===2||d===4?1:-1)+items.length)%items.length];
  cible?.focus();
},true);
new MutationObserver(()=>{
  if($('vestiaire').hidden)return;
  held=[];input();
  ($('heros').querySelector('[aria-pressed=true]')||$('fermer')).focus();
}).observe($('vestiaire'),{attributes:true,attributeFilter:['hidden']});
