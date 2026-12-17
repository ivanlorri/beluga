function mountBreaks(title,{app,h,S,save,showTitle,sfx,modal,closeModal}){
  const games=[
    ['Собери пазл','Ёжик и сонный котёнок','<img alt="" src="hedgehog.jpg">'],
    ['Раскрась экскаватор','Раскраска по номерам','🎨'],
    ['Что на пикнике?','Найди три предмета','🧺']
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
      <p>${['Кать, кусочек за кусочком — и всё на своих местах!','Все 11 участков раскрашены. Даже ковшик!','Среди 49 предметов ты нашла всё для чая!'][i]}</p></div>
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
      const go=h(`<button class="btn">${next?'Теперь котёнок →':i===0?'К раскраске →':i===1?'На пикник →':'На главную'}</button>`);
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
      const items=['☕','🍯','🍋'],names=['Кружка','Мёд','Лимон'];
      controls.classList.add('tray');
      const labels=items.map((icon,k)=>{
        const tag=h(`<span>${icon} ${names[k]}</span>`);
        controls.append(tag);
        return tag;
      });
      msg.textContent='На пледе всё перемешалось. Найди три вещи для чаепития.';
      const objects=shuffle([...items,...'🍊🍏🍞🍪🫖🍐🍓🧁🍎🍄🍵🍩🍍🥛🍉🥐🍒🍌🍰🧀🍇🥝🍬🍑🥯🍅🥑🍳🍫🍮🥞🍕🥥🥨🧃🍿🥕🍙🫐🥪🥭🥜🥧🧇🍦🍭']);
      board.classList.add('picnic');
      let found=0;
      objects.forEach((icon,k)=>{
        const id=items.indexOf(icon);
        const item=button(board,icon,()=>{
          if(id<0){sfx.miss();item.animate?.([{scale:1},{scale:.8},{scale:1}],220);return}
          item.disabled=true;
          labels[id].className='found';
          labels[id].textContent='✓ '+names[id];
          sfx.rep(++found*2);
          msg.textContent=found===1?'Есть первая находка! Осталось две.':'Ещё одна вещь, и можно ставить чайник!';
          if(found===3){
            controls.remove();
            board.className='canvas gift';
            board.innerHTML=teaBear();
            finish('Кать, это тебе на перерыв. Мне нравится с тобой болтать ☕');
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
        finish('Экскаватор готов! Поехали откапывать вкусняшки.');
      }
    };
  });
}
function teaBear(){
  return `<svg viewBox="0 0 360 330" role="img" aria-label="Мишка с чашкой лимонного чая с мёдом" stroke="#512e40" stroke-width="5" stroke-linecap="round">
    <rect width="360" height="330" fill="#ffdfb4" stroke="none"/>
    <circle cx="180" cy="170" r="145" stroke="none" fill="#fff3cd"/>
    <path fill="#c98860" d="M82 340V240Q180 123 278 240V340"/>
    ${[90,270].map(x=>`<circle cx="${x}" cy="87" r="40" fill="#c98860"/><circle cx="${x}" cy="87" r="22" fill="#ffb399" stroke="none"/>`).join('')}
    <rect x="69" y="46" width="222" height="175" rx="90" fill="#d99665"/>
    <ellipse cx="180" cy="163" rx="49" ry="38" fill="#ffe2b7" stroke="none"/>
    <path d="M108 132q10-15 20 0m104 0q10-15 20 0M168 163q12 16 24 0" fill="none"/>
    <ellipse cx="180" cy="145" rx="11" ry="7" fill="#512e40"/>
    <path d="M101 152h13m132 0h13" stroke="#ffab98" stroke-width="13"/>
    <path d="M240 229C311 191 310 280 243 272" fill="none" stroke-width="13"/>
    <path d="M105 214H255Q255 308 195 308H165Q105 308 105 214Z" fill="#8fe0ce"/>
    <ellipse cx="180" cy="214" rx="75" ry="15" fill="#bc652e"/>
    <circle cx="222" cy="207" r="25" fill="#ffdc50" stroke="#fff1ab"/>
    <path d="M222 184v46m-23-23h46m-39-16 32 32m-32 0 32-32" stroke="#fff7cd" stroke-width="3"/>
    <path d="M122 220q17 0 17 20a8 8 0 0 0 16 0q0-16 14-15" stroke="#ffbb34" stroke-width="9" fill="none"/>
    <path d="M148 204q-15-9 0-22t0-22m27 48q-12-9 0-19" fill="none" stroke="white"/>
    <g fill="#e1a271"><ellipse cx="100" cy="258" rx="33" ry="30"/><ellipse cx="260" cy="258" rx="33" ry="30"/></g>
    <path d="M180 285c-39-24-11-40 0-24 11-16 39 0 0 24" fill="#ff766e" stroke="none"/>
    <path d="M39 164v22m-11-11h22m272-42v20m-10-10h20M176 14v16m-8-8h16" stroke="#f59d44"/>
  </svg>`;
}
