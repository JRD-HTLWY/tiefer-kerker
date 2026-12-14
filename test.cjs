const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm");
const scripts=fs.readFileSync("index.html","utf8").split("<script>").slice(1).map(s=>new vm.Script(s.split("</script>")[0]));
for(const script of scripts.slice(0,4))script.runInThisContext();
let game=new TK.Game(TKLevels);
function walk(x,y,adjacent=false){
 const l=game.level,p=game.player,q=[[Math.floor(p.x),Math.floor(p.y),[]]],seen=new Set();
 while(q.length){
  const [a,b,path]=q.shift();
  if(seen.has(a+','+b))continue;
  seen.add(a+','+b);
  if(Math.abs(x-a)+Math.abs(y-b)===(adjacent?1:0)){
   for(const [u,v] of path){
    p.angle=Math.atan2(v,u);
    for(let i=0;i<10;i++)game.update(1/28,{forward:1});
    assert(!game.dead);
   }
   p.angle=Math.atan2(y-b,x-a);
   if(adjacent){assert(game.target());game.interact()}
   return
  }
  for(const [u,v] of [[1,0],[0,1],[0,-1],[-1,0]])if(!l.blocked(a+u+.5,b+v+.5))q.push([a+u,b+v,path.concat([[u,v]])])
 }
 throw Error('unreachable');
}
for(let i=0;i<7;i++){
 assert.equal(game.index,i);
 const l=game.level;
 const renderer=Object.create(TKRenderer.prototype);
 renderer.g={bindBuffer(){},bufferData(_,data){assert(data.every(Number.isFinite))}};
 renderer.buffers=[0,1];
 console.log(l.data.name,renderer.geometry(game,false)/3,renderer.geometry(game,true)/3);
 for(let gate of l.gates){
  const o=l.items.find(x=>x.id===gate.need)||l.props.find(x=>x.id==='cabinet');
  walk(Math.floor(o.x),Math.floor(o.y),o.id==='cabinet');
  assert(game.player.inventory.has(gate.need));
  walk(gate.x,gate.y,true);assert(gate.open);
 }
 if(i===6){
  walk(19,7);
  const e=l.enemies.find(e=>e.boss);
  for(let n=0;n<40&&e.hp;n++){
    const p=game.player;
    p.angle=Math.atan2(e.y-p.y,e.x-p.x);
    p.pitch=Math.atan2(game.head(e)-game.eye,TK.distance(e,p));
    game.shoot();
    for(let j=0;j<5;j++)game.update(.05);
  }
  assert(!e.hp);
 }
 walk(...l.data.exit,true)
}
assert(game.won);
game.start(1);walk(10,7);for(let i=0;i<400;i++)game.update(.05);assert(game.dead);
console.log("7/7 + gas death passed")

game.start(0);
const p=game.player,l=game.level,e=l.enemies[0];
game.shoot();
assert.equal(e.hp,2);
assert.equal(game.rounds,7);
game.shoot();assert.equal(game.rounds,7);
for(let i=0;i<8;i++)game.update(.05);
p.pitch=Math.atan2(game.head(e)-game.eye,TK.distance(e,p));
game.shoot();
assert.equal(e.hp,0);assert(game.critical);
game.reload();for(let i=0;i<27;i++)game.update(.05);
assert.equal(game.rounds,8);assert.equal(game.reserve,22);
p.pitch=0;
const behind=l.enemies[1];behind.x=12.5;behind.y=7.5;
game.shoot();assert.equal(behind.hp,3);
game.tapes=0;
for(const i of [0,2,4]){
 game.start(i);const tape=game.level.loot.find(o=>o.tape);
 assert(tape&&!game.level.blocked(tape.x,tape.y));
 Object.assign(game.player,{x:tape.x,y:tape.y});game.update(.04);
}
assert.equal(game.tapes,7);
console.log("Head, body, cooldown, reload, cover and all tapes passed");
