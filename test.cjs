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
 walk(...l.data.exit,true)
}
assert(game.won);
game.start(1);walk(10,7);for(let i=0;i<400;i++)game.update(.05);assert(game.dead);
console.log("7/7 + gas death passed")
