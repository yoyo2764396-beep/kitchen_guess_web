const express = require('express');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

const ROUND_SECONDS = 180;
const BETWEEN_ROUNDS_SECONDS = 10;

const TOPICS = [
  '漢堡','披薩','蛋糕','熱狗','壽司','拉麵','炸雞','薯條','鬆餅','冰淇淋',
  '布丁','章魚燒','便當','火鍋','可頌','甜甜圈','御飯糰','珍珠奶茶','杯子蛋糕','三明治',
  '蚵仔煎','滷肉飯','牛肉麵','小籠包','肉圓','鹽酥雞','蔥油餅','雞排','豆花','芒果冰',
  '咖哩飯','義大利麵','玉米濃湯','沙拉','烤肉串','煎餃','月餅','湯圓','泡芙','馬卡龍',
  '貝果','蛋塔','麻糬','壽喜燒','大阪燒','韓式炸雞','起司鍋','烤地瓜','茶碗蒸','蛋包飯',
  '墨西哥捲餅','塔可','潛艇堡','蘋果派','巧克力鍋','草莓蛋糕','烤布蕾','奶油玉米','烤魚','海鮮丼'
];

const INGREDIENTS = [
  {id:'tomato', name:'番茄', icon:'🍅'}, {id:'egg', name:'雞蛋', icon:'🥚'}, {id:'milk', name:'牛奶', icon:'🥛'}, {id:'carrot', name:'紅蘿蔔', icon:'🥕'},
  {id:'grape', name:'葡萄', icon:'🍇'}, {id:'cheese', name:'起司', icon:'🧀'}, {id:'bread', name:'吐司', icon:'🍞'}, {id:'apple', name:'蘋果', icon:'🍎'},
  {id:'banana', name:'香蕉', icon:'🍌'}, {id:'onion', name:'洋蔥', icon:'🧅'}, {id:'potato', name:'馬鈴薯', icon:'🥔'}, {id:'mushroom', name:'蘑菇', icon:'🍄'},
  {id:'sausage', name:'香腸', icon:'🌭'}, {id:'lettuce', name:'生菜', icon:'🥬'}, {id:'strawberry', name:'草莓', icon:'🍓'}, {id:'chocolate', name:'巧克力', icon:'🍫'},
  {id:'salmon', name:'鮭魚', icon:'🐟'}, {id:'shrimp', name:'蝦子', icon:'🍤'}, {id:'riceball', name:'飯糰', icon:'🍙'}, {id:'corn', name:'玉米', icon:'🌽'},
  {id:'meat', name:'肉排', icon:'🥩'}, {id:'bacon', name:'培根', icon:'🥓'}, {id:'chicken', name:'雞腿', icon:'🍗'}, {id:'rice', name:'白飯', icon:'🍚'},
  {id:'noodle', name:'麵條', icon:'🍜'}, {id:'fishcake', name:'魚板', icon:'🍥'}, {id:'dumpling', name:'水餃', icon:'🥟'}, {id:'avocado', name:'酪梨', icon:'🥑'},
  {id:'cucumber', name:'小黃瓜', icon:'🥒'}, {id:'pepper', name:'辣椒', icon:'🌶️'}, {id:'garlic', name:'大蒜', icon:'🧄'}, {id:'peanut', name:'花生', icon:'🥜'},
  {id:'honey', name:'蜂蜜', icon:'🍯'}, {id:'butter', name:'奶油', icon:'🧈'}, {id:'pancake', name:'鬆餅片', icon:'🥞'}, {id:'waffle', name:'格子鬆餅', icon:'🧇'},
  {id:'ice', name:'冰塊', icon:'🧊'}, {id:'tea', name:'茶', icon:'🍵'}, {id:'coffee', name:'咖啡', icon:'☕'}, {id:'boba', name:'珍珠', icon:'⚫'},
  {id:'orange', name:'橘子', icon:'🍊'}, {id:'lemon', name:'檸檬', icon:'🍋'}, {id:'watermelon', name:'西瓜', icon:'🍉'}, {id:'pineapple', name:'鳳梨', icon:'🍍'},
  {id:'kiwi', name:'奇異果', icon:'🥝'}, {id:'blueberry', name:'藍莓', icon:'🫐'}, {id:'beans', name:'紅豆', icon:'🫘'}, {id:'tofu', name:'豆腐', icon:'◻️'},
  {id:'seaweed', name:'海苔', icon:'🟩'}, {id:'crab', name:'螃蟹', icon:'🦀'}, {id:'octopus', name:'章魚', icon:'🐙'}, {id:'squid', name:'魷魚', icon:'🦑'},
  {id:'croissant', name:'可頌', icon:'🥐'}, {id:'bagel', name:'貝果', icon:'🥯'}, {id:'pretzel', name:'蝴蝶餅', icon:'🥨'}, {id:'donut', name:'甜甜圈', icon:'🍩'},
  {id:'cookie', name:'餅乾', icon:'🍪'}, {id:'cake', name:'蛋糕片', icon:'🍰'}, {id:'cupcake', name:'杯子蛋糕', icon:'🧁'}, {id:'candy', name:'糖果', icon:'🍬'}
];

