const socket = io();
let state = null;
let myId = null;
let selectedId = null;
let drag = null;

const $ = (id) => document.getElementById(id);
const screens = ['menu','how','lobby','game','result','ended'];
function show(id){ screens.forEach(s => $(s).classList.toggle('active', s===id)); }
function nameVal(){ return $('nameInput').value.trim() || localStorage.getItem('kg_name') || '玩家'; }
function saveName(){ localStorage.setItem('kg_name', nameVal()); }
function fmt(sec){ sec=Math.max(0,sec||0); const m=String(Math.floor(sec/60)).padStart(2,'0'); const s=String(sec%60).padStart(2,'0'); return `${m}:${s}`; }
function escapeHtml(s){ return String(s).replace(/[&<>'"]/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;' }[c])); }
function foodImg(id, label){ return `<img class="food-img" src="/assets/food/${id}.svg" alt="${escapeHtml(label||id)}" draggable="false">`; }
function shareText(){ return `${location.origin}  房號：${state?.code||''}`; }

$('nameInput').value = localStorage.getItem('kg_name') || '';
$('howBtn').onclick = () => show('how');
$('backMenuBtn').onclick = () => show('menu');
$('createBtn').onclick = () => { saveName(); socket.emit('createRoom', {name:nameVal()}, res => { if(!res.ok) $('menuMsg').textContent=res.error; }); };
$('joinBtn').onclick = () => { saveName(); const code=$('codeInput').value.trim().toUpperCase(); if(!code) return $('menuMsg').textContent='請輸入房號'; socket.emit('joinRoom', {name:nameVal(), code}, res => { if(!res.ok) $('menuMsg').textContent=res.error; }); };
$('startBtn').onclick = () => socket.emit('startGame');
$('copyBtn').onclick = async () => { if(!state) return; try{ await navigator.clipboard.writeText(shareText()); $('copyBtn').textContent='已複製'; setTimeout(()=>$('copyBtn').textContent='複製房號',900); }catch(e){} };
$('guessBtn').onclick = sendGuess;
$('guessInput').addEventListener('keydown', e=>{ if(e.key==='Enter') sendGuess(); });
$('nextRoundBtn').onclick = () => socket.emit('nextRoundNow');
$('backLobbyBtn').onclick = () => socket.emit('backToLobby');

document.addEventListener('keydown', e => {
  if (!state || state.phase !== 'playing' || state.chefId !== myId || !selectedId) return;
  const item = state.canvasItems.find(i=>i.id===selectedId); if(!item) return;
  if (e.key.toLowerCase()==='q') socket.emit('updateItem',{id:item.id, rotation:(item.rotation||0)-12});
  if (e.key.toLowerCase()==='e') socket.emit('updateItem',{id:item.id, rotation:(item.rotation||0)+12});
});

function sendGuess(){
  const input = $('guessInput'); const text = input.value.trim();
  if(!text) return;
  socket.emit('guess', {text});
  input.value = '';
}

socket.on('connect', () => { myId = socket.id; });
socket.on('state', s => { state = s; render(); });

