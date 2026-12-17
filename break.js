function mountBreaks(title,{app,h,S,save,showTitle,sfx,modal,closeModal}){
  const games=[
    ['Собери пазл','Ёжик и сонный котёнок','<img alt="" src="hedgehog.jpg">'],
    ['Раскрась экскаватор','Раскраска по номерам','🎨'],
    ['Три улики','Найди три предмета','🔎']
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
      <p>${['Кать, кусочек за кусочком — и всё на своих местах!','Все 11 участков раскрашены. Даже ковшик!','Ты нашла все три предмета среди 49. Суббота спасена!'][i]}</p></div>
      <div class="row"><button class="btn">Забрать медаль</button></div>`,sheet=>sheet.querySelector('button').onclick=closeModal);
  }
  games.forEach(([name,caption,icon],i)=>{
    const card=h(`<button class="${earned[i]?'cleared':'fresh'}"><span class="badge">${icon}</span><span>
      <b>${name}</b><small>${caption}</small></span><i>${earned[i]?'✓':'Новое'}</i></button>`);
    card.onclick=()=>openGame(i);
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
      const n=hard?4:3, photo=hard?'kitten':'hedgehog';
      ['Ёжик · 3×3','Котёнок · 4×4'].forEach((label,k)=>{
        button(controls,label,()=>openGame(0,!!k)).setAttribute('aria-pressed',!!k===hard);
      });
      const tiles=shuffle(Array.from({length:n*n},(_,k)=>k));
      if(tiles.every((v,k)=>v===k))tiles.reverse();
      let selected=-1,peek=false;
      board.classList.add('tiles');
      board.style.gridTemplateColumns='1fr '.repeat(n);
      const hint=button(footer,'Подсмотреть',()=>{
        peek=!peek;
        selected=-1;
        board.classList.toggle('peek',peek);
        hint.textContent=peek?'Вернуться к пазлу':'Подсмотреть';
        draw();
      });
      const cells=tiles.map((_,k)=>button(board,'',()=>{
        if(peek)return;
        if(selected<0)selected=k;
        else{
          [tiles[k],tiles[selected]]=[tiles[selected],tiles[k]];
          selected=-1;
          sfx.slide();
        }
        draw();
      }));
      function draw(){
        const count=tiles.filter((v,k)=>v===k).length,done=count===tiles.length;
        msg.textContent=peek?'Вот что получится':`Выбери два кусочка, чтобы поменять их местами. На месте ${count} из ${tiles.length}`;
        cells.forEach((cell,k)=>{
          const v=peek?k:tiles[k];
          cell.style.background=`url(${photo}.jpg) ${v%n*100/(n-1)}% ${Math.floor(v/n)*100/(n-1)}% / ${n*100}% ${n*100}%`;
          cell.setAttribute('aria-label',`Фрагмент ${v+1}, место ${k+1}`);
          cell.setAttribute('aria-pressed',k===selected);
          cell.classList.toggle('right',v===k);
          cell.disabled=done||peek;
        });
        if(done){
          board.classList.add('done');
          finish(hard?'Тс-с… Ты собрала котёнка и даже не разбудила.':'Это я, когда вижу твоё сообщение.',photo);
        }
      }
      draw();
    }else if(i===1){
      paint(board,controls,msg,footer,button,finish,sfx);
    }else{
      const items=['tin','hose','hookah'],names=['Табак','Шланг','Кальян'];
      controls.classList.add('tray');
      const labels=items.map((icon,k)=>{
        const tag=h(`<span>${partyIcon(k)} ${names[k]}</span>`);
        controls.append(tag);
        return tag;
      });
      msg.textContent='У Белуги есть планы. Найди три предмета и узнаешь какие.';
      const objects=shuffle([...items,...'🎧🍏🧵🍪🫖🎷🍓🧁🍎🍄🍵🍩🍍🥛🍉🎸🍒🍌🍰🧀🍇🪀🍬🍑🥯🍅🥑🍳🍫🍮🎺🍕🥥🥨🧃🍿🥕🍙🫐🥪🥭🥜🥧🧇🍦🍭']);
      board.classList.add('picnic');
      let found=0;
      objects.forEach((icon,k)=>{
        const id=items.indexOf(icon);
        const item=button(board,id<0?icon:partyIcon(id),()=>{
          if(id<0){sfx.miss();item.animate?.([{scale:1},{scale:.8},{scale:1}],220);return}
          item.disabled=true;
          labels[id].className='found';
          labels[id].textContent='✓ '+names[id];
          sfx.rep(++found*2);
          msg.textContent=found===1?'Есть первая находка! Осталось две.':'Осталась одна улика!';
          if(found===3){
            controls.remove();
            board.className='canvas gift';
            board.innerHTML=invitation();
            finish('Кать, после тяжёлой недели объявляется перекур. Составишь мне компанию?');
          }
        });
        if(id>=0)item.setAttribute('aria-label',names[id]);
        item.style.left=(k%7*100/7+Math.random()*1.6-.7)+'%';
        item.style.top=(Math.floor(k/7)*100/7+Math.random()*1.6-.7)+'%';
        item.style.transform='rotate('+(Math.random()*36-18)+'deg)';
      });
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
function paint(board,controls,msg,footer,button,finish,sfx){
  const colors=['#ffc54c','#81dcf6','#ff8872','#a294cc','#92dc9c'];
  const names=['жёлтый','голубой','коралловый','сиреневый','зелёный'];
  const regions=[
    [5,171,319,'M-5 268 Q80 224 171 258 T365 243 V365 H-5Z'],
    [4,140,261,'M67 229H211a32 32 0 0 1 0 64H67a32 32 0 0 1 0-64Z'],
    [3,70,261,'M50 261a20 20 0 1 0 40 0a20 20 0 1 0-40 0'],
    [3,208,261,'M188 261a20 20 0 1 0 40 0a20 20 0 1 0-40 0'],
    [1,239,87,'M174 163L220 58Q231 36 249 54L270 75L240 103L212 178Z'],
    [1,281,131,'M270 75L326 199L293 214L240 103Z'],
    [4,299,230,'M326 199Q336 266 274 258L252 226L294 218L293 214Z'],
    [1,109,91,'M65 177L73 97Q75 75 97 75H155Q169 75 175 96L197 177Z'],
    [2,128,134,'M90 157L94 111H159L173 157Z'],
    [3,67,199,'M32 211V186Q32 171 47 171H104V222H44Q32 222 32 211Z'],
    [1,187,198,'M104 171H215Q229 171 229 186V210Q229 222 215 222H104Z']
  ];
  board.innerHTML=`<svg viewBox="0 0 360 360" xmlns="http://www.w3.org/2000/svg" stroke="#382d49" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <rect width="360" height="360" fill="#def4ff" stroke="none"/>
    <circle cx="47" cy="49" r="26" fill="#ffd46a"/>
    <path d="M12 80Q0 57 28 57Q42 29 62 55Q94 54 88 80Z M270 47Q265 24 288 26Q302 3 322 23Q351 19 350 47Z" fill="#fff" stroke="none"/>
    <path d="M42 173V135H58V173M82 220V238H190V220" fill="#756494"/>
    ${regions.map(([n,x,y,path],k)=>`<g class="zone" role="button" tabindex="0" aria-label="Область ${k+1}, цвет ${n}"><path fill="#fffdf5" d="${path}"/><text x="${x}" y="${y+6}">${n}</text></g>`).join('')}
    <g pointer-events="none">
      <path d="M106 134L119 121M106 146L113 139" stroke="white"/>
      <circle cx="239" cy="63" r="7" fill="#ff9072"/>
      <path d="M44 188V205M51 188V205M86 188V205M93 188V205M127 190V194M154 190V194M134 201Q141 210 148 201" fill="none"/>
      <path d="M30 314l-6-10m6 10l6-14m257 17l-5-8m5 8l7-15m-189 36l-7-10m7 10l5-12" stroke="#488e70"/>
      <path d="M268 225l7 10m5-13l7 10" stroke="#554565"/>
    </g></svg>`;
  let selected=1,count=0;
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
    swatches.forEach((s,k)=>s.setAttribute('aria-pressed',selected===k+1));
    msg.textContent='Выбери цвет и нажми на участок с тем же номером.';
    progress.textContent=`Закрашено ${count} из ${regions.length}`;
  }
  update();
  board.querySelectorAll('.zone').forEach((zone,k)=>{
    const n=regions[k][0];
    zone.onkeydown=e=>{
      if(e.key===' '||e.key==='Enter'){e.preventDefault();zone.onclick?.()}
    };
    zone.onclick=()=>{
      if(n!==selected){msg.textContent=`Здесь нужен ${names[n-1]} цвет под номером ${n}.`;sfx.miss();return}
      zone.firstElementChild.setAttribute('fill',colors[n-1]);
      zone.lastElementChild.remove();
      zone.removeAttribute('tabindex');
      zone.removeAttribute('role');
      zone.removeAttribute('class');
      zone.onclick=null;
      sfx.rep(count++);
      update();
      if(count===regions.length){
        controls.remove();
        finish('Экскаватор готов! Поехали откапывать улики.');
      }
    };
  });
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