const rooms = new Map();

function code() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i=0;i<4;i++) s += chars[Math.floor(Math.random()*chars.length)];
  return rooms.has(s) ? code() : s;
}
function roomPublic(room) {
  return {
    code: room.code, hostId: room.hostId, phase: room.phase, chefId: room.chefId,
    chefName: room.players.find(p=>p.id===room.chefId)?.name || '', roundIndex: room.roundIndex,
    totalRounds: room.players.length, timer: room.timer, canvasItems: room.canvasItems,
    guesses: room.guesses, winners: room.winners, roundResult: room.roundResult,
    players: room.players.map(p => ({id:p.id, name:p.name, score:p.score, isHost:p.id===room.hostId, isChef:p.id===room.chefId, hasGuessed:!!room.guessed[p.id]}))
  };
}
function privateState(room, socketId) {
  const base = roomPublic(room);
  if (socketId === room.chefId && (room.phase === 'playing' || room.phase === 'result')) {
    base.secret = { topic: room.topic, ingredients: room.ingredients };
  }
  if (room.phase === 'result' || room.phase === 'ended') {
    base.reveal = { topic: room.topic, ingredients: room.ingredients };
  }
  return base;
}
function emitRoom(room) {
  for (const p of room.players) io.to(p.id).emit('state', privateState(room, p.id));
}
function pickN(arr, n) {
  const copy = [...arr]; const out = [];
  while (out.length < n && copy.length) out.push(copy.splice(Math.floor(Math.random()*copy.length),1)[0]);
  return out;
}
function startRound(room) {
  if (room.players.length < 2) return;
  if (room.roundIndex >= room.players.length) {
    room.phase = 'ended'; room.chefId = null; room.timer = 0; room.roundResult = null; emitRoom(room); return;
  }
  room.phase = 'playing';
  room.chefId = room.players[room.roundIndex].id;
  room.topic = TOPICS[Math.floor(Math.random()*TOPICS.length)];
  room.ingredients = pickN(INGREDIENTS, 4);
  room.canvasItems = [];
  room.guesses = [];
  room.winners = [];
  room.guessed = {};
  room.roundResult = null;
  room.timer = ROUND_SECONDS;
  clearInterval(room.interval);
  room.interval = setInterval(() => tick(room), 1000);
  emitRoom(room);
}
function tick(room) {
  if (room.phase !== 'playing') return;
  room.timer -= 1;
  const guessers = room.players.filter(p => p.id !== room.chefId);
  if (room.timer <= 0 || (guessers.length > 0 && room.winners.length >= guessers.length)) endRound(room);
  else emitRoom(room);
}
function endRound(room) {
  if (room.phase !== 'playing') return;
  room.phase = 'result'; room.timer = BETWEEN_ROUNDS_SECONDS;
  clearInterval(room.interval);
  const chef = room.players.find(p=>p.id===room.chefId);
  const guessers = room.players.filter(p=>p.id!==room.chefId);
  const correctCount = room.winners.length;
  if (chef) {
    chef.score += correctCount * 50;
    if (correctCount === guessers.length && guessers.length > 0) chef.score += 100;
  }
  room.roundResult = {
    topic: room.topic,
    correctCount,
    chefBonus: correctCount * 50 + ((correctCount === guessers.length && guessers.length > 0) ? 100 : 0),
    correctNames: room.winners.map(w=>w.name),
    wrongNames: guessers.filter(p=>!room.winners.some(w=>w.id===p.id)).map(p=>p.name)
  };
  emitRoom(room);
  room.interval = setInterval(() => {
    room.timer -= 1;
    if (room.timer <= 0) {
      clearInterval(room.interval);
      room.roundIndex += 1;
      startRound(room);
    } else emitRoom(room);
  }, 1000);
}
function normalize(s) { return String(s||'').trim().toLowerCase().replace(/[！!？?。,.，、\s]/g,''); }

