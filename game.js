"use strict";
/* Anna — O Labirinto da Mente Brilhante (PWA iOS)
   Conversao fiel do jogo Android original (Java/Canvas) para HTML5 Canvas.
   Mesmas 12 fases, mecanicas, arte e identidade. Sem coleta de dados:
   progresso e recordes ficam no localStorage do aparelho. */
(function () {
  const VW = 1280, VH = 720;
  const S_MENU=0,S_STORY=1,S_HOW=2,S_LEVELS=3,S_PLAY=4,S_PAUSE=5,S_WIN=6,S_OVER=7,S_FINAL=8,S_QUIZ=9,S_HINT=10;
  const CHAPTERS=["Cap. I — Biblioteca Infinita","Cap. II — Jardim de Vidro","Cap. III — Relógio Submerso","Cap. IV — Observatório"];
  const NAMES=["Estantes que Sussurram","Engrenagens Gêmeas","A Sequência das Runas","Lago Congelado","Ventos Cruzados","O Espelho de Luz","Teto do Mundo","Coração do Relógio","A Maré que Sobe","Portões da Lógica","Torre do Silêncio","Guardião do Esquecimento"];
  const OBJECTIVES=["Anna, acione os 2 interruptores e pegue a chave.","Plataformas sincronizadas: ritmo é tudo, Anna.","Memorize a sequência das runas e repita nos totens.","Gelo escorregadio: freie antes da borda, Anna.","Use o vento a seu favor — e contra ele também.","Empurre o cristal até o sensor e acenda o feixe.","Portais invertem a gravidade. Ande pelo teto, Anna.","Interruptores temporizados: corra contra o relógio!","A água está subindo. Não pare, Anna!","Responda aos portões da lógica para avançar.","Suba a torre. Checkpoints raros, foco total.","Ative os 3 núcleos em ordem e vença o Guardião!"];
  const HINTS=["Os interruptores ficam em rotas altas. O pulo duplo + dash alcança a estante da direita; a chave só aparece no caminho depois dos dois acesos.","As plataformas gêmeas se movem em oposição: embarque quando a sua estiver subindo e pule no topo do ciclo. O segundo interruptor abre o portão final.","A sequência está gravada na placa dourada no início. Toque os totens com o botão ✋ na ordem exata; errar zera o progresso, mas não machuca.","No gelo, solte o direcional cedo e use toques curtos. O bloco sobre o botão mantém o portão aberto; empurre andando contra ele.","As setas mostram o vento. Contra o vento, use dash no ar; a favor, pule mais cedo porque você voa mais longe.","Empurre o bloco de cristal para cima do sensor roxo no chão. O feixe acende e o portão abre enquanto ele estiver lá.","Entre no portal e ande pelo teto; o segundo portal devolve a gravidade. Cristais azuis recarregam o pulo duplo no ar.","Cada interruptor dourado abre seu portão por poucos segundos (veja a contagem). Ative, dash, e não volte para coletar nada no caminho.","A maré sobe sem parar depois do primeiro checkpoint. Priorize subir; o fragmento fica num desvio rápido à esquerda, pegue só se estiver adiantada.","Leia com calma: as perguntas são de sequência e lógica pura. Errar não machuca — tente de novo. O fragmento exige acertar o portão secreto.","A torre é vertical: use as plataformas que piscam no ritmo delas e descanse nos poucos checkpoints. Cair custa um coração e volta ao checkpoint.","O Guardião ataca em padrão: ondas no chão, depois esferas. Ative os núcleos na ordem 1→2→3 quando acenderem; entre um e outro, esconda-se nas plataformas laterais."];
  const PAGES=["“A lógica é a anatomia do pensamento.” — John Locke","Um problema bem formulado já está meio resolvido.","Memória é atenção repetida com carinho.","Gelo ensina: quem não freia, derrapa.","O vento não muda o destino de quem ajusta as velas.","Luz só vira caminho quando encontra o ângulo certo.","De cabeça para baixo, o teto vira chão de ideias.","Tempo é o único recurso que não aceita troco.","Subir rápido exige soltar o peso desnecessário.","Sequências escondem regras; regras revelam futuros.","Silêncio também é uma forma de concentração.","Esquecer é humano. Lembrar, com método, é arte."];
  const QUIZ=[["Qual é o próximo número?  2, 6, 12, 20, 30, ?","36","42","40",1],["Se todos os Zorps são Blims e nenhum Blim é Teco, então:","Algum Zorp é Teco","Nenhum Zorp é Teco","Todo Teco é Zorp",1],["Complete:  A, C, F, J, O, ?","S","T","U",2],["Um relógio marca 3h15. Qual é o ângulo menor entre os ponteiros?","0°","7,5°","15°",1],["Qual palavra completa a sequência?  LUA, SOL, MAR, ?","RIO","CÉU","FLOR",1]];
  const RUNES=["☀","☾","★","◆"];
  const RUNE_SEQ=[2,0,3,1,2];
  const PW=34, PH=68;

  const canvas=document.getElementById("game");
  const ctx=canvas.getContext("2d");
  const rotateEl=document.getElementById("rotate");

  // ---------- persistencia (localStorage) ----------
  const store={
    get(k,d){try{const v=localStorage.getItem("anna_labirinto_"+k);return v===null?d:JSON.parse(v);}catch(e){return d;}},
    set(k,v){try{localStorage.setItem("anna_labirinto_"+k,JSON.stringify(v));}catch(e){}}
  };
  let unlocked=store.get("unlocked",0)|0;
  const bestScore=[],fragSaved=[],pageSaved=[];
  for(let i=0;i<12;i++){bestScore.push(store.get("score"+i,0)|0);fragSaved.push(!!store.get("frag"+i,false));pageSaved.push(!!store.get("page"+i,false));}
  let soundOn=store.get("sound",true)!==false;

  // ---------- audio (WebAudio, so apos toque) ----------
  let audioCtx=null;
  function unlockAudio(){
    if(!audioCtx){try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}
    if(audioCtx&&audioCtx.state==="suspended")audioCtx.resume();
  }
  function beep(freqs,dur,vol){
    if(!soundOn||!audioCtx)return;
    try{
      const t0=audioCtx.currentTime+0.01;
      freqs.forEach(function(f,i){
        const o=audioCtx.createOscillator(),g=audioCtx.createGain();
        o.type="sine";o.frequency.value=f;
        const s=t0+i*dur;
        g.gain.setValueAtTime(0.0001,s);
        g.gain.exponentialRampToValueAtTime(Math.max(0.001,vol),s+dur*0.35);
        g.gain.exponentialRampToValueAtTime(0.0001,s+dur);
        o.connect(g);g.connect(audioCtx.destination);
        o.start(s);o.stop(s+dur+0.02);
      });
    }catch(e){}
  }
  const sJump=()=>beep([520,780],0.07,0.22), sDouble=()=>beep([880,1320],0.06,0.20),
    sDash=()=>beep([300,900],0.05,0.16), sCoin=()=>beep([1046,1568],0.06,0.22),
    sKey=()=>beep([784,988,1318],0.08,0.25), sHurt=()=>beep([220,160],0.10,0.28),
    sStomp=()=>beep([600,300],0.06,0.25), sSpring=()=>beep([400,800,1200],0.05,0.22),
    sPortal=()=>beep([1200,700,1200],0.07,0.20), sSwitch=()=>beep([660,990],0.07,0.25),
    sError=()=>beep([196,185],0.12,0.25), sWin=()=>beep([523,659,784,1046,1318,1568],0.13,0.28),
    sOver=()=>beep([392,330,262,196],0.18,0.26), sClick=()=>beep([700],0.04,0.16),
    sFrag=()=>beep([1318,1568,2093,2637],0.10,0.26);

  // ---------- estado ----------
  let state=S_MENU,time=0,lastTs=0;
  let level=0,worldW=4700,worldH=900;
  let plats=[],frags=[],spikes=[],enemies=[],springs=[],portals=[],checks=[],hearts=[],
      switches=[],blocks=[],crystals=[],winds=[],projs=[],parts=[];
  let gateLatched=new Array(16).fill(false),gateTimer=new Array(16).fill(0);
  let key=null,door=null,fragment=null,page=null;
  let spawnX=90,spawnY=692,checkX=90,checkY=692,checkGdir=1;
  let gotPages=0,score=0,deaths=0,levelTime=0;
  let hasKey=false,gotFragment=false,gotPage=false,usedHint=false;
  let runeProgress=0,quizId=0,quizGate=0,bossCore=0,bossState=0,gradeStr="C";
  let bossT=2.2,bossX=2050,bossY=300,interactCd=0,waterY=99999,waterSpeed=0;
  let dark=false,bossLevel=false;
  let toast=null,toastT=0,pageToastT=0,pageText=null;
  let px=90,py=692,vx=0,vy=0,face=1,gdir=1,grounded=false,wasGrounded=false,groundPlat=null;
  let jumps=0,coyote=0,jumpBuf=0,dashT=0,dashCd=0,invuln=0,portalCd=0,runPhase=0,landT=0,hurtT=0;
  let lives=3,camX=0,camY=0,inLeft=false,inRight=false;
  const pointers=new Map();
  let seed=98765;
  function rnd(){seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;}
  const clamp=(v,a,b)=>v<a?a:(v>b?b:v);
  const overlap=(ax,ay,aw,ah,bx,by,bw,bh)=>ax<bx+bw&&ax+aw>bx&&ay<by+bh&&ay+ah>by;

  function Ent(x,y,w,h){return{x:x,y:y,w:w,h:h,minX:0,maxX:0,dir:1,speed:0,phase:0,vx:0,vy:0,timer:0,type:0,link:0,id:0,taken:false,alive:true,active:false};}
  function Plat(x,y,w,h){return{x:x,y:y,w:w,h:h,ox:x,oy:y,px:x,py:y,rangeX:0,rangeY:0,speed:0,phase:0,period:0,kind:0,link:0};}
  function platUpdate(pl){
    pl.px=pl.x;pl.py=pl.y;
    if(pl.kind===1){const s=Math.sin(time*pl.speed+pl.phase);pl.x=pl.ox+s*pl.rangeX;pl.y=pl.oy+s*pl.rangeY;}
  }
  function gateOpen(link){return link>=0&&link<16&&(gateLatched[link]||gateTimer[link]>0);}
  function platSolid(pl){
    if(pl.kind===3){const cyc=((time+pl.phase)%pl.period+pl.period)%pl.period;return cyc<pl.period*0.58;}
    if(pl.kind===4)return !gateOpen(pl.link);
    return true;
  }

  // construtores (mesmos nomes/dados do original)
  function P(x,y,w,h){plats.push(Plat(x,y,w,h));}
  function M(x,y,w,rx,ry,sp,ph){const pl=Plat(x,y,w,26);pl.kind=1;pl.rangeX=rx;pl.rangeY=ry;pl.speed=sp;pl.phase=ph;plats.push(pl);}
  function Ice(x,y,w){const pl=Plat(x,y,w,30);pl.kind=2;plats.push(pl);}
  function Blink(x,y,w,period,ph){const pl=Plat(x,y,w,26);pl.kind=3;pl.period=period;pl.phase=ph;plats.push(pl);}
  function Gate(x,y,w,h,link){const pl=Plat(x,y,w,h);pl.kind=4;pl.link=link;plats.push(pl);}
  function Coin(x,y){frags.push(Ent(x,y,28,28));}
  function CoinArc(x,y,n,dx,dy){for(let i=0;i<n;i++)Coin(x+i*dx,y-Math.sin(i/Math.max(1,n-1)*Math.PI)*dy);}
  function Spk(x,y,w){spikes.push(Ent(x,y,w,34));}
  function Enemy(x,y,min,max,sp,type){const e=Ent(x,y,52,46);e.minX=min;e.maxX=max;e.speed=sp;e.type=type;e.phase=rnd()*6;e.timer=1.2+rnd();enemies.push(e);}
  function Spring(x,y){springs.push(Ent(x,y,54,26));}
  function Portal(x,y){const e=Ent(x,y,64,112);e.phase=portals.length*1.3;portals.push(e);}
  function Check(x,y){checks.push(Ent(x,y,16,88));}
  function Heart(x,y){hearts.push(Ent(x,y,38,36));}
  function Energy(x,y){crystals.push(Ent(x,y,34,44));}
  function Lever(x,y,link){const e=Ent(x,y,44,64);e.type=0;e.link=link;switches.push(e);}
  function Button(x,y,link){const e=Ent(x,y,74,22);e.type=1;e.link=link;switches.push(e);}
  function Timed(x,y,link,secs){const e=Ent(x,y,48,64);e.type=2;e.link=link;e.timer=secs;switches.push(e);}
  function Totem(x,y,rune){const e=Ent(x,y,58,104);e.type=3;e.id=rune;switches.push(e);}
  function QuizEnt(x,y,qid,link){const e=Ent(x,y,64,104);e.type=4;e.id=qid;e.link=link;switches.push(e);}
  function Core(x,y,id){const e=Ent(x,y,58,58);e.type=5;e.id=id;switches.push(e);}
  function Block(x,y,type){const e=Ent(x,y,56,56);e.type=type;blocks.push(e);}
  function Wind(x,y,w,h,force){const e=Ent(x,y,w,h);e.vx=force;winds.push(e);}
  function KeyEnt(x,y){key=Ent(x,y,40,40);}
  function Exit(x,y){door=Ent(x,y,92,136);}
  function FragEnt(x,y){fragment=Ent(x,y,46,46);}
  function PageEnt(x,y){page=Ent(x,y,36,44);}

  function buildLevel(lv){
    level=lv;
    plats=[];frags=[];spikes=[];enemies=[];springs=[];portals=[];checks=[];hearts=[];
    switches=[];blocks=[];crystals=[];winds=[];projs=[];parts=[];
    gateLatched=new Array(16).fill(false);gateTimer=new Array(16).fill(0);
    key=null;door=null;fragment=null;page=null;
    hasKey=false;gotFragment=false;gotPage=false;usedHint=false;
    gotPages=0;score=0;deaths=0;levelTime=0;
    runeProgress=0;bossCore=0;bossState=0;bossT=2.2;interactCd=0;toastT=0;pageToastT=0;
    dark=false;bossLevel=false;waterY=99999;waterSpeed=0;
    worldH=900;
    [buildL1,buildL2,buildL3,buildL4,buildL5,buildL6,buildL7,buildL8,buildL9,buildL10,buildL11,buildL12][lv]();
    checkX=spawnX;checkY=spawnY;checkGdir=1;
    resetPlayerTo(spawnX,spawnY);
    lives=3;
    camX=clamp(px-VW*0.42,0,Math.max(0,worldW-VW));
    camY=clamp(py-VH*0.55,0,Math.max(0,worldH-VH));
  }
  function buildL1() {
    worldW = 4700; spawnX = 90; spawnY = 692;
    P(-60,760,1250,160); P(1330,760,1250,160); P(2720,760,1050,160); P(3910,760,850,160);
    P(380,610,190,28); P(660,480,190,28); P(940,600,180,28);
    Lever(720,416,1);
    Gate(2050,150,54,610,1);
    P(1500,600,180,28); P(1780,470,180,28);
    P(2280,590,180,28); P(2540,460,180,28); P(2820,590,180,28);
    KeyEnt(2600,392);
    Lever(2880,526,2);
    Gate(3660,150,54,610,2);
    P(3180,470,190,28); P(3420,590,180,28);
    P(3980,590,180,28); P(4240,470,190,28);
    FragEnt(4310,392); PageEnt(1000,532);
    Exit(4480,624);
    Check(1400,672); Check(3000,672);
    Spk(820,726,130); Spk(2350,726,130); Spk(4050,726,140);
    Enemy(520,714,260,1050,75,0); Enemy(3000,714,2800,3550,90,0);
    Enemy(4100,714,3950,4400,95,0);
    CoinArc(400,545,4,55,40); CoinArc(1550,535,4,55,40);
    CoinArc(3200,405,4,55,40); Coin(120,680); Coin(4400,680);
    Spring(1210,734); Spring(2620,734);
  }
  function buildL2() {
    worldW = 5000; spawnX = 90; spawnY = 692;
    P(-60,760,900,160); P(1050,760,760,160); P(2050,760,760,160);
    P(3050,760,760,160); P(4050,760,1010,160);
    M(880,620,170,0,110,1.25,0); M(1880,620,170,0,110,1.25,3.14);
    M(2880,620,170,130,0,1.1,0); M(3880,600,170,0,120,1.35,1.57);
    P(420,600,180,28); P(680,470,180,28);
    Lever(740,406,1);
    Gate(1960,150,54,610,1);
    P(1250,580,180,28); P(1520,450,180,28);
    P(2250,580,180,28); P(2520,450,180,28);
    KeyEnt(2580,382);
    P(3250,580,180,28); P(3520,450,180,28);
    Lever(3580,386,2);
    Gate(3980,150,54,610,2);
    P(4280,580,180,28); P(4540,460,190,28);
    FragEnt(4610,382); PageEnt(1580,382);
    Exit(4800,624);
    Check(1120,672); Check(3120,672);
    Spk(560,726,140); Spk(2350,726,150); Spk(4350,726,150);
    Enemy(500,714,220,780,85,0); Enemy(2400,714,2150,2720,100,0);
    Enemy(3400,714,3150,3720,105,0); Enemy(4400,500,4250,4750,80,1);
    CoinArc(450,535,4,55,40); CoinArc(2280,515,4,55,40);
    CoinArc(3280,515,4,55,40); Coin(130,680);
    Spring(820,734); Spring(2820,734);
  }
  function buildL3() {
    worldW = 5200; spawnX = 90; spawnY = 692;
    P(-60,760,1300,160); P(1380,760,1300,160); P(2820,760,1300,160); P(4260,760,1000,160);
    Totem(650,656,2); Totem(1650,656,0); Totem(2550,656,3);
    Totem(3450,656,1); Totem(4200,656,2);
    Gate(4520,150,54,610,1);
    P(420,600,180,28); P(900,560,180,28); P(1180,430,180,28);
    P(1850,580,180,28); P(2120,450,180,28); P(2850,580,180,28);
    P(3120,440,180,28); P(3650,570,180,28); P(3920,440,180,28);
    KeyEnt(3180,372);
    P(4620,580,180,28);
    FragEnt(1240,352); PageEnt(3980,372);
    Exit(4940,624);
    Check(1450,672); Check(2900,672); Check(4300,672);
    Spk(950,726,140); Spk(2200,726,150); Spk(3750,726,150);
    Enemy(900,714,760,1180,95,0); Enemy(2050,714,1850,2450,105,0);
    Enemy(3600,714,3300,4050,110,0); Enemy(3000,480,2850,3400,85,1);
    CoinArc(450,535,4,55,40); CoinArc(1880,515,4,55,40);
    CoinArc(3680,505,4,55,40); Coin(140,680);
    Spring(1260,734); Spring(2700,734); Spring(4140,734);
  }
  function buildL4() {
    worldW = 5000; spawnX = 90; spawnY = 692;
    P(-60,760,760,160);
    Ice(760,760,1500); Ice(2400,760,1300); P(3850,760,1210,160);
    P(380,600,180,28); Ice(900,590,240); Ice(1300,470,240);
    P(1750,590,190,28); P(2020,460,190,28);
    Block(2550,704,0);
    Button(3050,738,1);
    Gate(3450,150,54,610,1);
    P(2620,580,190,28); P(2920,460,190,28);
    KeyEnt(2980,392);
    P(3600,580,190,28); P(3880,460,190,28); P(4180,580,190,28);
    FragEnt(3945,382); PageEnt(1360,402);
    Exit(4780,624);
    Check(820,672); Check(2500,672); Check(3920,672);
    Spk(1150,726,170); Spk(2050,726,160); Spk(4250,726,150);
    Enemy(1500,714,1000,2100,120,0); Enemy(4100,714,3900,4600,105,0);
    Enemy(2700,500,2500,3200,90,1);
    CoinArc(930,525,4,60,40); CoinArc(2650,515,4,55,40);
    CoinArc(4210,515,4,55,40); Coin(140,680);
    Spring(700,734); Spring(3720,734);
  }
  function buildL5() {
    worldW = 5400; spawnX = 90; spawnY = 692;
    P(-60,760,900,160); P(980,760,700,160); P(1850,760,700,160);
    P(2720,760,700,160); P(3590,760,700,160); P(4460,760,1000,160);
    Wind(760,240,1100,520,520);
    Wind(1950,240,1150,520,-560);
    Wind(3200,240,1100,520,620);
    P(420,600,180,28); P(1150,560,180,28); P(1450,430,180,28);
    P(2050,580,180,28); P(2320,450,180,28);
    KeyEnt(2380,382);
    P(2920,570,180,28); P(3220,440,180,28);
    Lever(3280,376,1);
    Gate(4400,150,54,610,1);
    P(3750,580,180,28); P(4020,460,180,28);
    P(4600,580,180,28); P(4860,460,190,28);
    FragEnt(4930,382); PageEnt(1510,362);
    Exit(5160,624);
    Check(1050,672); Check(2800,672); Check(4550,672);
    Spk(1250,726,150); Spk(3000,726,150); Spk(4700,726,150);
    Enemy(1300,714,1050,1600,100,0); Enemy(3050,714,2800,3350,110,0);
    Enemy(2400,480,2100,2900,95,1); Enemy(4200,500,3900,4700,100,1);
    CoinArc(1180,495,4,55,40); CoinArc(2950,505,4,55,40);
    CoinArc(4630,515,4,55,40); Coin(140,680);
    Spring(860,734); Spring(3440,734);
  }
  function buildL6() {
    worldW = 5200; spawnX = 90; spawnY = 692;
    P(-60,760,3220,160); P(3220,760,1500,160); P(4860,760,420,160);
    Block(1050,704,1);
    Button(1900,738,1);
    Gate(2450,150,54,610,1);
    P(420,600,180,28); P(700,470,180,28); P(1650,580,180,28);
    P(2050,460,180,28);
    KeyEnt(2110,392);
    Block(3350,704,1);
    Button(4150,738,2);
    Gate(4520,150,54,610,2);
    P(2750,580,180,28); P(3020,450,180,28);
    P(3650,580,180,28); P(3920,450,180,28);
    P(4680,580,170,28);
    FragEnt(3980,382); PageEnt(760,402);
    Exit(4960,624);
    Check(1650,672); Check(3300,672);
    Spk(520,726,140); Spk(2850,726,150);
    Enemy(600,714,300,900,95,0); Enemy(2900,714,2650,3150,110,0);
    Enemy(3800,480,3500,4300,90,1); Enemy(1800,500,1600,2300,85,2);
    CoinArc(450,535,4,55,40); CoinArc(2780,515,4,55,40);
    CoinArc(3680,515,4,55,40); Coin(140,680);
    Spring(4750,734);
  }
  function buildL7() {
    worldW = 5400; spawnX = 90; spawnY = 692;
    P(-60,760,1100,160); P(1180,760,900,160);
    Portal(1900,648);
    P(1750,90,1500,44); P(3380,90,1100,44);
    Spk(2500,134,170); Spk(3800,134,170);
    Energy(2650,300); Energy(3600,300);
    Portal(4350,134);
    P(4250,760,1220,160);
    P(420,600,180,28); P(700,470,180,28); P(1250,580,180,28);
    P(1520,450,180,28);
    KeyEnt(3900,196);
    P(4550,580,180,28); P(4820,460,190,28);
    FragEnt(3000,196); PageEnt(760,402);
    Exit(5160,624);
    Check(1250,672); Check(2300,134); Check(4400,672);
    Spk(560,726,140); Spk(4650,726,150);
    Enemy(650,714,300,950,105,0); Enemy(3000,134,2700,3300,110,0);
    Enemy(4700,714,4400,5050,115,0); Enemy(1800,480,1500,2200,90,1);
    CoinArc(450,535,4,55,40); CoinArc(2400,220,5,65,0);
    CoinArc(4580,515,4,55,40); Coin(140,680);
    Spring(1050,734);
  }
  function buildL8() {
    worldW = 5400; spawnX = 90; spawnY = 692; dark = true;
    P(-60,760,1000,160); P(1080,760,900,160); P(2120,760,900,160);
    P(3160,760,900,160); P(4200,760,1260,160);
    Timed(760,696,1,7);
    Gate(1900,150,54,610,1);
    Blink(980,600,180,2.4,0); Blink(1250,470,180,2.4,1.2);
    P(1550,580,180,28);
    Timed(2780,696,2,6);
    Gate(3080,150,54,610,2);
    Blink(3300,590,180,2.2,0.6); Blink(3580,460,180,2.2,1.7);
    KeyEnt(3640,392);
    P(3920,580,180,28);
    Timed(4380,696,3,6);
    Gate(4720,150,54,610,3);
    P(4880,580,180,28); P(5120,470,180,28);
    FragEnt(1310,402); PageEnt(3980,512);
    Exit(5200,624);
    Check(1150,672); Check(3250,672); Check(4300,672);
    Spk(500,726,150); Spk(2400,726,160); Spk(4450,726,140);
    Enemy(600,714,300,880,110,0); Enemy(2500,714,2200,2950,120,0);
    Enemy(4500,500,4200,5000,95,1); Enemy(1600,480,1300,2000,85,2);
    CoinArc(1000,535,4,55,40); CoinArc(3330,525,4,55,40);
    CoinArc(4910,515,4,55,40); Coin(140,680);
    Spring(950,734); Spring(4100,734);
  }
  function buildL9() {
    worldW = 5600; spawnX = 90; spawnY = 692;
    waterY = 980; waterSpeed = 19;
    P(-60,760,850,160); P(920,700,520,40); P(1580,620,520,40);
    P(2240,540,520,40); P(2900,460,520,40); P(3560,540,520,40);
    P(4220,460,520,40); P(4880,540,780,40);
    P(420,600,180,28); P(1150,540,180,28); P(1820,460,180,28);
    P(2480,380,180,28); P(3140,300,180,28); P(3800,380,180,28);
    P(4460,300,180,28); P(5120,380,190,28);
    M(2680,610,170,120,0,1.2,0); M(4000,620,170,0,100,1.3,1.5);
    KeyEnt(4520,232);
    FragEnt(3200,232); PageEnt(1880,392);
    Exit(5360,404);
    Check(1000,612); Check(2320,452); Check(3640,452); Check(4960,452);
    Spk(1250,666,140); Spk(3000,426,140); Spk(5000,506,150);
    Enemy(1150,654,980,1380,110,0); Enemy(3050,414,2950,3350,115,0);
    Enemy(2400,420,2100,2900,100,1); Enemy(4500,380,4200,5000,105,1);
    Enemy(3900,470,3700,4200,90,2);
    CoinArc(1180,475,4,55,40); CoinArc(2510,315,4,55,40);
    CoinArc(4490,235,4,55,40); Coin(140,680);
    Spring(800,734); Spring(4780,506);
  }
  function buildL10() {
    worldW = 5600; spawnX = 90; spawnY = 692;
    P(-60,760,1250,160); P(1330,760,1250,160); P(2720,760,1250,160); P(4110,760,1560,160);
    QuizEnt(950,656,0,1);
    Gate(1180,150,54,610,1);
    QuizEnt(2350,656,1,2);
    Gate(2580,150,54,610,2);
    QuizEnt(3750,656,2,3);
    Gate(3980,150,54,610,3);
    QuizEnt(4550,656,3,4);
    Gate(4780,150,54,610,4);
    P(420,600,180,28); P(700,470,180,28);
    P(1500,580,180,28); P(1780,450,180,28);
    P(2900,580,180,28); P(3180,450,180,28);
    P(4280,580,180,28);
    P(4920,560,200,28); P(5200,440,200,28);
    KeyEnt(3240,382);
    FragEnt(5280,372); PageEnt(1840,382);
    Exit(5360,624);
    Check(1400,672); Check(2800,672); Check(4200,672);
    Spk(560,726,140); Spk(2000,726,150); Spk(3400,726,150);
    Enemy(600,714,300,880,110,0); Enemy(2000,714,1700,2280,120,0);
    Enemy(3400,714,3050,3680,125,0); Enemy(4600,500,4300,5100,95,2);
    Enemy(2600,480,2300,3100,100,1);
    CoinArc(450,535,4,55,40); CoinArc(1530,515,4,55,40);
    CoinArc(2930,515,4,55,40); Coin(140,680);
    Spring(1200,734); Spring(2620,734); Spring(4020,734);
  }
  function buildL11() {
    worldW = 1500; worldH = 2150; spawnX = 140; spawnY = 1962;
    P(-60,2030,1620,160);
    P(180,1880,260,30); P(560,1760,260,30); P(940,1880,260,30);
    P(980,1640,260,30); P(600,1520,260,30); P(220,1400,260,30);
    Blink(560,1280,240,2.3,0); Blink(940,1160,240,2.3,1.15);
    P(980,1010,260,30); P(600,890,260,30); P(220,770,260,30);
    M(560,650,220,150,0,1.15,0);
    P(940,520,260,30); P(600,400,260,30); P(220,300,320,30);
    P(700,210,700,36);
    KeyEnt(340,232);
    FragEnt(1060,442); PageEnt(700,812);
    Exit(1240,74);
    Check(1020,952); Check(260,712);
    Spk(620,1996,180); Spk(1020,986,150); Spk(640,366,150);
    Enemy(700,1984,500,1100,120,0); Enemy(700,1446,620,820,110,0);
    Enemy(760,600,500,1100,100,1); Enemy(1050,330,950,1200,90,2);
    CoinArc(220,1815,4,55,35); CoinArc(640,1455,4,55,35);
    CoinArc(640,825,4,55,35); Coin(160,1960);
    Spring(1250,2004); Spring(300,742);
    Energy(700,1180); Energy(700,560);
  }
  function buildL12() {
    worldW = 2600; spawnX = 110; spawnY = 692; bossLevel = true;
    bossX = 2050; bossY = 300;
    P(-60,760,2720,160);
    P(240,600,220,28); P(240,420,220,28);
    P(760,520,220,28); P(1120,400,220,28);
    P(1500,520,220,28); P(1850,420,220,28); P(2180,560,220,28);
    Blink(620,330,190,2.6,0); Blink(1680,320,190,2.6,1.3);
    Core(320,330,0); Core(1925,330,1); Core(1205,310,2);
    FragEnt(1205,210); PageEnt(830,452);
    Exit(2400,624);
    Check(130,672);
    Heart(830,452);
    Spk(700,726,150); Spk(1400,726,150); Spk(2050,726,140);
    Enemy(900,714,700,1250,125,0); Enemy(1600,714,1400,1900,130,0);
    Enemy(1200,260,800,1700,105,1);
    CoinArc(270,535,4,55,35); CoinArc(1150,335,4,55,35);
    CoinArc(1880,355,4,55,35);
    Spring(560,734); Spring(1760,734);
    Energy(1230,300);
  }
  function resetPlayerTo(x,y){
    px=x;py=y;vx=0;vy=0;gdir=1;face=1;grounded=false;groundPlat=null;jumps=0;
    dashT=0;dashCd=0;invuln=1.2;portalCd=0.6;hurtT=0;
  }
  function startLevel(lv){
    buildLevel(lv);state=S_PLAY;
    toast="Fase "+(lv+1)+" — "+NAMES[lv]+"  •  "+OBJECTIVES[lv];toastT=3.4;
    updateOverlays();
  }
  function burst(x,y,n,color,star,power){
    for(let i=0;i<n;i++){
      const a=rnd()*Math.PI*2,sp=power*(0.35+rnd()*0.85);
      parts.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-60,life:0.45+rnd()*0.5,
        maxLife:0.45+rnd()*0.5,size:5+rnd()*8,color:color,star:star,grav:true});
      parts[parts.length-1].maxLife=parts[parts.length-1].life;
    }
    if(parts.length>420)parts.splice(0,parts.length-420);
  }
  function updateParticles(dt){
    for(let i=parts.length-1;i>=0;i--){
      const q=parts[i];q.life-=dt;
      if(q.life<=0){parts.splice(i,1);continue;}
      if(q.grav)q.vy+=900*dt;
      q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=(1-1.6*dt);
    }
  }
  function updateAmbient(dt){
    plats.forEach(platUpdate);updateParticles(dt);
    if(toastT>0)toastT-=dt;
  }
  function pressJump(){if(state===S_PLAY)jumpBuf=0.13;}
  function pressDash(){
    if(state!==S_PLAY||dashCd>0||dashT>0)return;
    dashT=0.17;dashCd=0.85;vx=face*990;vy=Math.min(vy,0)*0.25;sDash();
  }
  function pressUse(){
    if(state!==S_PLAY||interactCd>0)return;
    interactCd=0.35;
    const cx=px+PW/2,cy=py+PH/2;
    let best=null,bestD=130;
    for(const s of switches){
      if(s.type===1||s.type===5)continue;
      const d=Math.abs(cx-(s.x+s.w/2))+Math.abs(cy-(s.y+s.h/2))*0.7;
      if(d<bestD){bestD=d;best=s;}
    }
    if(!best){toast="Nada para usar aqui, Anna. Chegue perto de um interruptor/totem e toque ✋.";toastT=1.6;return;}
    if(best.type===0){
      if(!best.active){
        best.active=true;gateLatched[best.link]=true;sSwitch();score+=150;
        toast="⚙ Interruptor acionado! Um portão se abriu.";
        burst(best.x+22,best.y+20,16,0xFF7BE0FF,true,220);
      }else{toast="Este interruptor já está acionado.";toastT=1.4;return;}
      toastT=2.0;
    }else if(best.type===2){
      gateTimer[best.link]=best.timer;best.active=true;sSwitch();
      toast="⏱ Portão aberto por "+(best.timer|0)+"s. CORRA, Anna!";toastT=2.0;
      burst(best.x+24,best.y+20,16,0xFFFFD166,true,220);
    }else if(best.type===3){
      if(gateLatched[1]){toast="As runas já abriram o portão.";toastT=1.6;return;}
      if(best.id===RUNE_SEQ[runeProgress]){
        runeProgress++;sSwitch();
        burst(best.x+29,best.y+30,20,0xFFFFD166,true,240);
        if(runeProgress>=RUNE_SEQ.length){
          gateLatched[1]=true;score+=400;
          toast="✨ Sequência perfeita, Anna! O portão das runas se abriu.";sFrag();
        }else toast="Runa certa! "+runeProgress+" de "+RUNE_SEQ.length+". Continue a sequência.";
      }else{
        runeProgress=0;sError();
        toast="Runa errada — a sequência recomeçou. Olhe a placa: ★ ☀ ◆ ☾ ★";
      }
      toastT=2.4;
    }else if(best.type===4){
      if(best.active){toast="Portão da lógica já resolvido. Mente brilhante, Anna!";toastT=1.8;return;}
      quizId=best.id;quizGate=best.link;state=S_QUIZ;
      inLeft=inRight=false;pointers.clear();sClick();
    }
  }

  function update(dt){
    levelTime+=dt;
    if(toastT>0)toastT-=dt;
    if(pageToastT>0)pageToastT-=dt;
    interactCd-=dt;
    for(let i=0;i<16;i++)if(gateTimer[i]>0)gateTimer[i]-=dt;
    plats.forEach(platUpdate);
    if(grounded&&groundPlat&&groundPlat.kind===1){px+=groundPlat.x-groundPlat.px;py+=groundPlat.y-groundPlat.py;}
    coyote-=dt;jumpBuf-=dt;dashCd-=dt;invuln-=dt;portalCd-=dt;hurtT-=dt;landT-=dt;

    for(const s of switches){
      if(s.type!==1)continue;
      let pressed=overlap(px,py,PW,PH,s.x-6,s.y-26,s.w+12,s.h+30);
      if(!pressed)for(const b of blocks)
        if(overlap(b.x,b.y,b.w,b.h,s.x-4,s.y-30,s.w+8,s.h+34)){pressed=true;break;}
      if(pressed){
        if(!s.active){sSwitch();toast="Botão pressionado: portão aberto enquanto houver peso!";toastT=1.8;}
        gateTimer[s.link]=Math.max(gateTimer[s.link],0.25);
      }
      s.active=pressed;
    }

    let windForce=0;
    for(const w of winds)if(overlap(px,py,PW,PH,w.x,w.y,w.w,w.h))windForce+=w.vx;
    const onIce=grounded&&groundPlat&&groundPlat.kind===2;
    const accel=grounded?(onIce?1500:3300):2150,maxRun=405;
    if(dashT>0){
      dashT-=dt;vx=face*990;vy*=(1-6*dt);
      parts.push({x:px+PW/2,y:py+PH/2+(rnd()-0.5)*46,vx:-face*70,vy:(rnd()-0.5)*70,
        life:0.38,maxLife:0.38,size:9,color:0xFF7BE0FF,star:true,grav:false});
    }else{
      if(inLeft&&!inRight){vx-=accel*dt;face=-1;}
      else if(inRight&&!inLeft){vx+=accel*dt;face=1;}
      else{
        const fr=(grounded?(onIce?420:2700):320)*dt;
        if(vx>fr)vx-=fr;else if(vx<-fr)vx+=fr;else vx=0;
      }
      vx+=windForce*dt*(grounded?0.35:1.0);
      vx=clamp(vx,-maxRun-Math.abs(windForce)*0.55,maxRun+Math.abs(windForce)*0.55);
      vy+=2280*gdir*dt;vy=clamp(vy,-1280,1280);
      if(windForce!==0&&rnd()<0.35)
        parts.push({x:px+PW/2-Math.sign(windForce)*160,y:py+rnd()*PH,vx:windForce*1.4,vy:0,
          life:0.5,maxLife:0.5,size:5,color:0xAAFFFFFF,star:false,grav:false});
    }

    if(jumpBuf>0){
      if(grounded||coyote>0){
        vy=-990*gdir;grounded=false;groundPlat=null;jumps=1;jumpBuf=0;coyote=0;sJump();
        burst(px+PW/2,py+(gdir>0?PH:0),7,0xFFFFFFFF,false,130);
      }else if(jumps<2){
        vy=-890*gdir;jumps=2;jumpBuf=0;sDouble();
        burst(px+PW/2,py+(gdir>0?PH:0),12,0xFF7BE0FF,true,210);
      }
    }

    wasGrounded=grounded;
    moveAndCollide(dt);
    if(grounded){jumps=0;coyote=0.11;if(!wasGrounded)landT=0.16;}
    if(grounded&&Math.abs(vx)>40)runPhase+=dt*Math.abs(vx)*0.045;
    else if(!grounded)runPhase+=dt*3;

    updateBlocks(dt);updateEnemies(dt);
    if(bossLevel)updateBoss(dt);
    updateProjs(dt);interact(dt);updateParticles(dt);
    if(state!==S_PLAY)return;

    const tx=clamp(px+PW/2-VW*0.42,0,Math.max(0,worldW-VW));
    const ty=clamp(py+PH/2-VH*0.55,0,Math.max(0,worldH-VH));
    camX+=(tx-camX)*Math.min(1,dt*7);
    camY+=(ty-camY)*Math.min(1,dt*6);

    if(waterSpeed>0){
      waterY-=waterSpeed*dt;
      if(py+PH>waterY+26){loseLife();return;}
    }
    if(py>worldH+170||py<-340)loseLife();
  }

  function blockFree(b,dx,dy){
    const nx=b.x+dx,ny=b.y+dy;
    for(const pl of plats)if(platSolid(pl)&&overlap(nx,ny,b.w,b.h,pl.x,pl.y,pl.w,pl.h))return false;
    for(const o of blocks){if(o===b)continue;if(overlap(nx,ny,b.w,b.h,o.x,o.y,o.w,o.h))return false;}
    return nx>-10&&nx+b.w<worldW+10;
  }
  function moveAndCollide(dt){
    px+=vx*dt;
    for(const b of blocks){
      if(!overlap(px,py,PW,PH,b.x,b.y,b.w,b.h))continue;
      if(vx>0&&px+PW-b.x<34){
        const want=px+PW-b.x;
        if(blockFree(b,want,0)){b.x+=want;px=b.x-PW;}
        else{px=b.x-PW;vx=0;}
      }else if(vx<0&&b.x+b.w-px<34){
        const want=px-(b.x+b.w);
        if(blockFree(b,want,0)){b.x+=want;px=b.x+b.w;}
        else{px=b.x+b.w;vx=0;}
      }
    }
    for(const pl of plats){
      if(!platSolid(pl))continue;
      if(!overlap(px,py,PW,PH,pl.x,pl.y,pl.w,pl.h))continue;
      if(vx>0)px=pl.x-PW;else if(vx<0)px=pl.x+pl.w;
      else px=(px+PW/2<pl.x+pl.w/2)?pl.x-PW:pl.x+pl.w;
      if(dashT>0)dashT=0;
      vx=0;
    }
    px=clamp(px,-20,worldW-PW+20);
    const dy=vy*dt,steps=Math.max(1,Math.ceil(Math.abs(dy)/10));
    let landed=false;
    for(let s=0;s<steps;s++){
      py+=dy/steps;
      for(const b of blocks){
        if(!overlap(px,py,PW,PH,b.x,b.y,b.w,b.h))continue;
        if(vy*gdir>0){py=gdir>0?b.y-PH:b.y+b.h;landed=true;}
        else if(vy*gdir<0)py=gdir>0?b.y+b.h:b.y-PH;
        vy=0;
      }
      for(const pl of plats){
        if(!platSolid(pl))continue;
        if(!overlap(px,py,PW,PH,pl.x,pl.y,pl.w,pl.h))continue;
        if(vy*gdir>0){py=gdir>0?pl.y-PH:pl.y+pl.h;landed=true;groundPlat=pl;}
        else if(vy*gdir<0){py=gdir>0?pl.y+pl.h:pl.y-PH;}
        else{py=gdir>0?pl.y-PH:pl.y+pl.h;landed=true;groundPlat=pl;}
        vy=0;
      }
    }
    grounded=landed;
    if(!grounded)groundPlat=null;
  }
  function updateBlocks(dt){
    for(const b of blocks){
      b.vy=Math.min(1100,b.vy+2280*dt);
      const dy=b.vy*dt,steps=Math.max(1,Math.ceil(Math.abs(dy)/10));
      for(let s=0;s<steps;s++){
        b.y+=dy/steps;
        for(const pl of plats){
          if(!platSolid(pl))continue;
          if(!overlap(b.x,b.y,b.w,b.h,pl.x,pl.y,pl.w,pl.h))continue;
          if(b.vy>0)b.y=pl.y-b.h;else if(b.vy<0)b.y=pl.y+pl.h;
          b.vy=0;
        }
      }
      if(b.y>worldH+200){b.y=620;b.vy=0;}
    }
  }
  function updateEnemies(dt){
    for(const e of enemies){
      if(!e.alive)continue;
      if(e.type===2){
        e.timer-=dt;
        const cx=px+PW/2,cy=py+PH/2,ex=e.x+26,ey=e.y+20;
        if(e.timer<=0&&Math.abs(cx-ex)<760&&Math.abs(cy-ey)<420){
          e.timer=2.6;
          const pr=Ent(ex-13,ey-13,26,26);
          const dx=cx-ex,dy=cy-ey,len=Math.max(1,Math.hypot(dx,dy));
          pr.vx=dx/len*300;pr.vy=dy/len*300;pr.timer=4;
          projs.push(pr);beep([440,330],0.06,0.16);
        }
        continue;
      }
      e.x+=e.dir*e.speed*dt;
      if(e.x<e.minX){e.x=e.minX;e.dir=1;}
      if(e.x>e.maxX){e.x=e.maxX;e.dir=-1;}
      if(e.type===1)e.y+=Math.sin(time*3.2+e.phase)*55*dt;
    }
  }
  function updateProjs(dt){
    for(let i=projs.length-1;i>=0;i--){
      const pr=projs[i];
      pr.timer-=dt;pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;
      let dead=pr.timer<=0;
      if(!dead)for(const pl of plats)
        if(platSolid(pl)&&overlap(pr.x,pr.y,pr.w,pr.h,pl.x,pl.y,pl.w,pl.h)){dead=true;break;}
      if(!dead&&invuln<=0&&overlap(px+5,py+6,PW-10,PH-10,pr.x+4,pr.y+4,pr.w-8,pr.h-8)){
        dead=true;damage(px+PW/2<pr.x+13?-1:1);
      }
      if(dead){burst(pr.x+13,pr.y+13,8,0xFFC77DFF,true,150);projs.splice(i,1);}
    }
  }
  function updateBoss(dt){
    bossY=290+Math.sin(time*1.4)*46;
    bossX=1980+Math.sin(time*0.55)*130;
    if(bossCore>=3)return;
    bossT-=dt;if(bossT>0)return;
    bossState=(bossState+1)%3;
    if(bossState===0){
      bossT=3.4;
      for(let i=0;i<3;i++){
        const pr=Ent(bossX-20-i*90,712,34,34);
        pr.vx=-330-i*40;pr.vy=0;pr.timer=6;projs.push(pr);
      }
      toast="🌊 Onda do Esquecimento! Pule ou suba nas plataformas!";toastT=1.8;
      beep([180,140],0.12,0.25);
    }else if(bossState===1){
      bossT=3.8;
      for(let i=-1;i<=1;i++){
        const pr=Ent(bossX-13,bossY+40,26,26);
        const dx=(px+PW/2)-bossX,dy=(py+PH/2)-bossY+i*130;
        const len=Math.max(1,Math.hypot(dx,dy));
        pr.vx=dx/len*315;pr.vy=dy/len*315;pr.timer=5;projs.push(pr);
      }
      toast="🔮 Esferas do esquecimento! Desvie, Anna!";toastT=1.8;
    }else{
      bossT=4.2;
      toast="✨ O Núcleo "+(bossCore+1)+" acendeu! Toque nele agora, Anna!";toastT=2.4;sSwitch();
    }
  }

  function countFrags(){return fragSaved.filter(Boolean).length;}
  function interact(dt){
    const cx=px+PW/2,cy=py+PH/2;
    for(const f of frags){
      if(f.taken)continue;
      const fx=f.x+14,fy=f.y+14+Math.sin(time*3+f.x*0.02)*5;
      if(Math.abs(cx-fx)<44&&Math.abs(cy-fy)<50){
        f.taken=true;gotPages++;score+=60;sCoin();burst(fx,fy,9,0xFFFFE066,true,160);
      }
    }
    if(fragment&&!gotFragment&&Math.abs(cx-(fragment.x+23))<56&&Math.abs(cy-(fragment.y+23))<62){
      gotFragment=true;score+=500;sFrag();
      toast="💎 Fragmento da Lógica recuperado, Anna! ("+(countFrags()+1)+" de 12)";toastT=2.6;
      burst(fragment.x+23,fragment.y+23,30,0xFF7BE0FF,true,300);
    }
    if(page&&!gotPage&&Math.abs(cx-(page.x+18))<50&&Math.abs(cy-(page.y+22))<58){
      gotPage=true;score+=200;sKey();pageText=PAGES[level];pageToastT=4.5;
      burst(page.x+18,page.y+22,18,0xFFFFF3C4,true,220);
    }
    if(key&&!hasKey&&overlap(px,py,PW,PH,key.x,key.y,key.w,key.h)){
      hasKey=true;score+=200;sKey();
      toast="🗝 Anna pegou a chave! Vá até a saída.";toastT=2.4;
      burst(key.x+20,key.y+20,18,0xFFFFD166,true,240);
    }
    for(const h of hearts){
      if(!h.taken&&overlap(px,py,PW,PH,h.x,h.y,h.w,h.h)){
        h.taken=true;if(lives<5)lives++;
        sSwitch();burst(h.x+19,h.y+18,12,0xFFFF6B9D,true,180);
        toast="+1 coração";toastT=1.4;
      }
    }
    for(const c of checks){
      if(!c.active&&Math.abs(cx-(c.x+8))<46&&Math.abs(cy-(c.y+44))<84){
        c.active=true;checkX=c.x-10;checkGdir=gdir;
        checkY=(gdir>0)?c.y+88-PH:c.y;
        if(waterSpeed>0)waterY=Math.max(waterY,checkY+330);
        sSwitch();toast="🚩 Checkpoint ativado, Anna.";toastT=1.6;
        burst(c.x+8,c.y+10,12,0xFF7CFC9B,true,170);
      }
    }
    for(const cr of crystals){
      if(!cr.taken&&Math.abs(cx-(cr.x+17))<52&&Math.abs(cy-(cr.y+22))<60){
        cr.taken=true;if(jumps>1)jumps=1;dashCd=0;sCoin();
        burst(cr.x+17,cr.y+22,14,0xFF7BE0FF,true,200);
        toast="🔷 Cristal de energia: pulo duplo recarregado!";toastT=1.5;
      }
    }
    for(const s of springs){
      if(overlap(px,py,PW,PH,s.x,s.y-6,s.w,s.h+10)&&vy*gdir>=-60){
        vy=-1450*gdir;jumps=1;grounded=false;sSpring();
        burst(s.x+27,s.y,10,0xFFB8F1CC,false,170);
      }
    }
    if(portalCd<=0){
      for(const po of portals){
        if(overlap(px,py,PW,PH,po.x,po.y,po.w,po.h)){
          gdir=-gdir;vy=0;jumps=0;portalCd=1.1;sPortal();
          toast=gdir<0?"🌀 Gravidade invertida: ande pelo teto, Anna.":"Gravidade normal de volta!";
          toastT=2.0;burst(cx,cy,22,0xFFC77DFF,true,260);
          break;
        }
      }
    }
    if(bossLevel){
      for(const s of switches){
        if(s.type!==5||s.active)continue;
        if(Math.abs(cx-(s.x+29))<58&&Math.abs(cy-(s.y+29))<66){
          if(s.id===bossCore){
            s.active=true;bossCore++;score+=600;sFrag();
            burst(s.x+29,s.y+29,36,0xFFFFD166,true,320);
            if(bossCore>=3){toast="🌟 Os 3 núcleos acesos! O Guardião se dissipa em luz. Saia, Anna!";projs=[];}
            else toast="Núcleo "+bossCore+" de 3 ativado! O próximo é o "+(bossCore+1)+".";
            toastT=3.0;
          }else if(toastT<=0){
            toast="Ordem errada: ative primeiro o Núcleo "+(bossCore+1)+" (o que está aceso).";
            toastT=1.8;sError();
          }
        }
      }
    }
    if(invuln<=0){
      for(const s of spikes){
        if(overlap(px+6,py+8,PW-12,PH-12,s.x+8,s.y+15,s.w-16,s.h-15)){
          damage(cx<s.x+s.w/2?-1:1);break;
        }
      }
    }
    for(const e of enemies){
      if(!e.alive||!overlap(px,py,PW,PH,e.x+5,e.y+6,e.w-10,e.h-6))continue;
      const stomp=(gdir>0&&vy>120&&py+PH-e.y<32)||(gdir<0&&vy<-120&&e.y+e.h-py<32);
      if(stomp&&e.type!==2){
        e.alive=false;score+=120;vy=-760*gdir;jumps=1;sStomp();
        burst(e.x+26,e.y+23,20,0xFF8E7CC3,true,240);
      }else if(invuln<=0)damage(cx<e.x+26?-1:1);
    }
    if(door&&overlap(px,py,PW,PH,door.x,door.y,door.w,door.h)){
      const locked=(key&&!hasKey)||(bossLevel&&bossCore<3);
      if(!locked)winLevel();
      else if(toastT<=0){
        toast=bossLevel?"A saída só abre com os 3 núcleos acesos, Anna.":"Saída trancada: Anna precisa da chave.";
        toastT=1.8;
      }
    }
  }
  function damage(knockDir){
    lives--;deaths++;hurtT=0.35;sHurt();
    burst(px+PW/2,py+PH/2,14,0xFFFF5964,false,220);
    if(lives<=0){gameOver();return;}
    invuln=1.6;vx=knockDir*430;vy=-570*gdir;
    toast="Ai! Restam "+lives+(lives===1?" coração":" corações");toastT=1.4;
  }
  function loseLife(){
    lives--;deaths++;sHurt();
    if(lives<=0){gameOver();return;}
    toast="Anna volta ao checkpoint. Respire e tente de novo.";toastT=1.8;
    resetPlayerTo(checkX,checkY);gdir=checkGdir;
    if(waterSpeed>0)waterY=Math.max(waterY,checkY+340);
    camX=clamp(px-VW*0.42,0,Math.max(0,worldW-VW));
    camY=clamp(py-VH*0.55,0,Math.max(0,worldH-VH));
  }
  function gameOver(){state=S_OVER;sOver();inLeft=inRight=false;pointers.clear();updateOverlays();}
  function finalScore(){
    let s=score+lives*150-deaths*120-Math.floor(levelTime*2);
    if(usedHint)s-=250;
    return Math.max(0,s);
  }
  function grade(){
    const s=finalScore();
    if(!usedHint&&deaths===0&&gotFragment)return "S";
    if(s>=1400)return "A";
    if(s>=900)return "B";
    return "C";
  }
  function winLevel(){
    gradeStr=grade();score=finalScore();
    if(score>bestScore[level]){bestScore[level]=score;store.set("score"+level,score);}
    if(gotFragment&&!fragSaved[level]){fragSaved[level]=true;store.set("frag"+level,true);}
    if(gotPage&&!pageSaved[level]){pageSaved[level]=true;store.set("page"+level,true);}
    if(level+1>unlocked&&level<11){unlocked=level+1;store.set("unlocked",unlocked);}
    sWin();
    burst(px+PW/2,py,46,0xFFFFD166,true,340);
    burst(px+PW/2,py-40,30,0xFF7BE0FF,true,300);
    inLeft=inRight=false;pointers.clear();
    state=(level===11)?S_FINAL:S_WIN;
    updateOverlays();
  }
  function fmtTime(t){const s=Math.floor(t);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}

  // ---------- desenho ----------
  function C(n){const a=((n>>>24)&255)/255,r=(n>>>16)&255,g=(n>>>8)&255,b=n&255;
    return "rgba("+r+","+g+","+b+","+a+")";}
  function fill(n){ctx.fillStyle=C(n);}
  function rr(x,y,w,h,r){
    r=Math.min(r,w/2,h/2);ctx.beginPath();
    ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }
  function circ(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  function ell(x,y,rx,ry){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
  function rect(x,y,w,h){ctx.fillRect(x,y,w,h);}
  function line(x1,y1,x2,y2,w,color){ctx.strokeStyle=C(color);ctx.lineWidth=w;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
  function text(s,x,y,size,color,align){
    ctx.font="700 "+size+"px -apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
    ctx.fillStyle=C(color);ctx.textAlign=align||"center";ctx.textBaseline="alphabetic";
    ctx.fillText(s,x,y);
  }
  function measure(s,size){
    ctx.font="700 "+size+"px -apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
    return ctx.measureText(s).width;
  }
  function prand(i){const v=Math.sin(i*127.1)*43758.5453;return v-Math.floor(v);}
  function star(cx,cy,r,color){
    fill(color);ctx.beginPath();
    for(let i=0;i<10;i++){
      const a=-Math.PI/2+i*Math.PI/5,rr2=i%2===0?r:r*0.45;
      const x=cx+Math.cos(a)*rr2,y=cy+Math.sin(a)*rr2;
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.closePath();ctx.fill();
  }
  function heart(cx,cy,r,color){
    fill(color);ctx.beginPath();
    ctx.moveTo(cx,cy+r*0.95);
    ctx.bezierCurveTo(cx-r*1.5,cy,cx-r*0.75,cy-r*1.15,cx,cy-r*0.35);
    ctx.bezierCurveTo(cx+r*0.75,cy-r*1.15,cx+r*1.5,cy,cx,cy+r*0.95);
    ctx.fill();
  }
  function sky(top,bottom){
    const g=ctx.createLinearGradient(0,0,0,VH);
    g.addColorStop(0,C(top));g.addColorStop(1,C(bottom));
    ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  }
  function gear(cx,cy,r,rot,color){
    fill(color);
    for(let i=0;i<10;i++){const a=rot+i*Math.PI/5;circ(cx+Math.cos(a)*r,cy+Math.sin(a)*r,r*0.22);}
    circ(cx,cy,r*0.88);fill(0xFF062A3D);circ(cx,cy,r*0.42);
  }
  function drawBg(cx,chapter){
    if(chapter===0){
      sky(0xFF2B1E4F,0xFF6B3E7A);
      const book=[0xFFB23A48,0xFF2A9D8F,0xFFF4A259,0xFF4361EE,0xFF9B5DE5,0xFFF15BB5];
      for(let shelf=0;shelf<4;shelf++){
        const y=120+shelf*150;
        fill(0xFF4A2E1B);rect(0,y+96,VW,16);
        for(let i=0;i<26;i++){
          const x=((i*86-cx*0.35-shelf*140)%1400+1400)%1400-60;
          const bh=62+prand(i*7+shelf*31)*30;
          fill(book[(i+shelf)%6]);rr(x,y+96-bh,34,bh,4);ctx.fill();
          fill(0x88FFFFFF);rect(x+5,y+96-bh+10,24,6);
        }
      }
      for(let i=0;i<22;i++){
        const x=((prand(i*3)*1500-cx*0.1)%1400+1400)%1400-60;
        ctx.globalAlpha=(70+110*Math.abs(Math.sin(time*1.5+i)))/255;
        fill(0xFFFFE9A8);circ(x,40+prand(i*9)*560,2.4);
      }
      ctx.globalAlpha=1;
    }else if(chapter===1){
      sky(0xFFBDEBFF,0xFFFFE5F1);
      fill(0x55FFD93D);circ(1120-cx*0.05,118,84);
      fill(0xFFFFD93D);circ(1120-cx*0.05,118,52);
      const cols=[0xFF7BE0FF,0xFFFF8FAB,0xFFC77DFF,0xFF7CFC9B];
      for(let i=0;i<14;i++){
        const x=((i*260-cx*0.45)%1700+1700)%1700-200;
        const h=130+prand(i*7)*190;
        ctx.globalAlpha=150/255;fill(cols[i%4]);
        ctx.beginPath();ctx.moveTo(x,VH);ctx.lineTo(x+34,VH-h);ctx.lineTo(x+68,VH);ctx.closePath();ctx.fill();
        ctx.globalAlpha=90/255;fill(0xFFFFFFFF);
        ctx.beginPath();ctx.moveTo(x+34,VH-h);ctx.lineTo(x+48,VH);ctx.lineTo(x+34,VH);ctx.closePath();ctx.fill();
        ctx.globalAlpha=1;
      }
      fill(0xE6FFFFFF);
      for(let i=0;i<6;i++){
        const x=((i*460+time*14-cx*0.15)%1600+1600)%1600-160;
        const y=50+prand(i*3)*100;
        ell(x+80,y+23,80,23);ell(x+87,y+2,45,24);
      }
    }else if(chapter===2){
      sky(0xFF062A3D,0xFF0E5A6B);
      gear(1020-cx*0.06,210,150,time*0.12,0x335E8C9E);
      gear(240-cx*0.1,470,105,-time*0.18,0x335E8C9E);
      gear(620-cx*0.08,130,74,time*0.22,0x2A5E8C9E);
      for(let i=0;i<34;i++){
        const x=((prand(i*5)*1500-cx*0.12)%1400+1400)%1400-60;
        const y=(prand(i*11)*760+time*(18+prand(i)*26))%760;
        ctx.globalAlpha=(60+120*prand(i*3))/255;
        fill(0xFFBDE0FE);circ(x,y,2+prand(i*7)*4);
      }
      ctx.globalAlpha=1;
    }else{
      sky(0xFF070B2E,0xFF2B1E5C);
      for(let i=0;i<80;i++){
        const x=((prand(i*3)*1600-cx*0.07)%1450+1450)%1450-80;
        ctx.globalAlpha=(70+170*Math.abs(Math.sin(time*1.7+i*1.3)))/255;
        fill(0xFFFFFFFF);circ(x,prand(i*13)*620,1.6+prand(i)*1.8);
      }
      ctx.globalAlpha=1;
      fill(0xFFFFF3C4);circ(1100-cx*0.04,118,44);
      fill(0xFF1B1440);circ(1080-cx*0.04,104,38);
      const plx=250-cx*0.05,ply=170;
      fill(0xFF9B5DE5);circ(plx,ply,58);
      fill(0xFF7B2CBF);circ(plx-18,ply+14,44);
      ctx.strokeStyle=C(0xAAFFD166);ctx.lineWidth=10;
      ctx.beginPath();ctx.ellipse(plx,ply,104,24,0,0,Math.PI*2);ctx.stroke();
      fill(0xFF1E2A5A);
      ctx.beginPath();ctx.ellipse(1010-cx*0.18,550,250,250,0,Math.PI,Math.PI*2);ctx.closePath();ctx.fill();
      fill(0xFFFFD166);rect(1002-cx*0.18,250,16,80);
    }
  }
  function drawPlat(pl){
    if(pl.x+pl.w<camX-80||pl.x>camX+VW+80)return;
    const chapter=Math.floor(level/3);
    if(pl.kind===4){
      const open=gateOpen(pl.link);
      fill(open?0x334CC9F0:0xFF3A2E6B);rr(pl.x,pl.y,pl.w,pl.h,10);ctx.fill();
      if(!open){
        fill(0xFFFFD166);
        for(let y=pl.y+24;y<pl.y+pl.h-10;y+=52)rect(pl.x+8,y,pl.w-16,9);
        star(pl.x+pl.w/2,pl.y+44,17,0xFFFFD166);
      }else if(gateTimer[pl.link]>0){
        text(""+Math.ceil(gateTimer[pl.link]),pl.x+pl.w/2,pl.y-14,34,0xFFFFD166);
      }
      return;
    }
    if(pl.kind===3){
      const solid=platSolid(pl);
      const cyc=((time+pl.phase)%pl.period+pl.period)%pl.period;
      const soon=solid&&cyc>pl.period*0.42;
      fill(solid?(soon&&Math.floor(time*8)%2===0?0xFFFF8FAB:0xFF7BE0FF):0x337BE0FF);
      rr(pl.x,pl.y,pl.w,pl.h,12);ctx.fill();
      fill(0xFFFFFFFF);
      for(let x=pl.x+18;x<pl.x+pl.w-8;x+=42)circ(x,pl.y+pl.h/2,4);
      return;
    }
    let body,top;
    if(pl.kind===2){body=0xFF9ADCF5;top=0xFFFFFFFF;}
    else if(chapter===0){body=0xFF5A3A22;top=0xFFF4A259;}
    else if(chapter===1){body=0xFF7FB069;top=0xFFB7E4C7;}
    else if(chapter===2){body=0xFF14586B;top=0xFF2EC4B6;}
    else{body=0xFF2B2D5C;top=0xFF9B5DE5;}
    fill(body);rr(pl.x,pl.y,pl.w,Math.min(pl.h,120),12);ctx.fill();
    if(pl.h>110)rect(pl.x,pl.y+60,pl.w,pl.h-60);
    fill(top);rr(pl.x,pl.y,pl.w,16,8);ctx.fill();
    if(pl.kind===2)for(let x=pl.x+26;x<pl.x+pl.w-16;x+=74)text("❄",x,pl.y+34,24,0xFFFFFFFF);
    if(pl.kind===1){fill(0xFFFFD166);circ(pl.x+16,pl.y+pl.h/2,6);circ(pl.x+pl.w-16,pl.y+pl.h/2,6);}
  }
  function drawSpikes(s){
    fill(0xFFD9D9E3);
    const n=Math.max(2,Math.floor(s.w/26));
    for(let i=0;i<n;i++){
      const x=s.x+i*(s.w/n);
      ctx.beginPath();ctx.moveTo(x,s.y+s.h);ctx.lineTo(x+s.w/n/2,s.y);ctx.lineTo(x+s.w/n,s.y+s.h);ctx.closePath();ctx.fill();
    }
    fill(0xFF8E9AAF);rect(s.x,s.y+s.h-7,s.w,7);
  }
  function drawSpring(s){
    const squash=1+Math.sin(time*6+s.x)*0.08;
    fill(0xFFE63946);ell(s.x+s.w/2,s.y+8-8*squash,s.w/2,16*squash);
    fill(0xFFFFFFFF);circ(s.x+15,s.y-6,6);circ(s.x+38,s.y-9,7);
    fill(0xFFFFF1D6);rr(s.x+17,s.y+8,20,s.h-8,6);ctx.fill();
  }
  function drawCheck(c){
    fill(0xFF8A5A2B);rect(c.x+5,c.y,6,c.h);
    const wave=Math.sin(time*6+c.x)*5;
    fill(c.active?0xFF2FBF71:0xFF9AA5B1);
    ctx.beginPath();ctx.moveTo(c.x+11,c.y+4);ctx.lineTo(c.x+58,c.y+18+wave);ctx.lineTo(c.x+11,c.y+36);ctx.closePath();ctx.fill();
    if(c.active)star(c.x+30,c.y+19+wave*0.5,10,0xFFFFFFFF);
  }
  function drawPortal(po){
    const cx=po.x+32,cy=po.y+56;
    for(let i=0;i<3;i++){
      ctx.strokeStyle=C(i===0?0xFFC77DFF:i===1?0xFF7BE0FF:0xFFFFD166);
      ctx.lineWidth=6-i;
      const r=30-i*8+Math.sin(time*4+po.phase+i)*3;
      ctx.beginPath();ctx.ellipse(cx,cy,r,r*1.7,0,0,Math.PI*2);ctx.stroke();
    }
    text("⇅",cx,cy+14,38,0xFFFFFFFF);
  }
  function drawFragment(cx,cy,r){
    fill(0xFF7BE0FF);ctx.beginPath();
    ctx.moveTo(cx,cy-r);ctx.lineTo(cx+r*0.62,cy);ctx.lineTo(cx,cy+r);ctx.lineTo(cx-r*0.62,cy);ctx.closePath();ctx.fill();
    fill(0xFFE8FBFF);ctx.beginPath();
    ctx.moveTo(cx,cy-r);ctx.lineTo(cx+r*0.3,cy);ctx.lineTo(cx,cy+r);ctx.lineTo(cx-r*0.3,cy);ctx.closePath();ctx.fill();
  }
  function drawBlock(b){
    if(b.type===1){
      fill(0xFF9B5DE5);rr(b.x,b.y,b.w,b.h,12);ctx.fill();
      drawFragment(b.x+28,b.y+28,21);
    }else{
      fill(0xFF8A5A2B);rr(b.x,b.y,b.w,b.h,8);ctx.fill();
      ctx.strokeStyle=C(0xFF5A3A22);ctx.lineWidth=5;
      ctx.strokeRect(b.x+6,b.y+6,b.w-12,b.h-12);
      line(b.x+6,b.y+6,b.x+b.w-6,b.y+b.h-6,5,0xFF5A3A22);
      line(b.x+b.w-6,b.y+6,b.x+6,b.y+b.h-6,5,0xFF5A3A22);
    }
  }
  function drawSwitch(s){
    if(s.type===0||s.type===2){
      fill(0xFF3A2E6B);rr(s.x,s.y+34,s.w,s.h-34,8);ctx.fill();
      const on=s.type===0?s.active:gateTimer[s.link]>0;
      const tipX=s.x+s.w/2+(on?17:-17);
      line(s.x+s.w/2,s.y+40,tipX,s.y+8,7,on?0xFF2FBF71:0xFFFF5964);
      fill(on?0xFF2FBF71:0xFFFF5964);circ(tipX,s.y+8,11);
      text(s.type===2?"⏱":"⚙",s.x+s.w/2,s.y+s.h+26,26,0xFFFFFFFF);
    }else if(s.type===1){
      fill(s.active?0xFF2FBF71:0xFF9B5DE5);
      const press=s.active?8:0;
      rr(s.x,s.y+press,s.w,s.h-press,9);ctx.fill();
      fill(0xFFFFFFFF);circ(s.x+s.w/2,s.y+press+11,6);
    }else if(s.type===3){
      fill(0xFF4A2E1B);rr(s.x,s.y+30,s.w,s.h-30,10);ctx.fill();
      fill(0xFF6B4226);rr(s.x-6,s.y+18,s.w+12,26,10);ctx.fill();
      const next=!gateLatched[1]&&RUNE_SEQ[Math.min(runeProgress,RUNE_SEQ.length-1)]===s.id;
      if(next){fill(0x44FFD166);circ(s.x+29,s.y+2,34+Math.sin(time*5)*5);}
      text(RUNES[s.id],s.x+29,s.y+16,46,0xFFFFD166);
    }else if(s.type===4){
      fill(s.active?0xFF2FBF71:0xFF4361EE);rr(s.x,s.y+26,s.w,s.h-26,12);ctx.fill();
      fill(0xFFFFD166);rr(s.x-6,s.y+12,s.w+12,24,10);ctx.fill();
      text(s.active?"✓":"?",s.x+32,s.y+78,52,0xFFFFFFFF);
      if(!s.active){fill(0x337BE0FF);circ(s.x+32,s.y+52,52+Math.sin(time*4)*6);}
    }else if(s.type===5){
      const isNext=!s.active&&s.id===bossCore;
      const pulse=isNext?Math.sin(time*6)*7:0;
      fill(s.active?0xFF2FBF71:isNext?0x55FFD166:0xFF3A2E6B);
      circ(s.x+29,s.y+29,36+pulse);
      drawFragment(s.x+29,s.y+29,24);
      text(""+(s.id+1),s.x+29,s.y-14,34,isNext?0xFFFFD166:0xFFB8C0E0);
    }
  }
  function drawLaser(){
    for(const s of switches){
      if(s.type!==1||!s.active)continue;
      let crystal=false;
      for(const b of blocks)if(b.type===1&&overlap(b.x,b.y,b.w,b.h,s.x-4,s.y-30,s.w+8,s.h+34))crystal=true;
      if(!crystal)continue;
      for(const pl of plats){
        if(pl.kind!==4||pl.link!==s.link)continue;
        line(s.x+s.w/2,s.y-46,pl.x+pl.w/2,pl.y+70,13,0x66C77DFF);
        line(s.x+s.w/2,s.y-46,pl.x+pl.w/2,pl.y+70,4,0xFFFFFFFF);
      }
    }
  }
  function drawDoor(){
    const locked=(key&&!hasKey)||(bossLevel&&bossCore<3);
    fill(0xFF2B2D5C);rr(door.x-8,door.y-14,door.w+16,door.h+14,18);ctx.fill();
    fill(locked?0xFF5A3A22:0xFF7BE0FF);rr(door.x+6,door.y,door.w-12,door.h,14);ctx.fill();
    if(!locked){
      fill(0x66FFFFFF);
      for(let i=0;i<5;i++)circ(door.x+20+prand(i*7)*52,door.y+24+((time*40+i*37)%100),4);
    }
    star(door.x+door.w/2,door.y+42,20,0xFFFFD166);
    text(locked?"🔒":"SAÍDA",door.x+door.w/2,door.y+96,30,0xFFFFFFFF);
  }
  function drawKey(x,y){
    ctx.strokeStyle=C(0xFFFFD166);ctx.lineWidth=7;
    ctx.beginPath();ctx.arc(x+13,y+15,12,0,Math.PI*2);ctx.stroke();
    line(x+22,y+24,x+40,y+40,7,0xFFFFD166);
    line(x+33,y+33,x+40,y+27,7,0xFFFFD166);
    line(x+38,y+38,x+45,y+32,7,0xFFFFD166);
  }
  function drawCoin(cx,cy){
    fill(0xFFFFD166);circ(cx,cy,13);
    fill(0xFFFFF3C4);circ(cx,cy,8);
    star(cx,cy,6,0xFFF4A259);
  }
  function drawPage(cx,cy){
    fill(0xFFFFF6E0);rr(cx-16,cy-22,32,44,5);ctx.fill();
    fill(0xFFB08968);
    for(let i=0;i<4;i++)rect(cx-10,cy-13+i*9,20,4);
    star(cx,cy-30,9,0xFFFFD166);
  }
  function drawEnemy(e){
    const cx=e.x+26,cy=e.y+23;
    if(e.type===2){
      fill(0xFF4A4E69);rr(e.x,e.y+8,e.w,e.h-8,12);ctx.fill();
      fill(0xFF22223B);rr(e.x+8,e.y-8,e.w-16,26,10);ctx.fill();
      const charge=e.timer<0.55?(0.55-e.timer)/0.55:0;
      fill(0xFFC77DFF);circ(cx,cy-4,8+charge*7);
      fill(0xFFFFFFFF);circ(cx-3,cy-7,3);
      return;
    }
    fill(e.type===1?0xFF5E548E:0xFF3D348B);
    ell(cx,cy+4,26,19);circ(e.x+15,e.y+14,15);circ(e.x+38,e.y+12,17);
    if(e.type===1){
      const flap=Math.sin(time*14+e.phase)*12;
      fill(0xFF9F86C0);
      ctx.beginPath();ctx.moveTo(cx-8,cy-6);ctx.lineTo(cx-44,cy-26-flap);ctx.lineTo(cx-30,cy+4);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.moveTo(cx+8,cy-6);ctx.lineTo(cx+44,cy-26-flap);ctx.lineTo(cx+30,cy+4);ctx.closePath();ctx.fill();
    }
    fill(0xFFFFFFFF);circ(cx-9+e.dir*3,cy-2,7);circ(cx+10+e.dir*3,cy-2,7);
    fill(0xFF1B1440);circ(cx-9+e.dir*6,cy-2,3.4);circ(cx+10+e.dir*6,cy-2,3.4);
    line(cx-15,cy-14,cx-3,cy-9,3.4,0xFFFFFFFF);
    line(cx+16,cy-14,cx+4,cy-9,3.4,0xFFFFFFFF);
  }
  function drawBoss(){
    const cx=bossX,cy=bossY,defeated=bossCore>=3;
    fill(defeated?0x88FFD166:0xFF241B4D);
    ctx.beginPath();
    ctx.moveTo(cx,cy-120);
    ctx.bezierCurveTo(cx-105,cy-40,cx-88,cy+130,cx-58,cy+185);
    ctx.lineTo(cx-28,cy+150);ctx.lineTo(cx,cy+190);
    ctx.lineTo(cx+30,cy+150);ctx.lineTo(cx+60,cy+185);
    ctx.bezierCurveTo(cx+90,cy+130,cx+105,cy-40,cx,cy-120);
    ctx.fill();
    fill(defeated?0xAAFFF3C4:0xFF120C2E);circ(cx,cy-62,52);
    if(!defeated){
      const glow=bossState===2?1.5:1;
      fill(0xFFC77DFF);circ(cx-19,cy-66,8*glow);circ(cx+19,cy-66,8*glow);
      fill(0xFFFFFFFF);circ(cx-19,cy-66,3);circ(cx+19,cy-66,3);
    }else text("✨",cx,cy-48,44,0xFFFFFFFF);
    fill(0xFFFFD166);circ(cx,cy+36,34);
    fill(0xFFFFFFFF);circ(cx,cy+36,27);
    const a1=time*0.9,a2=time*0.16;
    line(cx,cy+36,cx+Math.cos(a1)*20,cy+36+Math.sin(a1)*20,4,0xFF241B4D);
    line(cx,cy+36,cx+Math.cos(a2)*14,cy+36+Math.sin(a2)*14,4,0xFF241B4D);
    fill(defeated?0x88FFD166:0xFF3D348B);
    const wave=Math.sin(time*3)*12;
    circ(cx-96,cy+36+wave,24);circ(cx+96,cy+36-wave,24);
    if(!defeated)text("Guardião do Esquecimento",cx,cy-150,27,0xFFE0AAFF);
  }
  function drawParticles(){
    for(const q of parts){
      ctx.globalAlpha=Math.max(0,q.life/q.maxLife);
      if(q.star)star(q.x,q.y,q.size,q.color);
      else{fill(q.color);circ(q.x,q.y,q.size*0.55);}
    }
    ctx.globalAlpha=1;
  }

  function drawAnna(cx,feetY,sc,inGame){
    ctx.save();ctx.translate(cx,feetY);ctx.scale(sc,sc);
    if(inGame&&gdir<0)ctx.scale(1,-1);
    if(inGame&&invuln>0&&state===S_PLAY&&Math.floor(time*14)%2===0)ctx.globalAlpha=120/255;
    const f=inGame?face:1;
    const air=inGame&&!grounded&&state===S_PLAY;
    const run=(inGame&&grounded&&Math.abs(vx)>40)?Math.sin(runPhase):0;
    const idle=Math.sin(time*2.6)*2.2;
    ctx.scale(1,landT>0?0.88:1);
    const hipY=-34+idle*0.4,shY=-58+idle*0.4;
    const sway=Math.sin(time*6)*7-(inGame?vx*0.035:0);
    ctx.strokeStyle=C(0xFFFF5964);ctx.lineWidth=11;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(-f*4,shY+6);
    ctx.quadraticCurveTo(-f*30,shY+2+sway*0.4,-f*52,shY+16+sway);ctx.stroke();
    let l1x,l1y,l2x,l2y;
    if(air){l1x=f*16;l1y=-12;l2x=-f*13;l2y=-20;if(vy*gdir>260){l1y=-6;l2y=-14;}}
    else{l1x=run*19;l1y=-Math.max(0,-run)*9;l2x=-run*19;l2y=-Math.max(0,run)*9;}
    line(0,hipY,l1x*0.55,hipY+17,9,0xFF2B2D5C);
    line(l1x*0.55,hipY+17,l1x,l1y,9,0xFF2B2D5C);
    line(0,hipY,l2x*0.55,hipY+17,9,0xFF2B2D5C);
    line(l2x*0.55,hipY+17,l2x,l2y,9,0xFF2B2D5C);
    fill(0xFFFFD166);ell(l1x+1.5,l1y-1.5,9.5,4.5);ell(l2x+1.5,l2y-1.5,9.5,4.5);
    line(0,hipY,f*3,shY,15,0xFF4361EE);
    let a1x,a1y,a2x,a2y;
    if(air){a1x=f*24;a1y=shY-18;a2x=-f*20;a2y=shY-8;}
    else if(dashT>0&&inGame){a1x=-f*26;a1y=shY+12;a2x=-f*22;a2y=shY+20;}
    else{a1x=-run*16;a1y=shY+24;a2x=run*16;a2y=shY+24;}
    line(f*3,shY+4,a1x,a1y,8,0xFFFFC9A3);
    line(f*3,shY+4,a2x,a2y,8,0xFFFFC9A3);
    fill(0xFFFFC9A3);circ(a1x,a1y,6);circ(a2x,a2y,6);
    const hx=f*5,hy=shY-21;
    ctx.strokeStyle=C(0xFF4A2E1B);ctx.lineWidth=13;
    ctx.beginPath();ctx.moveTo(hx-f*13,hy-12);
    ctx.quadraticCurveTo(hx-f*34,hy+2+sway*0.5,hx-f*30,hy+34+sway);ctx.stroke();
    fill(0xFFFFD166);circ(hx-f*14,hy-12,7);
    fill(0xFFFFC9A3);circ(hx,hy,19);
    fill(0xFF4A2E1B);
    ctx.beginPath();ctx.ellipse(hx,hy-6,19,15,0,Math.PI,Math.PI*2);ctx.closePath();ctx.fill();
    circ(hx-f*13,hy-12,10);
    fill(0xFF22223B);
    if(hurtT>0&&inGame)text("×",hx+f*8,hy+7,24,0xFF22223B);
    else{
      circ(hx+f*8,hy+1,3.2);
      ctx.strokeStyle=C(0xFF22223B);ctx.lineWidth=2.6;
      ctx.beginPath();ctx.ellipse(hx+f*8.5,hy+8,6.5,5,0,0.26,2.36);ctx.stroke();
    }
    ctx.strokeStyle=C(0xFF22223B);ctx.lineWidth=3.2;
    ctx.beginPath();ctx.arc(hx+f*8,hy+1,10.5,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.arc(hx-f*11,hy+1,9.5,0,Math.PI*2);ctx.stroke();
    line(hx-f*1.5,hy-1,hx+f*0.5,hy-1,3.2,0xFF22223B);
    fill(0x66FF8FAB);circ(hx+f*13,hy+8,5.5);
    ctx.globalAlpha=1;ctx.restore();
  }
  function drawWater(){
    if(waterY>worldH+40)return;
    fill(0xAA1D6FB8);ctx.beginPath();
    ctx.moveTo(camX-40,worldH+80);
    for(let x=camX-40;x<=camX+VW+40;x+=60)ctx.lineTo(x,waterY+Math.sin(time*3+x*0.02)*8);
    ctx.lineTo(camX+VW+40,worldH+80);ctx.closePath();ctx.fill();
    fill(0xCCBDE0FE);
    for(let i=0;i<16;i++){
      const x=camX+((i*173+time*46)%(VW+120))-60;
      circ(x,waterY+16+prand(i*7)*70,4+prand(i)*5);
    }
  }
  function drawDarkness(){
    const sx=px+PW/2-camX,sy=py+PH/2-camY;
    const g=ctx.createRadialGradient(sx,sy,0,sx,sy,330);
    g.addColorStop(0,"rgba(0,0,0,0)");
    g.addColorStop(0.55,"rgba(0,0,0,0.33)");
    g.addColorStop(1,"rgba(5,7,24,0.90)");
    ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
    fill(0x33FFE9A8);circ(sx,sy,120+Math.sin(time*5)*8);
  }
  function drawWorld(menuBg){
    const cx=menuBg?Math.sin(time*0.06)*600+800:camX;
    const cy=menuBg?90:camY;
    drawBg(cx,Math.floor(level/3));
    ctx.save();ctx.translate(-cx,-cy);
    for(const w of winds){
      fill(0x22FFFFFF);rect(w.x,w.y,w.w,w.h);
      const dir=Math.sign(w.vx);
      for(let i=0;i<7;i++){
        const ax=w.x+(((i*173+time*Math.abs(w.vx)*0.55*dir)%w.w)+w.w)%w.w;
        const ay=w.y+60+(i*67)%Math.max(80,w.h-120);
        text(dir>0?"➤":"◀",ax,ay,34,0xAAFFFFFF);
      }
    }
    const savedCamX=camX;
    if(menuBg)camX=cx;
    plats.forEach(drawPlat);
    camX=savedCamX;
    spikes.forEach(drawSpikes);
    springs.forEach(drawSpring);
    checks.forEach(drawCheck);
    portals.forEach(drawPortal);
    blocks.forEach(drawBlock);
    switches.forEach(drawSwitch);
    drawLaser();
    if(door)drawDoor();
    if(key&&!hasKey)drawKey(key.x,key.y+Math.sin(time*3)*6);
    for(const f of frags)if(!f.taken)drawCoin(f.x+14,f.y+14+Math.sin(time*3+f.x*0.02)*5);
    if(fragment&&!gotFragment){
      const fy=fragment.y+23+Math.sin(time*2.6)*7;
      fill(0x447BE0FF);circ(fragment.x+23,fy,40+Math.sin(time*4)*6);
      drawFragment(fragment.x+23,fy,30);
    }
    if(page&&!gotPage)drawPage(page.x+18,page.y+22+Math.sin(time*3)*5);
    for(const cr of crystals)if(!cr.taken)drawFragment(cr.x+17,cr.y+22,20);
    for(const hh of hearts)if(!hh.taken)heart(hh.x+19,hh.y+18+Math.sin(time*3.4)*4,17,0xFFFF6B9D);
    for(const e of enemies)if(e.alive)drawEnemy(e);
    if(bossLevel)drawBoss();
    for(const pr of projs){
      fill(0x55C77DFF);circ(pr.x+pr.w/2,pr.y+pr.h/2,pr.w*0.95);
      fill(0xFFC77DFF);circ(pr.x+pr.w/2,pr.y+pr.h/2,pr.w/2);
      fill(0xFFFFFFFF);circ(pr.x+pr.w/2-4,pr.y+pr.h/2-4,4);
    }
    if(waterSpeed>0||waterY<worldH)drawWater();
    drawParticles();
    if(!menuBg)drawAnna(px+PW/2,py+PH,1,true);
    ctx.restore();
    if(menuBg){fill(0x6610142E);rect(0,0,VW,VH);}
  }

  const btnLeft={l:30,t:552,r:152,b:674},btnRight={l:172,t:552,r:294,b:674},
    btnUse={l:806,t:562,r:916,b:672},btnDash={l:936,t:552,r:1058,b:674},
    btnJump={l:1084,t:528,r:1246,b:690},btnPause={l:1192,t:16,r:1264,b:88},
    btnHint={l:1062,t:16,r:1184,b:88},btnSound={l:1120,t:18,r:1262,b:84},
    btnBack={l:470,t:622,r:810,b:690};
  const menuBtn=i=>({l:440,t:372+i*86,r:840,b:372+i*86+70});
  const panelBtn=i=>({l:440,t:352+i*88,r:840,b:352+i*88+72});
  const levelBtn=i=>{const col=i%4,row=Math.floor(i/4);
    return{l:90+col*285,t:168+row*142,r:90+col*285+262,b:168+row*142+124};};
  const quizBtn=i=>({l:340,t:330+i*96,r:940,b:330+i*96+78});
  const hit=(r,x,y)=>x>=r.l&&x<=r.r&&y>=r.t&&y<=r.b;

  function drawHud(){
    fill(0xAA10142E);rr(16,14,544,104,20);ctx.fill();
    for(let i=0;i<Math.max(3,lives);i++)
      heart(52+i*44,48,17,i<lives?0xFFFF5964:0xFF4A4E69);
    text("⏱ "+fmtTime(levelTime)+"   💀 "+deaths,34,102,27,0xFFFFFFFF,"left");
    text("⭐ "+score,290,102,27,0xFFFFD166,"left");
    text((gotFragment||fragSaved[level]?"💎":"◇")+" "+(countFrags()+(gotFragment&&!fragSaved[level]?1:0))+"/12",
      235,56,25,0xFF7BE0FF,"left");
    if(hasKey)text("🗝",520,56,34,0xFFFFFFFF,"left");
    text("Anna • Fase "+(level+1)+" — "+NAMES[level],VW/2,44,29,0xFFFFFFFF);
    let prog=clamp(px/Math.max(1,worldW-200),0,1);
    if(level===10)prog=clamp(1-py/Math.max(1,worldH-300),0,1);
    fill(0xAA10142E);rr(VW/2-220,58,440,22,11);ctx.fill();
    fill(0xFF7BE0FF);
    if(prog>0.01){rr(VW/2-216,62,432*prog,14,7);ctx.fill();}
    drawAnna(VW/2-216+432*prog,84,0.42,false);
    star(VW/2+220,69,13,0xFFFFD166);
    if(level===2&&!gateLatched[1])
      text("Runas: "+runeProgress+"/"+RUNE_SEQ.length+"   placa: ★ ☀ ◆ ☾ ★",VW/2,116,27,0xFFFFD166);
    if(bossLevel)
      text("Núcleos: "+bossCore+"/3"+(bossCore<3?"  •  próximo: "+(bossCore+1):"  •  SAIA!"),VW/2,116,28,0xFFE0AAFF);
    for(let i=0;i<16;i++)
      if(gateTimer[i]>0&&switches.some(s=>s.type===2&&s.link===i))
        text("⏱ "+gateTimer[i].toFixed(1)+"s",VW/2,148,32,0xFFFFD166);
    if(toastT>0&&toast){
      let size=29;
      while(measure(toast,size)>1120&&size>19)size-=2;
      const tw=measure(toast,size)+48;
      fill(0xCC10142E);rr(VW/2-tw/2,126,tw,52,18);ctx.fill();
      text(toast,VW/2,126+36,size,0xFFFFFFFF);
    }
    if(pageToastT>0&&pageText){
      fill(0xE6FFF6E0);rr(240,560,800,88,18);ctx.fill();
      text("📜 Página do conhecimento",VW/2,596,25,0xFF8A5A2B);
      let size=27;
      while(measure(pageText,size)>760&&size>18)size-=2;
      text(pageText,VW/2,632,size,0xFF3A2E1B);
    }
  }
  function drawBtn(r,label,active,color){
    fill(active?color:0x883A2E6B);rr(r.l,r.t,r.r-r.l,r.b-r.t,34);ctx.fill();
    ctx.strokeStyle=C(0xCCFFFFFF);ctx.lineWidth=4;rr(r.l,r.t,r.r-r.l,r.b-r.t,34);ctx.stroke();
    const ls=Math.min(50,(r.b-r.t)*0.52);
    text(label,(r.l+r.r)/2,(r.t+r.b)/2+ls*0.38,ls,0xFFFFFFFF);
  }
  function drawControls(){
    if(state!==S_PLAY)return;
    drawBtn(btnLeft,"◀",inLeft,0xFF4361EE);
    drawBtn(btnRight,"▶",inRight,0xFF4361EE);
    drawBtn(btnUse,"✋",false,0xFF2A9D8F);
    drawBtn(btnDash,"⚡",dashCd<=0,0xFFF4A259);
    if(dashCd>0){
      fill(0xAA10142E);
      const frac=clamp(dashCd/0.85,0,1);
      rr(btnDash.l,btnDash.t,btnDash.r-btnDash.l,(btnDash.b-btnDash.t)*frac,30);ctx.fill();
    }
    drawBtn(btnJump,"⬆",jumps<2,0xFF2FBF71);
    drawBtn(btnPause,"❚❚",false,0xFF5E548E);
    fill(0x883A2E6B);rr(btnHint.l,btnHint.t,btnHint.r-btnHint.l,btnHint.b-btnHint.t,24);ctx.fill();
    text("💡 Dica",(btnHint.l+btnHint.r)/2,(btnHint.t+btnHint.b)/2+10,25,0xFFFFFFFF);
  }
  function drawBigBtn(r,label,color){
    fill(color);rr(r.l,r.t,r.r-r.l,r.b-r.t,24);ctx.fill();
    ctx.strokeStyle=C(0xFFFFFFFF);ctx.lineWidth=4;rr(r.l,r.t,r.r-r.l,r.b-r.t,24);ctx.stroke();
    let size=37;
    while(measure(label,size)>(r.r-r.l)-36&&size>20)size-=2;
    text(label,(r.l+r.r)/2,(r.t+r.b)/2+14,size,0xFFFFFFFF);
  }
  function drawSoundBtn(){
    fill(0xAA10142E);rr(btnSound.l,btnSound.t,btnSound.r-btnSound.l,btnSound.b-btnSound.t,20);ctx.fill();
    text(soundOn?"🔊 Som":"🔇 Som",(btnSound.l+btnSound.r)/2,(btnSound.t+btnSound.b)/2+11,27,0xFFFFFFFF);
  }
  function drawMenu(){
    drawSoundBtn();
    drawAnna(250,560,2.5,false);
    drawFragment(1030,250+Math.sin(time*2.2)*14,58);
    star(1120,150,24,0xFFFFD166);star(150,150,20,0xFF7BE0FF);
    const name="ANNA",cols=[0xFFFFD166,0xFF7BE0FF,0xFFFF8FAB,0xFFC77DFF];
    const cw=measure("A",132)+16,sx=VW/2-cw*2;
    for(let i=0;i<4;i++){
      const bounce=Math.abs(Math.sin(time*3+i*0.7))*16;
      text(name[i],sx+i*cw+cw/2,188-bounce,132,cols[i]);
    }
    text("O Labirinto da Mente Brilhante",VW/2,262,52,0xFFFFFFFF);
    text("12 fases difíceis • quebra-cabeças • um chefe final",VW/2,312,30,0xFFFFE9A8);
    text("💎 Fragmentos da Lógica: "+countFrags()+" de 12",VW/2,350,27,0xFF7BE0FF);
    drawBigBtn(menuBtn(0),"▶  Jogar",0xFF2FBF71);
    drawBigBtn(menuBtn(1),"🗺  Fases (12)",0xFF4361EE);
    drawBigBtn(menuBtn(2),"📖  História",0xFF9B5DE5);
    drawBigBtn({l:440,t:630,r:840,b:694},"❓  Como jogar",0xFF5E548E);
    if(typeof isIOS!=="undefined"&&isIOS&&!isStandalone)
      text("📲 Instalar no iPhone: Compartilhar ⬆  →  Adicionar à Tela de Início (tela cheia + offline)",VW/2,711,22,0xFF7BE0FF);
    else
      text("Para Anna, cuja mente brilhante ilumina qualquer labirinto. ✨",VW/2,711,23,0xFFFFFFFF);
  }
  function drawStory(){
    fill(0xE610142E);rr(150,60,980,540,30);ctx.fill();
    text("📖 A história da Anna",VW/2,138,52,0xFFFFD166);
    const lines=["Anna é uma inventora de mente brilhante. Numa noite de eclipse,","ela encontrou a Biblioteca-Máquina, um labirinto ancestral","onde o conhecimento do mundo fica guardado em 12 Fragmentos da Lógica.","","Mas o Guardião do Esquecimento despertou o Relógio do Esquecimento:","se os fragmentos não forem recuperados, tudo será apagado.","","Atravesse a Biblioteca Infinita, o Jardim de Vidro,","o Relógio Submerso e o Observatório do Infinito.","Resolva runas, feixes de luz, gravidade invertida e portões da lógica.","","Boa sorte, Anna. O labirinto foi feito para uma mente como a sua. ✨"];
    lines.forEach(function(l,i){text(l,VW/2,196+i*36,28,0xFFF4F1DE);});
    drawBigBtn(btnBack,"Voltar",0xFF4361EE);
  }
  function drawHow(){
    fill(0xE610142E);rr(130,44,1020,562,30);ctx.fill();
    text("❓ Como jogar, Anna",VW/2,112,50,0xFFFFD166);
    const lines=["◀ ▶  andar      ⬆  pular (2x no ar = pulo duplo)      ⚡  dash","✋  usar: interruptores, totens de runa e portões da lógica","Empurre blocos andando contra eles; peso em botão = portão aberto.","Portais ⇅ invertem a gravidade. Cristais 🔷 recarregam o pulo duplo.","Gelo escorrega, vento empurra (siga as setas), água que sobe mata.","Plataformas azuis piscam: sólidas só quando acesas.","Cada fase esconde 1 Fragmento 💎 e 1 Página 📜. Ache os 12!","💡 Dica ajuda, mas custa 250 pontos e tira o S da fase.","Nota S: sem mortes, sem dica e com o fragmento. Boa sorte, Anna!"];
    lines.forEach(function(l,i){text(l,VW/2,176+i*48,29,0xFFF4F1DE);});
    drawBigBtn(btnBack,"Voltar",0xFF4361EE);
  }
  function drawLevels(){
    text("🗺 Escolha a fase, Anna",VW/2,86,54,0xFFFFFFFF);
    text("💎 "+countFrags()+"/12 fragmentos   •   fases desbloqueiam em ordem",VW/2,132,28,0xFF7BE0FF);
    const chapCols=[0xFF6B3E7A,0xFF2A9D8F,0xFF14586B,0xFF4361EE];
    for(let i=0;i<12;i++){
      const r=levelBtn(i),locked=i>unlocked;
      fill(locked?0xAA2B2D4A:chapCols[Math.floor(i/3)]);
      rr(r.l,r.t,r.r-r.l,r.b-r.t,22);ctx.fill();
      ctx.strokeStyle=C(0xAAFFFFFF);ctx.lineWidth=3;rr(r.l,r.t,r.r-r.l,r.b-r.t,22);ctx.stroke();
      text(["I","II","III","IV"][Math.floor(i/3)],r.r-16,r.t+30,20,0xFFFFE9A8,"right");
      text(locked?"🔒":""+(i+1),r.l+40,r.t+62,52,0xFFFFFFFF);
      const nm=NAMES[i],ncx=(r.l+r.r)/2+30;
      const fit=(str,base)=>{let z=base;while(measure(str,z)>178&&z>16)z-=1;return z;};
      if(nm.length>15){
        const cut=nm.lastIndexOf(" ",16);
        text(nm.substring(0,cut),ncx,r.t+44,fit(nm.substring(0,cut),25),0xFFFFFFFF);
        text(nm.substring(cut+1),ncx,r.t+74,fit(nm.substring(cut+1),25),0xFFFFFFFF);
      }else text(nm,ncx,r.t+58,fit(nm,26),0xFFFFFFFF);
      if(!locked)
        text((fragSaved[i]?"💎":"◇")+(pageSaved[i]?" 📜":"")+(bestScore[i]>0?"  ⭐"+bestScore[i]:""),
          (r.l+r.r)/2,r.t+108,24,0xFFFFE9A8);
      else text("termine a anterior",(r.l+r.r)/2,r.t+108,22,0xFFB8C0E0);
    }
    drawBigBtn(btnBack,"Voltar",0xFF4361EE);
    if(toastT>0&&toast)text(toast,VW/2,612,27,0xFFFFD166);
  }
  function drawPanel(title,sub){
    fill(0xE610142E);rr(300,96,680,544,32);ctx.fill();
    text(title,VW/2,186,54,0xFFFFD166);
    if(sub)text(sub,VW/2,238,29,0xFFF4F1DE);
  }
  function drawPause(){
    drawPanel("⏸ Pausa","Fase "+(level+1)+" — "+NAMES[level]);
    text(OBJECTIVES[level],VW/2,292,27,0xFF7BE0FF);
    drawBigBtn(panelBtn(0),"▶ Continuar",0xFF2FBF71);
    drawBigBtn(panelBtn(1),"↻ Reiniciar fase",0xFFF4A259);
    drawBigBtn(panelBtn(2),"💡 Dica (-250 pts)",0xFF9B5DE5);
    drawBigBtn({l:440,t:616,r:840,b:680},"🏠 Menu",0xFF5E548E);
  }
  function drawWin(finalWin){
    if(finalWin){
      fill(0xE610142E);rr(170,52,940,616,34);ctx.fill();
      drawAnna(312,470,2.1,false);
      drawFragment(972,300+Math.sin(time*2.4)*12,58);
      const cols=[0xFFFFD166,0xFF7BE0FF,0xFFFF8FAB,0xFF7CFC9B,0xFFC77DFF];
      for(let i=0;i<26;i++)
        star(210+prand(i*7)*860,90+((time*70+i*53)%520),9,cols[i%5]);
      text("🌟 Anna venceu o Labirinto! 🌟",VW/2,140,56,0xFFFFD166);
      text("O Guardião do Esquecimento se dissipou em luz,",VW/2,196,30,0xFFFFFFFF);
      text("e o conhecimento do mundo está a salvo — graças a você, Anna.",VW/2,236,30,0xFFFFFFFF);
      text("💎 Fragmentos da Lógica: "+countFrags()+" de 12",VW/2,300,34,0xFF7BE0FF);
      if(countFrags()>=12)text("🏆 PERFEITO! Anna recuperou TODOS os 12 fragmentos!",VW/2,348,32,0xFFFFD166);
      else text("Rejogue as fases para caçar os fragmentos que faltam!",VW/2,348,28,0xFFFFC2D4);
      text("⏱ "+fmtTime(levelTime)+"   💀 "+deaths+"   ⭐ "+score+"   Nota "+gradeStr,VW/2,410,32,0xFFFFFFFF);
      text("“Para Anna, cuja mente brilhante ilumina qualquer labirinto.”",VW/2,530,30,0xFFFFE9A8);
      drawBigBtn({l:300,t:576,r:600,b:644},"🗺 Fases",0xFF4361EE);
      drawBigBtn({l:680,t:576,r:980,b:644},"🏠 Menu",0xFF5E548E);
      return;
    }
    drawPanel("🎉 Fase completa, Anna!",NAMES[level]);
    text("Nota  "+gradeStr,VW/2,330,74,0xFFFFD166);
    text("⏱ "+fmtTime(levelTime)+"    💀 "+deaths+" mortes    ⭐ "+score+" pontos",VW/2,392,31,0xFFFFFFFF);
    text((gotFragment?"💎 Fragmento da Lógica recuperado!":"◇ Fragmento não encontrado nesta fase")+
      (gotPage?"   📜 Página lida":""),VW/2,440,29,0xFF7BE0FF);
    if(usedHint)text("(dica usada: -250 pts)",VW/2,478,24,0xFFB8C0E0);
    drawBigBtn({l:340,t:510,r:620,b:582},"▶ Próxima fase",0xFF2FBF71);
    drawBigBtn({l:660,t:510,r:940,b:582},"🗺 Fases",0xFF4361EE);
  }
  function drawOver(){
    drawPanel("💫 Anna caiu...","O labirinto é difícil — mas você é mais, Anna.");
    text("⏱ "+fmtTime(levelTime)+"   💀 "+deaths+"   ⭐ "+Math.max(0,score),VW/2,320,32,0xFFFFFFFF);
    drawBigBtn(panelBtn(0),"↻ Tentar de novo",0xFF2FBF71);
    drawBigBtn(panelBtn(1),"💡 Ver dica e tentar",0xFF9B5DE5);
    drawBigBtn(panelBtn(2),"🏠 Menu",0xFF5E548E);
  }
  function drawQuiz(){
    fill(0xF210142E);rr(220,90,840,560,32);ctx.fill();
    text("🧠 Portão da Lógica",VW/2,168,48,0xFFFFD166);
    text("Pense bem, Anna. Errar não machuca.",VW/2,214,27,0xFFB8C0E0);
    const q=QUIZ[quizId][0];
    if(q.length>46){
      const cut=q.lastIndexOf(" ",46);
      text(q.substring(0,cut),VW/2,272,31,0xFFFFFFFF);
      text(q.substring(cut+1),VW/2,312,31,0xFFFFFFFF);
    }else text(q,VW/2,292,32,0xFFFFFFFF);
    const letters=["A","B","C"],cols=[0xFF4361EE,0xFF9B5DE5,0xFF2A9D8F];
    for(let i=0;i<3;i++)drawBigBtn(quizBtn(i),letters[i]+")  "+QUIZ[quizId][i+1],cols[i]);
  }
  function drawHint(){
    fill(0xF210142E);rr(190,150,900,410,32);ctx.fill();
    text("💡 Dica para a Anna",VW/2,236,48,0xFFFFD166);
    text(NAMES[level],VW/2,286,30,0xFF7BE0FF);
    const words=HINTS[level].split(" "),lines=[];
    let cur="";
    for(const word of words){
      if(measure(cur+" "+word,29)>800&&cur.length>0){lines.push(cur);cur=word;}
      else cur=cur.length===0?word:cur+" "+word;
    }
    if(cur.length>0)lines.push(cur);
    lines.forEach(function(l,i){text(l,VW/2,348+i*42,29,0xFFF4F1DE);});
    drawBigBtn({l:470,t:478,r:810,b:546},"Entendi, vamos lá!",0xFF2FBF71);
  }

  function tap(x,y){
    if(state===S_MENU){
      if(hit(btnSound,x,y)){soundOn=!soundOn;store.set("sound",soundOn);sClick();}
      else if(hit(menuBtn(0),x,y)){sClick();startLevel(Math.min(unlocked,11));}
      else if(hit(menuBtn(1),x,y)){sClick();state=S_LEVELS;}
      else if(hit(menuBtn(2),x,y)){sClick();state=S_STORY;}
      else if(hit({l:440,t:630,r:840,b:694},x,y)){sClick();state=S_HOW;}
    }else if(state===S_STORY||state===S_HOW){
      if(hit(btnBack,x,y)){sClick();state=S_MENU;}
    }else if(state===S_LEVELS){
      if(hit(btnBack,x,y)){sClick();state=S_MENU;return;}
      for(let i=0;i<12;i++){
        if(hit(levelBtn(i),x,y)){
          if(i<=unlocked){sClick();startLevel(i);}
          else{sError();toast="🔒 Termine a fase anterior para desbloquear, Anna.";toastT=2;}
          return;
        }
      }
    }else if(state===S_PAUSE){
      if(hit(panelBtn(0),x,y)){sClick();state=S_PLAY;}
      else if(hit(panelBtn(1),x,y)){sClick();startLevel(level);}
      else if(hit(panelBtn(2),x,y)){sClick();usedHint=true;state=S_HINT;}
      else if(hit({l:440,t:616,r:840,b:680},x,y)){sClick();buildLevel(0);state=S_MENU;}
    }else if(state===S_HINT){
      if(hit({l:470,t:478,r:810,b:546},x,y)){sClick();state=S_PLAY;}
    }else if(state===S_QUIZ){
      const correct=QUIZ[quizId][4];
      for(let i=0;i<3;i++){
        if(hit(quizBtn(i),x,y)){
          if(i===correct){
            for(const s of switches)if(s.type===4&&s.id===quizId)s.active=true;
            gateLatched[quizGate]=true;score+=300;sFrag();
            toast="🧠 Resposta certa, Anna! O portão da lógica se abriu.";toastT=2.8;
          }else{
            sError();
            toast="Não é essa, Anna. Pense de novo — você consegue.";toastT=2.2;
          }
          state=S_PLAY;
          return;
        }
      }
    }else if(state===S_WIN){
      if(hit({l:340,t:510,r:620,b:582},x,y)){sClick();startLevel(Math.min(level+1,11));}
      else if(hit({l:660,t:510,r:940,b:582},x,y)){sClick();state=S_LEVELS;}
    }else if(state===S_FINAL){
      if(hit({l:300,t:576,r:600,b:644},x,y)){sClick();state=S_LEVELS;}
      else if(hit({l:680,t:576,r:980,b:644},x,y)){sClick();buildLevel(0);state=S_MENU;}
    }else if(state===S_OVER){
      if(hit(panelBtn(0),x,y)){sClick();startLevel(level);}
      else if(hit(panelBtn(1),x,y)){
        sClick();const lv=level;startLevel(lv);usedHint=true;state=S_HINT;
      }
      else if(hit(panelBtn(2),x,y)){sClick();buildLevel(0);state=S_MENU;}
    }
    updateOverlays();
  }

  // ---------- tela / escala (iPhone, safe areas) ----------
  let viewScale=1,offX=0,offY=0,cssW=0,cssH=0;
  function safeInsets(){
    const cs=getComputedStyle(document.documentElement);
    const g=n=>parseFloat(cs.getPropertyValue(n))||0;
    return{t:g("--sat"),r:g("--sar"),b:g("--sab"),l:g("--sal")};
  }
  function resize(){
    cssW=window.innerWidth;cssH=window.innerHeight;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(cssW*dpr);canvas.height=Math.round(cssH*dpr);
    canvas.style.width=cssW+"px";canvas.style.height=cssH+"px";
    const ins=safeInsets();
    const availW=Math.max(200,cssW-ins.l-ins.r),availH=Math.max(200,cssH-ins.t-ins.b);
    viewScale=Math.min(availW/VW,availH/VH);
    offX=ins.l+(availW-VW*viewScale)/2;
    offY=ins.t+(availH-VH*viewScale)/2;
    updateOverlays();
  }
  const isIOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||
    (navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const isStandalone=window.matchMedia("(display-mode: standalone)").matches||
    window.matchMedia("(display-mode: fullscreen)").matches||navigator.standalone===true;
  function updateOverlays(){
    if(rotateEl)rotateEl.style.display=(cssH>cssW)?"flex":"none";
  }
  function toVirtual(clientX,clientY){
    return{x:(clientX-offX)/viewScale,y:(clientY-offY)/viewScale};
  }
  let triedFullscreen=false;
  function firstTouch(){
    unlockAudio();
    if(!triedFullscreen){
      triedFullscreen=true;
      try{
        const el=document.documentElement;
        if(el.requestFullscreen&&!isStandalone){
          const pr=el.requestFullscreen();
          if(pr&&pr.catch)pr.catch(function(){});
        }
      }catch(e){}
      try{if(navigator.wakeLock)navigator.wakeLock.request("screen").catch(function(){});}catch(e){}
    }
  }
  canvas.addEventListener("pointerdown",function(e){
    e.preventDefault();firstTouch();
    try{canvas.setPointerCapture(e.pointerId);}catch(err){}
    const p=toVirtual(e.clientX,e.clientY);
    if(state===S_PLAY){
      if(hit(btnPause,p.x,p.y)){sClick();state=S_PAUSE;inLeft=inRight=false;pointers.clear();}
      else if(hit(btnHint,p.x,p.y)){sClick();usedHint=true;state=S_HINT;inLeft=inRight=false;pointers.clear();}
      else if(hit(btnLeft,p.x,p.y)){pointers.set(e.pointerId,0);inLeft=true;}
      else if(hit(btnRight,p.x,p.y)){pointers.set(e.pointerId,1);inRight=true;}
      else if(hit(btnUse,p.x,p.y)){pointers.set(e.pointerId,4);pressUse();}
      else if(hit(btnDash,p.x,p.y)){pointers.set(e.pointerId,2);pressDash();}
      else if(hit(btnJump,p.x,p.y)){pointers.set(e.pointerId,3);pressJump();}
      updateOverlays();
    }else tap(p.x,p.y);
  },{passive:false});
  function pointerEnd(e){
    const b=pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if(b===0)inLeft=[...pointers.values()].includes(0);
    if(b===1)inRight=[...pointers.values()].includes(1);
  }
  canvas.addEventListener("pointerup",pointerEnd);
  canvas.addEventListener("pointercancel",function(e){
    pointerEnd(e);inLeft=inRight=false;pointers.clear();
  });
  canvas.addEventListener("contextmenu",function(e){e.preventDefault();});
  document.addEventListener("touchmove",function(e){e.preventDefault();},{passive:false});
  document.addEventListener("gesturestart",function(e){e.preventDefault();});
  document.addEventListener("visibilitychange",function(){
    if(document.hidden&&state===S_PLAY){state=S_PAUSE;inLeft=inRight=false;pointers.clear();}
  });
  window.addEventListener("resize",resize);
  window.addEventListener("orientationchange",function(){setTimeout(resize,60);});

  window.addEventListener("keydown",function(e){
    const k=e.key;
    if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"," "].includes(k))e.preventDefault();
    if(e.repeat)return;
    firstTouch();
    if(k==="ArrowLeft"||k==="a"||k==="A")inLeft=true;
    else if(k==="ArrowRight"||k==="d"||k==="D")inRight=true;
    else if(k==="ArrowUp"||k==="w"||k==="W"||k===" "){
      if(state===S_PLAY)pressJump();
      else if(state===S_MENU)startLevel(Math.min(unlocked,11));
    }
    else if(k==="x"||k==="X"||k==="Shift")pressDash();
    else if(k==="e"||k==="E"||k==="Enter")pressUse();
    else if(k==="h"||k==="H"){if(state===S_PLAY){usedHint=true;state=S_HINT;}}
    else if(k==="p"||k==="P"||k==="Escape"){
      if(state===S_PLAY)state=S_PAUSE;
      else if(state===S_PAUSE)state=S_PLAY;
      else if(state===S_HOW||state===S_LEVELS||state===S_STORY)state=S_MENU;
      else if(state===S_HINT)state=S_PLAY;
    }
    updateOverlays();
  });
  window.addEventListener("keyup",function(e){
    const k=e.key;
    if(k==="ArrowLeft"||k==="a"||k==="A")inLeft=false;
    else if(k==="ArrowRight"||k==="d"||k==="D")inRight=false;
  });

  function draw(){
    const dpr=Math.min(2,window.devicePixelRatio||1);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle="#0D1026";ctx.fillRect(0,0,cssW,cssH);
    ctx.save();
    ctx.translate(offX,offY);ctx.scale(viewScale,viewScale);
    ctx.beginPath();ctx.rect(0,0,VW,VH);ctx.clip();
    if(state===S_MENU||state===S_STORY||state===S_HOW||state===S_LEVELS){
      drawWorld(true);
      if(state===S_MENU)drawMenu();
      else if(state===S_STORY)drawStory();
      else if(state===S_HOW)drawHow();
      else drawLevels();
    }else{
      drawWorld(false);
      if(dark)drawDarkness();
      if(state===S_PLAY||state===S_PAUSE)drawHud();
      drawControls();
      if(state===S_PAUSE)drawPause();
      else if(state===S_WIN)drawWin(false);
      else if(state===S_FINAL)drawWin(true);
      else if(state===S_OVER)drawOver();
      else if(state===S_QUIZ)drawQuiz();
      else if(state===S_HINT)drawHint();
    }
    ctx.restore();
  }
  function frame(ts){
    requestAnimationFrame(frame);
    if(!lastTs)lastTs=ts;
    let dt=(ts-lastTs)/1000;lastTs=ts;
    if(dt>0.05)dt=0.05;
    if(dt<0)dt=0;
    time+=dt;
    if(state===S_PLAY){
      // subpassos para fisica estavel em telas de 120Hz / quedas de fps
      const steps=dt>0.022?2:1;
      for(let i=0;i<steps&&state===S_PLAY;i++)update(dt/steps);
    }else updateAmbient(dt);
    draw();
  }

  buildLevel(0);
  resize();
  requestAnimationFrame(frame);

  if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0){
    window.addEventListener("load",function(){
      navigator.serviceWorker.register("sw.js").catch(function(){});
    });
  }

  // API minima para testes automatizados (nao altera a jogabilidade)
  window.AnnaGame={
    snapshot:function(){
      return{state:state,level:level,px:px,py:py,vx:vx,vy:vy,lives:lives,score:score,
        deaths:deaths,hasKey:hasKey,gotFragment:gotFragment,gotPage:gotPage,
        unlocked:unlocked,bestScore:bestScore.slice(),fragSaved:fragSaved.slice(),
        runeProgress:runeProgress,bossCore:bossCore,gateLatched:gateLatched.slice(),
        inLeft:inLeft,inRight:inRight,grounded:grounded,gdir:gdir,worldW:worldW,worldH:worldH,
        gateTimer:gateTimer.slice(),blocks:blocks.map(b=>({x:b.x,y:b.y,type:b.type})),waterY:waterY,
        plats:plats.length,switches:switches.length,enemies:enemies.length};
    },
    startLevel:startLevel,
    setState:function(s){state=s;updateOverlays();},
    tap:tap,pressJump:pressJump,pressDash:pressDash,pressUse:pressUse,
    setInput:function(l,r){inLeft=!!l;inRight=!!r;},
    teleport:function(x,y){px=x;py=y;vx=0;vy=0;invuln=2;},
    step:function(dt){time+=dt;if(state===S_PLAY)update(dt);else updateAmbient(dt);draw();},
    NAMES:NAMES,QUIZ:QUIZ
  };
})();