function render(){
  if(!state) return;
  if(state.phase === 'lobby') renderLobby();
  if(state.phase === 'playing') renderGame();
  if(state.phase === 'result') renderResult();
  if(state.phase === 'ended') renderEnded();
}
function renderLobby(){
  show('lobby');
  $('roomCode').textContent = state.code;
  $('playersList').innerHTML = state.players.map(p=>`<div class="player-card"><span>👤 ${escapeHtml(p.name)}</span><span>${p.isHost?'<b class="badge">房主</b>':''}</span></div>`).join('');
  const isHost = state.hostId === myId;
  $('startBtn').style.display = isHost ? 'inline-block' : 'none';
  $('startBtn').disabled = state.players.length < 2;
  $('lobbyHint').textContent = isHost ? (state.players.length < 2 ? '至少 2 人才能開始。' : '可以開始遊戲了。') : '等待房主開始遊戲。';
}
function renderGame(){
  show('game');
  const isChef = state.chefId === myId;
  $('roomMini').textContent = `房間 ${state.code}`;
  $('roundInfo').textContent = `第 ${state.roundIndex+1}/${state.totalRounds} 回合｜主廚：${state.chefName}`;
  $('timer').textContent = fmt(state.timer);
  $('chefBanner').innerHTML = isChef ? `你是主廚！目標料理：<span class="answer">${escapeHtml(state.secret?.topic||'')}</span>` : `主廚正在用奇怪食材做菜：${escapeHtml(state.chefName)}`;
  $('secretBox').innerHTML = isChef ? `<div>🎯 題目：${escapeHtml(state.secret?.topic||'')}</div><div>點食材可以無限生成。</div>` : '<div>你不是主廚，看不到題目和食材。</div>';
  $('ingredientList').innerHTML = (state.secret?.ingredients || []).map(i=>`<div class="ingredient" data-id="${i.id}">${foodImg(i.id, i.name)}<span>${escapeHtml(i.name)}</span></div>`).join('') || '<div class="ingredient locked">等待主廚製作...</div>';
  document.querySelectorAll('.ingredient[data-id]').forEach(el => el.onclick = () => { if(isChef) socket.emit('addItem', {ingredientId: el.dataset.id}); });
  renderCounter(isChef);
  renderChat();
  renderScores();
  const me = state.players.find(p=>p.id===myId);
  $('guessInput').disabled = isChef || me?.hasGuessed;
  $('guessBtn').disabled = isChef || me?.hasGuessed;
  $('guessInput').placeholder = isChef ? '主廚不能猜題' : (me?.hasGuessed ? '你已經猜中了' : '製作途中就可以猜...');
}
function renderCounter(isChef){
  const counter = $('counter');
  counter.innerHTML = '';
  state.canvasItems.forEach(item => {
    const el = document.createElement('div');
    el.className = 'food-item';
    el.innerHTML = foodImg(item.ingredientId || item.id, item.name);
    el.title = item.name;
    el.style.transform = `translate(${item.x}px, ${item.y}px) scale(${item.scale}) rotate(${item.rotation}deg)`;
    el.style.zIndex = item.z || 1;
    el.dataset.id = item.id;
    if (item.id === selectedId) el.style.outline = '4px solid rgba(255,255,255,.85)';
    if (isChef) attachItemEvents(el, item);
    counter.appendChild(el);
  });
}
function attachItemEvents(el, item){
  el.addEventListener('pointerdown', e => {
    selectedId = item.id;
    const rect = $('counter').getBoundingClientRect();
    drag = {id:item.id, dx:e.clientX - rect.left - item.x, dy:e.clientY - rect.top - item.y};
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => {
    if(!drag || drag.id !== item.id) return;
    const rect = $('counter').getBoundingClientRect();
    socket.emit('updateItem', {id:item.id, x:e.clientX-rect.left-drag.dx, y:e.clientY-rect.top-drag.dy});
  });
  el.addEventListener('pointerup', () => drag = null);
  el.addEventListener('wheel', e => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    socket.emit('updateItem', {id:item.id, scale:(item.scale||1)+delta});
  }, {passive:false});
}
function renderChat(){
  $('guessLog').innerHTML = (state.guesses || []).slice(-80).map(g=>`<div class="guess-msg ${g.correct?'correct':''}"><b>${escapeHtml(g.name)}</b>：${g.correct?'🎉 猜中了！':escapeHtml(g.text)}</div>`).join('') || '<div class="guess-msg">還沒有人猜，快來亂猜。</div>';
  $('guessLog').scrollTop = $('guessLog').scrollHeight;
}
function renderScores(){
  const sorted = [...state.players].sort((a,b)=>b.score-a.score);
  $('scoreBoard').innerHTML = '<b>排行榜</b>' + sorted.map((p,i)=>`<div class="score-line"><span>${i+1}. ${escapeHtml(p.name)} ${p.isChef?'🍳':''}</span><span>${p.score}</span></div>`).join('');
}
function renderResult(){
  show('result');
  const r = state.roundResult || {};
  $('resultContent').innerHTML = `
    <div class="answer-big">答案：${escapeHtml(r.topic || state.reveal?.topic || '')}</div>
    <p>主廚分數：+${r.chefBonus || 0}</p>
    <div class="result-grid">
      <div class="result-box"><h3>✔ 猜中</h3>${(r.correctNames||[]).map(n=>`<div>${escapeHtml(n)}</div>`).join('') || '<div>沒有人猜中</div>'}</div>
      <div class="result-box"><h3>✖ 未猜中</h3>${(r.wrongNames||[]).map(n=>`<div>${escapeHtml(n)}</div>`).join('') || '<div>沒有</div>'}</div>
    </div>
    <div style="margin-top:18px">${scoreListHtml()}</div>
    <p>自動進入下一回合：${fmt(state.timer)}</p>`;
  $('nextRoundBtn').style.display = state.hostId === myId ? 'inline-block' : 'none';
}
function scoreListHtml(){
  return [...state.players].sort((a,b)=>b.score-a.score).map((p,i)=>`<div class="final-row"><span>${i===0?'🏆':i===1?'🥈':i===2?'🥉':'🍽️'} ${escapeHtml(p.name)}</span><span>${p.score}</span></div>`).join('');
}
function renderEnded(){
  show('ended');
  $('finalBoard').innerHTML = scoreListHtml();
  $('backLobbyBtn').style.display = state.hostId === myId ? 'inline-block' : 'none';
}