io.on('connection', socket => {
  socket.on('createRoom', ({name}, cb) => {
    const c = code();
    const room = { code:c, hostId:socket.id, players:[{id:socket.id, name:String(name||'玩家').slice(0,12), score:0}], phase:'lobby', chefId:null, roundIndex:0, timer:0, topic:'', ingredients:[], canvasItems:[], guesses:[], winners:[], guessed:{}, roundResult:null, interval:null };
    rooms.set(c, room); socket.join(c); socket.data.roomCode = c; cb?.({ok:true, code:c}); emitRoom(room);
  });
  socket.on('joinRoom', ({name, code:roomCode}, cb) => {
    const c = String(roomCode||'').toUpperCase().trim(); const room = rooms.get(c);
    if (!room) return cb?.({ok:false, error:'找不到房間'});
    if (room.phase !== 'lobby') return cb?.({ok:false, error:'遊戲已開始'});
    if (room.players.length >= 8) return cb?.({ok:false, error:'房間已滿'});
    room.players.push({id:socket.id, name:String(name||'玩家').slice(0,12), score:0});
    socket.join(c); socket.data.roomCode = c; cb?.({ok:true, code:c}); emitRoom(room);
  });
  socket.on('startGame', () => {
    const room = rooms.get(socket.data.roomCode); if (!room || room.hostId !== socket.id || room.players.length < 2) return;
    room.players.forEach(p=>p.score=0); room.roundIndex = 0; startRound(room);
  });
  socket.on('addItem', ({ingredientId}) => {
    const room = rooms.get(socket.data.roomCode); if (!room || room.phase !== 'playing' || socket.id !== room.chefId) return;
    const ing = room.ingredients.find(i=>i.id===ingredientId); if (!ing) return;
    room.canvasItems.push({ id: 'item_'+Date.now()+'_'+Math.random().toString(16).slice(2), ingredientId: ing.id, name: ing.name, icon: ing.icon, x: 360+Math.random()*120, y: 260+Math.random()*80, scale:1, rotation:0, z: room.canvasItems.length+1 });
    emitRoom(room);
  });
  socket.on('updateItem', ({id, x, y, scale, rotation}) => {
    const room = rooms.get(socket.data.roomCode); if (!room || room.phase !== 'playing' || socket.id !== room.chefId) return;
    const item = room.canvasItems.find(i=>i.id===id); if (!item) return;
    if (typeof x === 'number') item.x = Math.max(0, Math.min(900, x));
    if (typeof y === 'number') item.y = Math.max(0, Math.min(620, y));
    if (typeof scale === 'number') item.scale = Math.max(.35, Math.min(3.2, scale));
    if (typeof rotation === 'number') item.rotation = rotation % 360;
    item.z = Math.max(...room.canvasItems.map(i=>i.z||1), 1) + 1;
    emitRoom(room);
  });
  socket.on('guess', ({text}) => {
    const room = rooms.get(socket.data.roomCode); if (!room || room.phase !== 'playing' || socket.id === room.chefId) return;
    const player = room.players.find(p=>p.id===socket.id); if (!player) return;
    const raw = String(text||'').slice(0,40).trim(); if (!raw) return;
    if (room.guessed[socket.id]) return;
    const correct = normalize(raw) === normalize(room.topic);
    const entry = { id:socket.id, name:player.name, text:raw, correct, time:Date.now() };
    room.guesses.push(entry);
    if (correct) {
      room.guessed[socket.id] = true;
      const rank = room.winners.length;
      const pts = rank===0 ? 100 : rank===1 ? 80 : rank===2 ? 60 : 50;
      player.score += pts;
      room.winners.push({id:socket.id, name:player.name, points:pts});
    }
    emitRoom(room);
  });
  socket.on('nextRoundNow', () => {
    const room = rooms.get(socket.data.roomCode); if (!room || room.hostId !== socket.id || room.phase !== 'result') return;
    clearInterval(room.interval); room.roundIndex += 1; startRound(room);
  });
  socket.on('backToLobby', () => {
    const room = rooms.get(socket.data.roomCode); if (!room || room.hostId !== socket.id) return;
    clearInterval(room.interval); room.phase='lobby'; room.chefId=null; room.roundIndex=0; room.timer=0; room.canvasItems=[]; room.guesses=[]; room.winners=[]; room.guessed={}; room.roundResult=null; emitRoom(room);
  });
  socket.on('disconnect', () => {
    const c = socket.data.roomCode; if (!c) return;
    const room = rooms.get(c); if (!room) return;
    room.players = room.players.filter(p=>p.id!==socket.id);
    if (!room.players.length) { clearInterval(room.interval); rooms.delete(c); return; }
    if (room.hostId === socket.id) room.hostId = room.players[0].id;
    if (room.chefId === socket.id) { clearInterval(room.interval); room.phase='lobby'; room.chefId=null; room.roundIndex=0; room.canvasItems=[]; room.guesses=[]; room.winners=[]; room.guessed={}; room.roundResult=null; }
    emitRoom(room);
  });
});

server.listen(PORT, () => console.log(`Kitchen Guess server running on port ${PORT}`));
