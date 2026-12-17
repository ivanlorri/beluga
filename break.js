function mountBreaks(title,{app,h,S,save,showTitle,sfx,modal,closeModal}){
  const games=[
    ['Собери пазл','Ёжик и сонный котёнок','<img alt="" src="hedgehog.jpg">'],
    ['Раскрась экскаватор','Раскраска по номерам','🎨'],
    ['Тайна спальни','Найди три предмета','<img src="room.png" alt="">']
  ];
  const shelf=title.querySelector('.shelf');
  S.breaks ??= {};
  const awards=['За терпение','За старание','За внимательность'];
  const earned=[S.breaks.hedgehog||S.breaks.kitten,S.breaks[1],S.breaks[2]];
  const ribbon=['#ff879e','#94e8da','#bca1ff'];
  function medal(i){
    return `<svg viewBox="0 0 90 104" aria-hidden="true">
      <path d="M12 2H36L60 43H36Z M54 2H78L54 43H30Z" fill="${ribbon[i]}"/>
      <circle cx="45" cy="63" r="37" fill="#cc7c2d"/>
      <circle cx="45" cy="60" r="36" fill="#ffd46a" stroke="#fff1ab" stroke-width="3"/>
      <circle cx="45" cy="60" r="28" fill="#ffb940" stroke="#e69231" stroke-width="2"/>
      <text x="45" y="72" font-size="33" text-anchor="middle">${['🧩','🎨','🔍'][i]}</text>
    </svg>`;
  }
  function showAward(i){
    modal(`<div class="medal">${medal(i)}<b>${awards[i]}</b>
      <p>${['Кать, кусочек за кусочком — и всё на своих местах!','Вся стройка раскрашена. Даже ковшик!','Ты раскрыла все тайники. Суббота спасена!'][i]}</p></div>
      <div class="row"><button class="btn">Забрать медаль</button></div>`,sheet=>sheet.querySelector('button').onclick=closeModal);
  }
  games.forEach(([name,caption,icon],i)=>{
    const card=h(`<button class="${earned[i]?'cleared':'fresh'}"><span class="badge">${icon}</span><span>
      <b>${name}</b><small>${caption}</small></span><i>${earned[i]?'✓':'Новое'}</i></button>`);
    card.onclick=()=>openGame(i,i===0&&!!S.puzzles?.kitten?.pieces.length&&!S.puzzles?.hedgehog?.pieces.length);
    shelf.append(card);
  });
  const collection=h(`<div class="collection"><h2>Мои медали · ${earned.filter(Boolean).length}/3</h2></div>`);
  awards.forEach((name,i)=>{
    const prize=h(`<button ${earned[i]?'':'disabled'}>${medal(i)}<span>${name}</span></button>`);
    prize.onclick=()=>showAward(i);
    collection.append(prize);
  });
  title.append(collection);
  function openGame(i,hard=false){
    const view=h(`<section class="screen break">
      <div class="g-top"><button class="icon-btn" aria-label="На главную">←</button>
      <h2>${games[i][0]}</h2><button class="icon-btn" aria-label="Начать заново">↻</button></div>
      <div class="controls"></div><p aria-live="polite"></p><div class="canvas"></div>
      <div class="controls footer"></div></section>`);
    app.replaceChildren(view);
    const [back,restart]=view.querySelectorAll('button');
    back.onclick=showTitle;
    restart.onclick=()=>openGame(i,hard);
    const controls=view.querySelector('.controls'), msg=view.querySelector('p'),
      board=view.querySelector('.canvas'),footer=view.querySelector('.footer');
    function button(parent,label,action){
      const el=h(`<button>${label}</button>`);
      el.onclick=action;
      parent.append(el);
      return el;
    }
    function finish(message,key=i){
      S.breaks[key]=true;
      save();
      sfx.win();
      footer.replaceChildren();
      const prize=button(footer,medal(i)+' Медаль «'+awards[i]+'»',()=>showAward(i));
      prize.className='prize';
      msg.className='note';
      msg.textContent=message;
      const next=i===0&&!hard;
      const go=h(`<button class="btn">${next?'Теперь котёнок →':i===0?'К раскраске →':i===1?'К поиску →':'На главную'}</button>`);
      go.onclick=()=>next?openGame(0,true):i===2?showTitle():openGame(i+1);
      view.append(go);
    }
    if(i===0){
      const n=hard?8:4, photo=hard?'kitten':'hedgehog';
      ['Ёжик · 4×4','Котёнок · 8×8'].forEach((label,k)=>{
        button(controls,label,()=>openGame(0,!!k)).setAttribute('aria-pressed',!!k===hard);
      });
      view.classList.add('jigsaw');
      board.classList.add('puzzle');
      const size=n*100, total=n*n;
      const ids=Array.from({length:total},(_,k)=>k);
      S.puzzles??={};
      const session=S.puzzles[photo]??={vertical:ids.map(pickSign),horizontal:ids.map(pickSign),order:shuffle([...ids]),pieces:[]};
      const {vertical,horizontal}=session;
      restart.onclick=()=>{delete S.puzzles[photo];save();openGame(0,hard)};
      function pickSign(){return Math.random()<.5?-1:1}
      // Each internal edge is traced in reverse by the neighbouring piece.
      function outline(k){
        const x=k%n,y=Math.floor(k/n);
        let path='M0 0';
        [y?-horizontal[k-n]:0,x<n-1?vertical[k]:0,y<n-1?horizontal[k]:0,x?-vertical[k-1]:0].forEach((sign,d)=>{
          const point=(u,v=0)=>[[u,-v],[100+v,u],[100-u,100+v],[-v,100-u]][d].join(' ');
          const p=(u,v)=>point(u,v*sign);
          if(sign)path+=` L${point(37)} C${p(48,0)} ${p(34,11)} ${p(40,18)} C${p(44,24)} ${p(56,24)} ${p(60,18)} C${p(66,11)} ${p(52,0)} ${p(63,0)}`;
          path+=' L'+point(100);
        });
        return path+'Z';
      }
      const paths=ids.map(outline);
      const X=k=>k%n*100,Y=k=>Math.floor(k/n)*100;
      const photoTag=(x=0,y=0)=>`<image href="${photo}.jpg" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="none"/>`;
      board.innerHTML=`<svg viewBox="0 0 ${size} ${size}">
        <defs>${ids.map(k=>`<clipPath id="cut${k}"><path d="${paths[k]}"/></clipPath>`).join('')}</defs>
        <g class="preview">${photoTag()}</g>
        ${ids.slice(1,n).map(j=>`<path d="M${j*100} 0v${size}M0 ${j*100}h${size}" stroke="#cdbce455" vector-effect="non-scaling-stroke"/>`).join('')}
        <g class="placed"></g></svg>`;
      const placed=board.querySelector('.placed');
      const tray=h('<div class="scatter"></div>');
      view.insertBefore(tray,footer);
      const columns=6;
      tray.style.setProperty('--cols',columns);
      let count=session.pieces.length,peek=false,drag=null;
      function update(){
        msg.textContent=`Перетащи детали на холст · ${count} из ${total}`;
      }
      const hint=button(controls,'Показать',()=>{
        if(drag)return;
        peek=!peek;
        board.classList.toggle('peek',peek);
        hint.textContent=peek?'Спрятать':'Показать';
        update();
      });
      function fragment(k){
        return `<g clip-path="url(#cut${k})">${photoTag(-X(k),-Y(k))}</g><path d="${paths[k]}" fill="none" stroke="#fff9" stroke-width="1.6"/>`;
      }
      function start(e,k,part){
        if(drag||e.button!==0||!e.isPrimary)return;

        e.preventDefault();
        part.setPointerCapture(e.pointerId);
        const box=board.getBoundingClientRect(),unit=box.width/n;
        const ghost=part.firstElementChild.cloneNode(true);
        ghost.classList.add('floating');
        ghost.style.width=unit*1.5+'px';
        view.append(ghost);
        part.classList.add('held');
        const lift=e.pointerType==='touch'?Math.min(34,unit*.42):0;
        const cx=box.left+(k%n+.5)*unit,cy=box.top+(Math.floor(k/n)+.5)*unit;
        drag=e.pointerId;
        function near(ev){
          return Math.abs(ev.clientX-cx)<unit*.57 && Math.abs(ev.clientY-lift*.5-cy)<unit*.59;
        }
        function move(ev){
          if(ev.pointerId!==drag)return;
          ghost.style.left=ev.clientX+'px';
          ghost.style.top=(ev.clientY-lift)+'px';
        }
        function drop(ev){
          if(ev.pointerId!==drag)return;
          drag=null;
          part.onpointermove=part.onpointerup=part.onpointercancel=part.onlostpointercapture=null;
          ghost.remove();
          part.classList.remove('held');
          if(ev.type!=='pointerup'||!near(ev))return;
          placed.insertAdjacentHTML('beforeend',`<g transform="translate(${X(k)} ${Y(k)})">${fragment(k)}</g>`);
          part.disabled=true;
          part.style.visibility='hidden';
          session.pieces.push(k);
          count++;
          if(count===total)delete S.puzzles[photo];
          save();
          if(hard)refreshTray(0);
          update();
          if(count<total){sfx.rep(count%10);return}
          board.innerHTML=`<img alt="${hard?'Спящий котёнок':'Ёжик'}" src="${photo}.jpg">`;
          footer.replaceChildren();
          hint.remove();
          tray.remove();
          finish(hard?'Тс-с… Ты собрала котёнка и даже не разбудила.':'Это я, когда вижу твоё сообщение.',photo);
        }
        part.onpointermove=move;
        part.onpointerup=part.onpointercancel=part.onlostpointercapture=drop;
        move(e);
      }
      let page=0;
      const pages=Math.ceil(total/12);
      function refreshTray(step){
        const parts=Array.from(tray.children);
        if(count===total)return;
        page=(page+step+pages)%pages;
        for(let i=0;i<pages;i++){
          if(parts.slice(page*12,page*12+12).some(p=>!p.disabled))break;
          page=(page+(step||1)+pages)%pages;
        }
        parts.forEach((p,k)=>p.hidden=Math.floor(k/12)!==page);
        footer.querySelector('span').textContent=`Лоток ${page+1} из ${pages}`;
      }
      if(hard){
        button(footer,'←',()=>{if(!drag)refreshTray(-1)});
        footer.append(h('<span></span>'));
        button(footer,'→',()=>{if(!drag)refreshTray(1)});
      }
      session.order.forEach((k,index)=>{
        const part=h(`<button aria-label="Деталь ${k+1}"><svg viewBox="-25 -25 150 150">${fragment(k)}</svg></button>`);
        const last=index>=columns*Math.floor(total/columns);
        part.style.transform=`translate(${(last?(columns-total%columns)*50:0)+Math.random()*10-5}%,${Math.random()*12-6}%) rotate(${Math.random()*24-12}deg)`;
        part.onpointerdown=e=>start(e,k,part);
        if(session.pieces.includes(k)){
          placed.insertAdjacentHTML('beforeend',`<g transform="translate(${X(k)} ${Y(k)})">${fragment(k)}</g>`);
          part.disabled=true;
          part.style.visibility='hidden';
        }
        tray.append(part);
      });
      update();
      if(hard)refreshTray(0);
    }else if(i===1){
      restart.onclick=()=>{delete S.painting;save();openGame(1)};
      paint(board,controls,msg,footer,button,finish,sfx,S,save);
    }else{
      hauntedRoom({board,controls,footer,msg,button,h,S,save,finish,sfx,modal,closeModal,restart,reset:()=>openGame(2)});
    }
  }
  function shuffle(list){
    for(let i=list.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
}
function paint(board,controls,msg,footer,button,finish,sfx,S,save){
  const colors=['#ffc54c','#81dcf6','#ff8872','#a294cc','#92dc9c','#ff9e38','#6381ad','#389778','#fcd6a0','#b17c6c','#ffb9cf','#d5edff'];
  const names=['жёлтый','голубой','коралловый','сиреневый','салатовый','оранжевый','синий','зелёный','песочный','коричневый','розовый','светло-голубой'];
  const circle=(n,x,y,r)=>[n,x,y,`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 -${2*r} 0`];
  const regions=[
    [2,164,1,'M-3 -35H364V270H-3Z'],
    circle(1,48,14,29),
    [12,74,47,'M10 59Q0 33 32 33Q52 10 69 30Q92 18 105 40Q134 37 130 59Z'],
    [12,286,5,'M224 22Q215 -7 248 -5Q271 -35 291 -11Q323 -22 327 1Q351 -3 349 22Z'],
    [4,325,104,'M190 202L307 51Q313 43 320 52L364 116V221Z'],
    [12,313,72,'M282 83L307 51Q313 43 320 52L342 84L319 78L308 88L296 79Z'],
    [7,24,112,'M-3 100L28 73L116 199H-3Z'],
    [5,335,174,'M-3 164Q68 125 152 184Q275 117 363 155V280H-3Z'],
    [8,17,195,'M-3 181Q15 163 35 185Q52 151 81 197V256H-3Z'],
    [8,342,216,'M298 222Q313 170 333 196Q351 170 364 186V268H300Z'],
    [5,30,274,'M-4 249Q110 218 210 262Q283 287 364 239V380H-4Z'],
    [9,157,315,'M-4 310Q72 285 190 299T364 283V380H-4Z'],
    [10,123,355,'M-4 346Q88 321 172 344T364 328V383H-4Z'],
    [7,135,237,'M67 229H211a32 32 0 0 1 0 64H67a32 32 0 0 1 0-64Z'],
    ...[67,103,139,175,211].map((x,i)=>circle(i%2?4:6,x,264,16)),
    [1,239,94,'M174 163L220 58Q231 36 249 54L270 75L240 103L212 178Z'],
    [6,214,129,'M187 158L214 107L232 116L206 170Z'],
    [1,281,131,'M270 75L326 199L293 214L240 103Z'],
    [6,302,176,'M276 168L304 156L326 199L293 214Z'],
    circle(3,240,68,16),
    [4,299,238,'M326 199Q336 266 274 258L252 226L294 218L293 214Z'],
    [7,268,236,'M252 226L278 221L289 259L274 258Z'],
    circle(3,308,208,14),
    [1,109,91,'M65 177L73 97Q75 75 97 75H155Q169 75 175 96L197 177Z'],
    [2,112,134,'M90 157L94 111H132V157Z'],
    [2,150,134,'M132 111H159L173 157H132Z'],
    [6,47,146,'M34 174V128H60V174Z'],
    [3,67,199,'M32 211V186Q32 171 47 171H104V222H44Q32 222 32 211Z'],
    [1,177,198,'M104 171H215Q229 171 229 186V210Q229 222 215 222H104Z'],
    circle(11,207,197,14),
    [6,303,290,'M272 349L296 277Q304 261 312 277L336 349Z'],
    [12,304,314,'M287 303H321L328 324H280Z'],
    [3,304,358,'M264 348H343V369H264Z'],
    [10,43,321,'M10 333L20 313L45 303L70 315L76 333Z'],
    [4,76,352,'M47 364L60 344L87 339L108 364Z'],
    [6,224,320,'M186 331L209 307L238 304L257 320L244 336Z'],
    circle(11,155,57,14)
  ];
  board.closest('.break').classList.add('studio');
  board.innerHTML=`<svg viewBox="0 -30 360 406" stroke="#382d49" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
    ${regions.map(([n,x,y,path],k)=>`<g class="zone" role="button" tabindex="0" aria-label="Область ${k+1}, цвет ${n}">
      <path fill="#fffdf5" d="${path}"/><text x="${x}" y="${y+4.5}">${n}</text></g>`).join('')}
    <g pointer-events="none" fill="none">
      <path d="M101 125L109 117M141 123L146 118" stroke="white"/>
      <path d="M44 188V205M51 188V205M86 188V205M93 188V205M120 190V194M147 190V194M127 201Q134 210 141 201M155 71V75" stroke-width="4"/>
      <path d="M263 275l-6-10m6 10l6-14m74 15l-5-8m5 8l7-15m-337 34l-7-10m7 10l5-12" stroke="#488e70"/>
    </g></svg>`;
  let selected=1;
  const done=new Set(S.painting||[]);
  const swatches=colors.map((color,k)=>{
    const swatch=button(controls,k+1,()=>{selected=k+1;update()});
    swatch.style.backgroundColor=color;
    swatch.setAttribute('aria-label',(k+1)+' — '+names[k]);
    return swatch;
  });
  controls.classList.add('palette');
  const progress=document.createElement('span');
  footer.append(progress);
  function update(){
    swatches.forEach((s,k)=>{
      s.setAttribute('aria-pressed',selected===k+1);
      s.disabled=!regions.some(([n],j)=>n===k+1&&!done.has(j));
    });
    msg.textContent='Выбери цвет и нажми на участок с тем же номером.';
    progress.textContent=`Закрашено ${done.size} из ${regions.length}`;
    footer.style.setProperty('--amount',done.size/regions.length*100+'%');
  }
  function fill(zone,k,event){
    const [n,x,y]=regions[k],path=zone.firstElementChild;
    zone.lastElementChild.remove();
    zone.removeAttribute('tabindex');
    zone.removeAttribute('role');
    zone.removeAttribute('class');
    zone.onclick=zone.onkeydown=null;
    if(!event||matchMedia('(prefers-reduced-motion: reduce)').matches){
      path.setAttribute('fill',colors[n-1]);return;
    }
    const point=event.detail?new DOMPoint(event.clientX,event.clientY).matrixTransform(path.getScreenCTM().inverse()):{x,y};
    const b=path.getBBox();
    const radius=Math.hypot(Math.max(point.x-b.x,b.x+b.width-point.x),Math.max(point.y-b.y,b.y+b.height-point.y));
    zone.insertAdjacentHTML('beforeend',`<clipPath id="ink${k}"><path d="${regions[k][3]}"/></clipPath>
      <circle clip-path="url(#ink${k})" cx="${point.x}" cy="${point.y}" r="0" stroke="none" fill="${colors[n-1]}"/>
      <path d="${regions[k][3]}" fill="none"/>`);
    const ink=zone.querySelector('circle'),start=performance.now();
    function flow(now){
      const t=Math.max(0,Math.min(1,(now-start)/500));
      ink.setAttribute('r',radius*(1-(1-t)**2));
      if(t<1)requestAnimationFrame(flow);
      else{path.setAttribute('fill',colors[n-1]);zone.replaceChildren(path)}
    }
    requestAnimationFrame(flow);
  }
  board.querySelectorAll('.zone').forEach((zone,k)=>{
    const n=regions[k][0];
    if(done.has(k)){fill(zone,k);return}
    zone.onkeydown=e=>{
      if(e.key===' '||e.key==='Enter'){e.preventDefault();zone.onclick?.(e)}
    };
    zone.onclick=e=>{
      if(n!==selected){msg.textContent=`Здесь нужен ${names[n-1]} цвет под номером ${n}.`;sfx.miss();return}
      fill(zone,k,e);
      done.add(k);
      S.painting=done.size===regions.length?[]:[...done];
      save();
      sfx.rep(done.size%10);
      if(done.size===regions.length){
        footer.style.removeProperty('--amount');
        controls.remove();
        finish('Экскаватор готов! Поехали откапывать улики.');
      }else{
        if(!regions.some(([v],j)=>v===selected&&!done.has(j)))selected=regions.find((_,j)=>!done.has(j))[0];
        update();
      }
    };
  });
  selected=regions.find((_,j)=>!done.has(j))[0];
  update();
}
function partyIcon(id){
  const art=[
    `<rect x="7" y="13" width="50" height="43" rx="8" fill="#c45967"/>
     <rect x="6" y="8" width="52" height="12" rx="5" fill="#ffcc78"/>
     <path d="M22 46Q11 26 45 26Q47 52 22 46Z" fill="#9decaa"/>
     <path d="M20 49L37 34" fill="none"/>`,
    `<path d="M8 16V40C8 62 47 60 47 39S21 21 21 36S55 49 55 21" fill="none" stroke-width="10"/>
     <path d="M8 16V40C8 62 47 60 47 39S21 21 21 36S55 49 55 21" fill="none" stroke="#f488a7" stroke-width="5"/>
     <path d="M4 19V9H12V19Z M51 23L52 4H58L59 23Z" fill="#ffcb64"/>`,
    `<path d="M27 29H37V40Q60 57 42 60H22Q4 57 27 40Z" fill="#66dbd7"/>
     <path d="M32 13V36M18 18H46" stroke-width="5"/>
     <path d="M21 4H43L38 14H26Z" fill="#fa936b"/>
     <path d="M33 31Q56 28 54 46" fill="none"/>
     <path d="M22 51H42" stroke="#e6ffff"/>`
  ];
  return `<svg viewBox="0 0 64 64" aria-hidden="true" stroke="#392747" stroke-linecap="round" stroke-linejoin="round" stroke-width="3">${art[id]}</svg>`;
}
function invitation(){
  return `<svg viewBox="0 0 360 328" role="img" aria-label="Приглашение на кальян. Суббота, 17:00, Химки">
    <rect width="360" height="328" fill="#483464"/>
    <circle cx="180" cy="142" r="115" fill="#60447a"/>
    <path d="M0 195Q180 152 360 195V330H0Z" fill="#332443"/>
    <g fill="#ffda87"><path d="M62 43a31 31 0 1 0 39 40Q54 85 62 43"/>
    <path d="M284 38l4 14 14 4-14 4-4 14-4-14-14-4 14-4Z M99 97l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z M45 125l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/></g>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M174 51C205 35 133 32 186 12M191 48Q208 43 198 30" stroke="#d7bbff" stroke-width="5"/>
      <path d="M180 126C287 66 354 211 262 211C191 211 239 122 281 155Q294 166 306 145" stroke="#281e39" stroke-width="15"/>
      <path d="M180 126C287 66 354 211 262 211C191 211 239 122 281 155Q294 166 306 145" stroke="#ff95ac" stroke-width="8"/>
      <path d="M306 145L320 112" stroke="#ffcb64" stroke-width="9"/>
      <g stroke="#281e39" stroke-width="5">
        <path d="M169 82H191V151H169Z" fill="#ffc365"/>
        <path d="M151 56H209L193 82H167Z" fill="#ff956e"/>
        <path d="M139 84H221L212 94H148Z" fill="#ffd46a"/>
        <path d="M161 142H199V159Q247 212 206 217H154Q113 212 161 159Z" fill="#80dcd5"/>
        <path d="M147 185Q166 176 180 185T213 185" stroke="#d1ffff"/>
        <path d="M166 201q5-7 10 0m8 0q5-7 10 0" stroke-width="3"/>
      </g>
    </g>
    <g transform="translate(49 143) scale(1.36)">${partyIcon(0).replace('<svg ','<svg width="64" height="64" ')}</g>
    <g text-anchor="middle" font-family="Rubik, sans-serif" font-weight="800">
      <text x="180" y="266" font-size="30" fill="#ffdc82">Суббота · 17:00</text>
      <text x="180" y="302" font-size="24" fill="#a5efda">Химки</text>
    </g></svg>`;
}
function hauntedRoom({board,controls,footer,msg,button,h,S,save,finish,sfx,modal,closeModal,restart,reset}){
  const state=S.roomQuest??={};
  const items=['Табак','Шланг','Кальян'];
  const tools={torch:'🔦 Фонарик',magnet:'🧲 Магнит',key:'🗝 Ключ',winder:'⚙ Заводной ключ'};
  const clues={cat:'🐈 7',moon:'🌙 4',book:'📖 2',time:'🕒 03:00'};
  const view=board.closest('.break');
  view.classList.add('quest');
  board.classList.add('bedroom');
  controls.classList.add('tray');
  restart.onclick=()=>modal('<h3>Начать заново?</h3><p>Все находки в комнате вернутся на свои места.</p><div class="row"><button class="btn ghost">Назад</button><button class="btn">Заново</button></div>',sheet=>{
    const [no,yes]=sheet.querySelectorAll('button');
    no.onclick=closeModal;
    yes.onclick=()=>{closeModal();delete S.roomQuest;save();reset()};
  });
  const targets=items.map((name,i)=>{
    const chip=h(`<span>${partyIcon(i)} ${name}</span>`);
    controls.append(chip);
    return chip;
  });
  function render(text){
    msg.textContent=text;
    targets.forEach((chip,i)=>chip.classList.toggle('found',!!state[i]));
    board.classList.toggle('night',!!state.dark);
    footer.replaceChildren();
    button(footer,'🎒 Находки',bag);
    button(footer,'Подсказка',hint);
    if(items.every((_,i)=>state[i])){
      controls.remove();
      board.className='canvas gift';
      board.innerHTML=invitation();
      delete S.roomQuest;
      finish('Кать, после тяжёлой недели объявляется перекур!');
      const reply=h(`<div class="reply"><strong aria-live="polite">Принять приглашение?</strong>
        <div><button class="btn">Да!</button><button class="btn ghost">Нет</button></div></div>`);
      const venue=h('<a class="venue" href="https://myata-khimki.ru/" target="_blank" rel="noopener noreferrer">Мята Химки · Посмотреть место ↗</a>');
      board.after(venue,reply);
      const [yes,no]=reply.querySelectorAll('button');
      const line=reply.querySelector('strong');
      no.onclick=()=>{
        sfx.no();
        line.textContent='Ответ неправильный. Нажмите «ДА» 😉';
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
          line.animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}],{duration:160,iterations:2});
      };
      yes.onclick=()=>{
        sfx.fanfare();
        line.textContent='И ЭТО ПРАВИЛЬНЫЙ ОТВЕТ!';
        reply.classList.add('accepted');
        yes.parentElement.remove();
        msg.textContent='До встречи в субботу, Кать!';
        if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        const burst=h('<div class="burst" aria-hidden="true"></div>');
        view.append(burst);
        for(let i=0;i<80;i++){
          const bit=document.createElement('i');
          const side=i%2?1:-1;
          const distance=side*(8+Math.random()*84);
          const height=35+Math.random()*60;
          const twist=side*(120+Math.random()*600);
          if(i%7===0)bit.textContent=i%14?'🎉':'🎺';
          else bit.style.background=['#ffc94e','#fa7091','#92f8db','#ab8bff','#ffefb5'][i%5];
          bit.style.left=side>0?'0':'100%';
          burst.append(bit);
          bit.animate(Array.from({length:31},(_,j)=>{
            const t=j/30;
            return {transform:`translate(${distance*t}vw,${height*(4*t*t-4*t)+30*t*t}vh) rotate(${twist*t}deg)`,opacity:Math.min(1,(1-t)*5)};
          }),{duration:1600+Math.random()*1100,delay:Math.random()*600,fill:'both'});
        }
        setTimeout(()=>burst.remove(),3400);
      };
    }
  }
  function take(id,text){
    closeModal();
    state[id]=true;
    save();
    sfx.hero();
    render(text);
  }
  function panel(name,copy,make){
    modal(`<div class="map-head"><h3 style="flex:1">${name}</h3><button class="icon-btn" aria-label="Закрыть">✕</button></div>
      <div class="inspect"></div><p aria-live="polite">${copy}</p><div class="controls actions"></div>`,sheet=>{
      sheet.querySelector('button').onclick=closeModal;
      make?.(sheet.querySelector('.inspect'),sheet.querySelector('p'),sheet.querySelector('.actions'));
    });
  }
  function bag(){
    const list=Object.entries({...tools,...clues}).filter(([id])=>state[id]).map(([,label])=>label);
    panel('Находки',list.length?'Инструменты сработают там, где они нужны.':'Пока пусто. Загляни в ящики комода.',box=>{
      box.innerHTML=list.map(v=>`<span class="chip">${v}</span>`).join('');
    });
  }
  function hint(){
    const steps=[
      [!state.torch,'Верхний ящик комода выдвигается вниз.'],
      [!state.magnet,'Посвети фонариком в угол между кроватью и комодом. Проведи лучом по полу справа.'],
      [!state.key,'Загляни под кровать. Магнит притянет ключ, если провести им над ключом.'],
      [!state[2],'Ключ подходит к сундуку справа.'],
      [!state.time,'Оттяни ковёр вправо. Под ним кое-что написано.'],
      [!state.winder,'Поставь на часах время с записки. Часы и минуты меняются отдельно.'],
      [!state[1],'Маленькая шкатулка слева от лампы заводится ключом. Сделай три оборота.'],
      [!state.cat,'Сдвинь портрет кота вправо.'],
      [!state.moon,'Погаси лампу и посмотри на окно. Запотевшее стекло можно протереть.'],
      [!state.book,'Перелистай страницы книги в левом нижнем углу.'],
      [!state[0],'Нижний ящик ждёт три цифры. Сверь значки с находками в рюкзаке.']
    ];
    panel('Белуга подсказывает',steps.find(([need])=>need)[1]);
  }
  function spot(name,x,y,w,height,fn){
    const area=button(board,'',fn);
    area.className='spot';
    area.setAttribute('aria-label',name);
    Object.assign(area.style,{left:x+'%',top:y+'%',width:w+'%',height:height+'%'});
  }
  function crop(box,x,y,w,height){
    box.classList.add('closeup');
    box.style.aspectRatio=`${w}/${height*1.25}`;
    box.style.backgroundSize=10000/w+'% '+10000/height+'%';
    box.style.backgroundPosition=x/(100-w)*100+'% '+y/(100-height)*100+'%';
  }
  function track(el,move,end){
    el.onpointerdown=e=>{
      if(!e.isPrimary)return;
      const r=el.getBoundingClientRect();
      el.setPointerCapture(e.pointerId);
      const read=ev=>move((ev.clientX-r.left)/r.width,(ev.clientY-r.top)/r.height,(ev.clientX-e.clientX)/r.width,(ev.clientY-e.clientY)/r.height);
      el.onpointermove=read;
      el.onpointerup=ev=>{read(ev);el.onpointermove=null;end?.()};
      el.onpointercancel=()=>{el.onpointermove=null;end?.()};
      read(e);
    };
  }
  function slide(name,coords,axis,copy,hidden,onOpen){
    panel(name,copy,(box,p,actions)=>{
      box.classList.add('hideout');
      box.innerHTML=`<strong>${hidden}</strong><div></div>`;
      const cover=box.lastElementChild;
      crop(cover,...coords);
      box.style.aspectRatio=cover.style.aspectRatio;
      let opened=false,amount=0;
      function reveal(){
        if(opened)return;
        opened=true;
        cover.style.transform='translate'+axis+'(92%)';
        sfx.creak();
        onOpen(p,actions);
      }
      track(box,(_x,_y,dx,dy)=>{
        if(opened)return;
        amount=Math.max(0,Math.min(1,axis==='X'?dx:dy));
        cover.style.transform='translate'+axis+'('+amount*100+'%)';
        if(amount>.43)reveal();
      },()=>{if(!opened)cover.style.transform='none'});
      box.tabIndex=0;
      box.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')reveal()};
    });
  }
  spot('Верхний ящик',1,41,33,5.3,()=>{
    if(state.torch)return render('Верхний ящик пуст. Фонарик уже в рюкзаке.');
    slide('Верхний ящик',[3,41,30,6],'Y','Потяни за ручку вниз.','🔦',(p,a)=>{
      p.textContent='Работает! А что там в углу?';
      button(a,'Взять фонарик',()=>take('torch','Луч фонарика дрожит. Где тут самый тёмный угол?'));
    });
  });
  spot('Средний ящик',1,46.3,33,5.2,()=>slide('Средний ящик',[3,46,30,6],'Y','Потяни вниз. Что-то шуршит…','🐁',(p,a)=>{
    p.textContent='Мышка утащила клочок бумаги. На нём три рисунка: кот, луна и книга.';
    button(a,'Отпустить мышку',closeModal);
  }));
  spot('Нижний ящик',1,51.5,33,7,()=>{
    if(state[0])return render('Нижний ящик уже пуст.');
    panel('Кодовый замок','Нажимай на колёсики, чтобы сменить цифры.',(box,p,a)=>{
      const wheels=['🐈','🌙','📖'].map((sign,i)=>{
        const digit=button(box,`${sign}<br><b>0</b>`,()=>{digit.lastChild.textContent=(+digit.lastChild.textContent+1)%10;sfx.rep(i)});
        return digit;
      });
      const test=button(a,'Открыть',()=>{
        if(wheels.map(w=>w.lastChild.textContent).join('')!=='742'){sfx.no();p.textContent='Не щёлкнуло. Кот, луна, книга…';return}
        box.innerHTML=partyIcon(0);
        p.textContent='За двойным дном спрятана баночка табака.';
        test.remove();
        button(a,'Взять табак',()=>take(0,'Баночка табака у тебя.'));
      });
    });
  });
  spot('Портрет',4,7,26,21,()=>slide('Портрет кота',[4,7,26,24],'X','Сдвинь картину вправо.','🐈 7',(p,a)=>{
    p.textContent='За рамой кошачьи царапины складываются в цифру.';
    button(a,'Запомнить',()=>take('cat','Кот — 7. Записала в находки.'));
  }));
  spot('Лампа',20,28,12,13,()=>{
    state.dark=!state.dark;
    save();sfx.step();
    render(state.dark?'Свет погас. На стекле проступил странный след.':'Снова светло. Что там блестит на комоде?');
  });
  spot('Окно',36,7,29,33,()=>{
    if(!state.dark)return render('На стекле блики от лампы. Ничего не разобрать.');
    panel('Лунный свет','Протри запотевшее стекло пальцем.',(box,p,a)=>{
      crop(box,40,11,20,20);
      box.innerHTML='<strong>🌙 4</strong><canvas width="300" height="300"></canvas>';
      const canvas=box.lastChild,ctx=canvas.getContext('2d');
      ctx.fillStyle='#bab6d8f8';ctx.fillRect(0,0,300,300);
      ctx.globalCompositeOperation='destination-out';
      const wiped=new Set();
      track(canvas,(x,y)=>{
        if(x<0||y<0||x>1||y>1)return;
        ctx.beginPath();ctx.arc(x*300,y*300,38,0,Math.PI*2);ctx.fill();
        wiped.add(Math.floor(x*5)+5*Math.floor(y*5));
        if(wiped.size>=8&&canvas.isConnected){
          canvas.remove();p.textContent='Луна и четвёрка. Это часть шифра!';
          button(a,'Запомнить',()=>take('moon','Луна — 4. Записала в находки.'));
        }
      });
    });
  });
  spot('Книги',0,78,24,14,()=>panel('Дневник','Страницы пахнут пылью.',(box,p,a)=>{
    const pages=['Кот всю ночь скрёб обои за своим портретом…','Если погасить лампу, луна напишет на стекле свой секрет.','Под ковром осталась записка часовщика.','📖 2'];
    let page=0;
    box.classList.add('diary');
    box.textContent=pages[page];
    const next=button(a,'Перелистнуть',()=>{
      sfx.slide();
      box.textContent=pages[++page];
      box.animate([{transform:'rotateY(-65deg)'},{transform:'none'}],350);
      if(page===pages.length-1){next.remove();button(a,'Запомнить',()=>take('book','Книга — 2. Записала в находки.'))}
    });
  }));
  spot('Тёмный угол',34,42,15,17,()=>{
    if(state.magnet)return render('В углу только паутина.');
    if(!state.torch)return render('Здесь совсем темно. Нужен фонарик.');
    panel('Тёмный угол','Веди лучом по стенам и полу.',(box,p,a)=>{
      crop(box,33,42,18,17);
      box.innerHTML='<span class="hidden-object">🧲</span><div class="shade"></div>';
      const shade=box.lastChild;
      track(box,(x,y)=>{
        shade.style.background=`radial-gradient(circle at ${x*100}% ${y*100}%,transparent 4%,#ffe8a426 14%,#080510 29%)`;
        if(Math.hypot(x-.73,y-.76)<.16&&!a.children.length){
          p.textContent='Магнит на длинной нитке!';
          button(a,'Взять магнит',()=>take('magnet','Теперь можно достать что-нибудь металлическое из-под кровати.'));
        }
      });
    });
  });
  spot('Под кроватью',50,54,49,7,()=>{
    if(state.key)return render('Ключ уже у тебя. Под кроватью остались только пыль и носок.');
    panel('Под кроватью',state.magnet?'Подведи магнит к ключу.':'Ключ слишком далеко. Чем бы его подцепить?',(box,p,a)=>{
      crop(box,50,48,48,16);
      box.innerHTML='<span class="hidden-object">🗝️</span>';
      if(!state.magnet)return;
      const magnet=h('<span class="moving-magnet">🧲</span>');
      box.append(magnet);
      track(box,(x,y)=>{
        if(a.children.length)return;
        magnet.style.left=x*100+'%';magnet.style.top=y*100+'%';
        if(Math.hypot(x-.73,y-.76)<.17){
          sfx.hero();box.firstChild.style.transform='translate(-80%,-95%) rotate(35deg)';
          p.textContent='Есть контакт!';
          button(a,'Взять ключ',()=>take('key','На ключе выгравирован сундук.'));
        }
      });
    });
  });
  spot('Сундук',72,76,28,17,()=>{
    if(state[2])return render('Сундук пуст.');
    if(!state.key)return render('Большая замочная скважина. Где-то должен быть ключ.');
    slide('Сундук',[73,76,26,14],'X','Ключ подошёл. Сдвинь крышку вправо.',partyIcon(2),(p,a)=>{
      p.textContent='В бархатной обивке спрятан кальян.';
      button(a,'Взять кальян',()=>take(2,'Кальян найден!'));
    });
  });
  spot('Ковёр',9,63,82,13,()=>slide('Старый ковёр',[7,62,86,20],'X','Оттяни край ковра вправо.','03:00',(p,a)=>{
    p.textContent='«Верни стрелки к трём часам ночи».';
    button(a,'Запомнить время',()=>take('time','Три часа ровно. Кажется, на стене есть часы.'));
  }));
  spot('Часы',74,7,22,22,()=>{
    if(state.winder)return render('Часы снова идут.');
    panel('Часы с секретом','Найди время, когда откроется тайник.',(box,p,a)=>{
      let hour=11,minute=50;
      box.classList.add('dial');
      const draw=()=>box.innerHTML=`<svg viewBox="0 0 160 160" width="154">
       <circle cx="80" cy="80" r="76" fill="#ffdfa1" stroke="#996344" stroke-width="6"/>
       ${Array.from({length:12},(_,i)=>`<path d="M80 10V20" transform="rotate(${i*30} 80 80)" stroke="#492939" stroke-width="4"/>`).join('')}
       <path d="M80 80V43" transform="rotate(${hour*30+minute/2} 80 80)" stroke="#492939" stroke-width="8"/>
       <path d="M80 80V25" transform="rotate(${minute*6} 80 80)" stroke="#492939" stroke-width="4"/></svg>
       <b>${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}</b>`;
      draw();
      function tick(){
        sfx.rep(3);draw();
        if(hour===3&&minute===0){
          p.textContent='Открылся тайник с заводным ключом.';
          a.replaceChildren();
          button(a,'Взять заводной ключ',()=>take('winder','Что можно завести таким крошечным ключом?'));
        }
      }
      button(a,'+1 час',()=>{hour=hour%12+1;tick()});
      button(a,'+10 мин',()=>{minute=(minute+10)%60;tick()});
    });
  });
  spot('Шкатулка',3,35,10,6,()=>{
    if(state[1])return render('Музыка стихла.');
    if(!state.winder)return render('На крышке шкатулки нарисованы часы. Нужен заводной ключ.');
    panel('Шкатулка','Поверни ключ трижды.',(box,p,a)=>{
      crop(box,3,37,9,4);
      let turns=0;
      const wind=button(a,'Повернуть ключ',()=>{
        sfx.rep(++turns*2);p.textContent=`Оборотов: ${turns} из 3`;
        wind.animate([{transform:'rotate(-6deg)'},{transform:'none'}],240);
        if(turns===3){
          wind.remove();box.innerHTML=partyIcon(1);
          p.textContent='Под музыкальным механизмом лежит свёрнутый шланг.';
          button(a,'Взять шланг',()=>take(1,'Шланг найден!'));
        }
      });
    });
  });
  spot('Заяц',71,36,11,10,()=>panel('Плюшевый свидетель','Заяц шепчет: «Мышь прячет подсказки в среднем ящике. А я бы проверил ковёр…»',box=>crop(box,71,36,11,10)));
  spot('Подушка',82,39,16,8,()=>slide('Подушка',[81,39,16,8],'X','Подвинь подушку вправо.','🧦',(p)=>p.textContent='Один носок. Второй, кажется, под кроватью.'));
  spot('Одеяло',53,46,36,8,()=>render('На одеяле следы мыши. Они ведут под кровать.'));
  render('Осмотри комнату. Нажимай на предметы, чтобы найти три улики.');
}
