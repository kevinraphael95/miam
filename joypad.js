/* ---------- MANETTE ---------- */
// À charger après game.js. La manette simule les touches du clavier.
(()=>{
  const FLECHES=[null,'ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  let dirAvant=0, avant={};
  const touche=(type,code)=>(document.activeElement||document.body).dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
  const visible=id=>!$(id).hidden;

  // cadre bien visible sur l'élément sélectionné tant qu'on joue à la manette
  const style=document.createElement('style');
  style.textContent='.manette input:focus,.manette button:focus{outline:.3rem solid #4dc3ff;outline-offset:3px}';
  document.head.append(style);
  addEventListener('pointerdown',()=>document.body.classList.remove('manette'));

  function valider(){
    if(visible('fin'))return $('retour').click();
    if(!visible('vestiaire')&&!visible('menu'))return touche('keydown','Space'); // bombe
    const el=document.activeElement;
    if(el.tagName==='BUTTON')el.click();
    else if(el.tagName==='INPUT')$(el.id==='code'?'join':'create').click();
    else touche('keydown','ArrowDown'); // rien de sélectionné : on prend le premier élément
  }

  function lire(){
    requestAnimationFrame(lire);
    const pads=[...(navigator.getGamepads?.()||[])].filter(Boolean);
    const appui=i=>pads.some(p=>p.buttons[i]?.pressed);

    // croix directionnelle, sinon stick gauche
    let dir=appui(12)?1:appui(13)?2:appui(14)?3:appui(15)?4:0;
    if(!dir)for(const p of pads){
      const [x=0,y=0]=p.axes;
      if(Math.max(Math.abs(x),Math.abs(y))>.5){dir=Math.abs(x)>Math.abs(y)?(x<0?3:4):(y<0?1:2);break}
    }
    if(dir||pads.some(p=>p.buttons.some(b=>b.pressed)))document.body.classList.add('manette');
    if(dir!==dirAvant){
      if(dirAvant)touche('keyup',FLECHES[dirAvant]);
      if(dir)touche('keydown',FLECHES[dir]);
      dirAvant=dir;
    }

    // boutons : une seule action par appui
    const clic=i=>{const a=appui(i),neuf=a&&!avant[i];avant[i]=a;return neuf};
    if(clic(0))valider();                                   // A : bombe / valider
    if(clic(1)&&visible('vestiaire'))$('fermer').click();   // B : fermer le vestiaire
    if(clic(3)&&visible('room')&&visible('habits'))$('habits').click(); // Y : vestiaire
    const mode=$('mode'); // absent du jeu de bombes
    if(clic(2)&&host&&mode&&!mode.hidden)mode.selectedIndex=(mode.selectedIndex+1)%mode.options.length; // X : mode
    if(clic(9)&&host&&visible('start'))$('start').click();  // Start : lancer la partie
  }
  lire();
})();
