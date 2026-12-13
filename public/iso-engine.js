/* Herdr isometric office engine. Global API: window.IsoSpace = { create(canvas, options) }. */
"use strict";
(function(){"use strict";var TW=56,TH=28,HW=28,HH=14;var BASE=18;var TAU=Math.PI*2;var BG="#070a10";var MONO_10="10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";var SANS_12="600 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";var SANS_11="700 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";var STATUS={working:"#5eead4",blocked:"#fbbf24",idle:"#94a3b8",done:"#4ade80",error:"#fb7185"}
;var GLYPH={blocked:"!",done:"\u2713",error:"\xD7"}
;var BODY=["#3f6d9e","#566d92","#2f7f7a","#6f5b8a","#4a7a92","#3d7f99","#7a5f8e","#5b6aa8"];var SKIN=["#e8c39e","#d9a97f","#b9835d","#8d5f42","#f0d4b4","#a9714f"];var ROOM_ACCENT=["#5c8fb0","#6b82a8","#4f8f88","#8a7fae","#8a7385","#5f8f74"];var GLYPHS=["{}","</>","\xB7","01"];var DESKS=[[3,3.2],[5.5,3.2],[8,3.2],[3,6.2],[5.5,6.2],[8,6.2]];var STANDS=[[1.25,7.55],[2.55,7.95],[.95,5.55],[2.4,4.2],[4.65,4.55],[6.35,4.55],[8.15,4.6],[8.9,5.6],[9.25,6.9],[8.35,7.85],[7.4,1.5],[5,1.7],[2,1.8],[.8,3.8],[6.9,7.8],[4.2,7.9],[9,4.4],[7.7,7],[3.6,8.2],[1.8,3.4]];var ENTRANCE=[9.6,8.2];var RACK=[9.6,1.4];var RACK_W=.85,RACK_D=.65,RACK_H=26;

function clamp(v,a,b){return v<a?a:v>b?b:v}

function lerp(a,b,t){return a+(b-a)*t}

function easeInOut(t){return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2}

function hashStr(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}
return h>>>0}

function shade(hex,f){var n=parseInt(hex.slice(1),16);var r=n>>16&255,g=n>>8&255,b=n&255;if(f<0){r=Math.round(r*(1+f));g=Math.round(g*(1+f));b=Math.round(b*(1+f))}
else{r=Math.round(r+(255-r)*f);g=Math.round(g+(255-g)*f);b=Math.round(b+(255-b)*f)}
return"rgb("+r+","+g+","+b+")"}

function hexA(hex,a){var n=parseInt(hex.slice(1),16);return"rgba("+(n>>16&255)+","+(n>>8&255)+","+(n&255)+","+a+")"}

function truncate(s,n){if(s.length<=n)return s;return s.slice(0,n-1)+"\u2026"}

function nowMs(){return typeof performance!=="undefined"&&performance.now?performance.now():Date.now()}

function lx(tx,ty){return(tx-ty)*HW-28}

function ly(tx,ty){return(tx+ty)*HH-140}

function rr(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}

function inPoly(px,py,pts){var inside=false;for(var i=0,j=pts.length-2;i<pts.length;j=i,i+=2){var xi=pts[i],yi=pts[i+1];var xj=pts[j],yj=pts[j+1];if(yi>py!==yj>py&&px<(xj-xi)*(py-yi)/(yj-yi)+xi){inside=!inside}
}
return inside}

function normStatus(s){return s==="working"||s==="blocked"||s==="idle"||s==="done"||s==="error"?s:"idle"}

function noopEngine(){return{setState:function(){}
,setSelectedAgent:function(){}
,fitAll:function(){}
,focusAgent:function(){}
,focusWorkspace:function(){}
,setReducedMotion:function(){}
,destroy:function(){}
}
}

function create(canvas,options){if(!canvas||typeof canvas.getContext!=="function")return noopEngine();var ctx=canvas.getContext("2d");if(!ctx)return noopEngine();options=options||{}
;var onSelect=typeof options.onSelect==="function"?options.onSelect:null;var onHover=typeof options.onHover==="function"?options.onHover:null;var reduced=!!options.reducedMotion;var W=0,H=0,DPR=1;var view={x:0,y:0,z:1}
;var target={x:0,y:0,z:1}
;var userMoved=false;var hasFit=false;var fitPending=false;var selectedId=null;var rooms=[];var roomById=Object.create(null);var agentById=Object.create(null);var hoverKey="";var destroyed=false;var lastFrame=0;var lastTime=0;var rafId=0;var prevTabIndex=canvas.getAttribute("tabindex");var prevTouch=canvas.style.touchAction;var prevDisplay=canvas.style.display;var prevCursor=canvas.style.cursor;var prevBackground=canvas.style.background;var prevMask=canvas.style.maskImage;var prevWebkitMask=canvas.style.webkitMaskImage;var pointers=new Map;var panStart=null;var pinch=null;var downInfo=null;canvas.style.touchAction="none";canvas.style.background=BG;var mask="radial-gradient(ellipse 92% 92% at 50% 47%, #000 42%, rgba(0,0,0,0.55) 78%, rgba(0,0,0,0) 100%)";canvas.style.webkitMaskImage=mask;canvas.style.maskImage=mask;if(!canvas.style.display)canvas.style.display="block";canvas.tabIndex=0;var bounds={x:0,y:0,w:0,h:0}
;

function layoutRooms(){var cols=W===0?2:W>=900?2:1;var n=rooms.length;var rows=Math.max(1,Math.ceil(n/cols));var cellW=644,cellH=370;for(var i=0;i<n;i++){var col=i%cols;var row=Math.floor(i/cols);rooms[i].ox=(col-(cols-1)/2)*cellW;rooms[i].oy=(row-(rows-1)/2)*cellH}
return cols}

function dropCaches(){for(var i=0;i<rooms.length;i++){rooms[i].cache=null;rooms[i].deskCache=null}
}

function fitAllView(snap){if(W<=0||H<=0){fitPending=true;return}
if(!rooms.length){target.x=0;target.y=0;target.z=1;if(snap){view.x=0;view.y=0;view.z=1}
hasFit=true;fitPending=false;return}
var minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(var i=0;i<rooms.length;i++){var r=rooms[i];if(r.ox-292<minX)minX=r.ox-292;if(r.ox+292>maxX)maxX=r.ox+292;if(r.oy-150<minY)minY=r.oy-150;if(r.oy+174>maxY)maxY=r.oy+174}
var padX=W<900?16:48,padTop=W<900?84:64,padBottom=W<900?124:96;var z=Math.min(1.05,(W-padX*2)/(maxX-minX),(H-padTop-padBottom)/(maxY-minY));z=clamp(z,.3,2.2);target.x=(minX+maxX)/2;target.y=(minY+maxY)/2+(padBottom-padTop)/(2*z);target.z=z;hasFit=true;fitPending=false;userMoved=false;if(snap){view.x=target.x;view.y=target.y;view.z=target.z}
}

function zoomAt(sx,sy,factor){var nz=clamp(target.z*factor,.3,2.2);if(Math.abs(nz-target.z)<1e-4)return;var wx=(sx-W/2)/target.z+target.x;var wy=(sy-H/2)/target.z+target.y;target.z=nz;target.x=wx-(sx-W/2)/nz;target.y=wy-(sy-H/2)/nz;userMoved=true}

function resize(){if(destroyed)return;var rect;try{rect=canvas.getBoundingClientRect()}
catch(e){rect=null}
var cw=rect?rect.width:0;var ch=rect?rect.height:0;if(!cw||!ch){W=0;H=0;return}
W=Math.round(cw);H=Math.round(ch);DPR=Math.min(2,typeof window!=="undefined"&&window.devicePixelRatio||1);var bw=Math.round(W*DPR),bh=Math.round(H*DPR);if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh}
layoutRooms();dropCaches();if(rooms.length){if(!hasFit||fitPending)fitAllView(true);else if(!userMoved)fitAllView(true)}
}

function makeRoom(id,name){var h=hashStr(id);return{id,name:name||id,accent:ROOM_ACCENT[h%ROOM_ACCENT.length],ox:0,oy:0,agents:[],leavers:[],render:[],cache:null,deskCache:null,label:null,labelRect:null,working:false,blocked:false}
}

function updateLabel(room){var name=truncate(room.name||room.id,22);var n=room.agents.length;var count=n+(n===1?" agent":" agents");ctx.save();ctx.font=SANS_12;var nw=ctx.measureText(name).width;ctx.font=MONO_10;var cw=ctx.measureText(count).width;ctx.restore();var w=Math.round(clamp(Math.max(nw,cw)+32,112,210));room.label={name,count,w}
}

function makeAgent(data,room,t){var id=String(data.id);var h=hashStr(id+"|"+(data.name||""));var rec={id,name:typeof data.name==="string"?data.name:id,room,roomId:room.id,status:normStatus(data.status),eff:"idle",desk:-1,stand:-1,x:ENTRANCE[0],y:ENTRANCE[1],pose:"stand",targetPose:"stand",walk:null,body:BODY[h%BODY.length],bodyDark:"",skin:SKIN[(h>>>4)%SKIN.length],hairColor:"",hair:(h>>>8)%5,phase:(h>>>2)%628/100,blinkPhase:(h>>>13)%500/100,statusAt:t,badgeUntil:0,nextParticle:t+500+h%600,particles:[],leaving:false,leaveAt:0,alpha:1}
;rec.bodyDark=shade(rec.body,-.28);rec.hairColor=shade(rec.body,-.7);if(rec.status==="done"||rec.status==="error"){rec.badgeUntil=t+1e4}
return rec}

function updateAgentData(rec,data,t){var st=normStatus(data.status);if(typeof data.name==="string")rec.name=data.name;if(st!==rec.status){rec.status=st;rec.statusAt=t;if(st==="done"||st==="error"){var lm=typeof data.lastActiveMs==="number"&&data.lastActiveMs>0?data.lastActiveMs:t;var since=lm<=t&&t-lm<6e4?lm:t;rec.badgeUntil=since+1e4}
else{rec.badgeUntil=0}
}
}

function markLeaver(room,rec,t){if(rec.leaving)return;rec.leaving=true;rec.leaveAt=t;rec.alpha=1;rec.particles.length=0;room.leavers.push(rec);if(agentById[rec.id]===rec)delete agentById[rec.id];if(selectedId===rec.id)selectedId=null}

function setState(list){if(destroyed)return;if(!Array.isArray(list))list=[];var t=nowMs();var seenRoom=Object.create(null);var seenAgent=Object.create(null);var desired=[];for(var i=0;i<list.length;i++){var w=list[i];if(!w||typeof w!=="object")continue;var wid=String(w.id||w.name||"room-"+i);if(seenRoom[wid])continue;seenRoom[wid]=1;var name=typeof w.name==="string"&&w.name?w.name:wid;var rawAgents=Array.isArray(w.agents)?w.agents:[];var list2=[];for(var j=0;j<rawAgents.length;j++){var a=rawAgents[j];if(!a||typeof a!=="object")continue;var aid=String(a.id||"agent-"+j);if(seenAgent[aid])continue;seenAgent[aid]=1;list2.push({id:aid,name:typeof a.name==="string"&&a.name?a.name:aid,status:a.status,lastActiveMs:a.lastActiveMs}
)}
desired.push({id:wid,name,agents:list2}
)}
var oldRooms=roomById;var nextRoomById=Object.create(null);var nextRooms=[];for(var k=0;k<desired.length;k++){var d=desired[k];var room=oldRooms[d.id];if(!room){room=makeRoom(d.id,d.name)}
room.name=d.name;var oldAgents=room.agents;var nextAgents=[];for(var m=0;m<d.agents.length;m++){var ad=d.agents[m];var rec=agentById[ad.id];if(rec&&rec.leaving)rec=null;if(rec&&rec.roomId!==room.id){var oldRoom=oldRooms[rec.roomId];if(oldRoom)markLeaver(oldRoom,rec,t);rec=null}
if(!rec){rec=makeAgent(ad,room,t);agentById[rec.id]=rec}
else{updateAgentData(rec,ad,t)}
nextAgents.push(rec)}
for(var n=0;n<oldAgents.length;n++){var old=oldAgents[n];if(old.leaving)continue;if(nextAgents.indexOf(old)<0)markLeaver(room,old,t)}
room.agents=nextAgents;updateLabel(room);nextRooms.push(room);nextRoomById[room.id]=room}
for(var key in agentById){var ar=agentById[key];if(!nextRoomById[ar.roomId])delete agentById[key]}
roomById=nextRoomById;rooms=nextRooms;layoutRooms();for(var q=0;q<rooms.length;q++)applyDestinations(rooms[q],t);if(selectedId&&!agentById[selectedId])selectedId=null;if(!hasFit){if(W>0)fitAllView(true);else fitPending=true}
}

function setSelectedAgent(id){if(destroyed)return;if(id===null||id===void 0||id===""){selectedId=null;return}
var rec=agentById[String(id)];selectedId=rec?rec.id:null}

function setReducedMotion(v){if(destroyed)return;reduced=!!v;if(reduced){view.x=target.x;view.y=target.y;view.z=target.z;for(var i=0;i<rooms.length;i++){var arr=rooms[i].agents;for(var j=0;j<arr.length;j++){var a=arr[j];a.particles.length=0;if(a.walk){a.x=a.walk.tx;a.y=a.walk.ty;a.pose=a.targetPose;a.walk=null}
}
}
}
}

function effOf(rec,t){if((rec.status==="done"||rec.status==="error")&&t>=rec.badgeUntil)return"idle";return rec.status}

function standScreen(idx){var s=STANDS[idx%STANDS.length];return{x:lx(s[0],s[1]),y:ly(s[0],s[1])}
}

function seatScreen(desk){var d=DESKS[desk];return{x:lx(d[0]-.68,d[1]-.68),y:ly(d[0]-.68,d[1]-.68)}
}

function blockScreen(desk){var d=DESKS[desk];return{x:lx(d[0],d[1]+1.55),y:ly(d[0],d[1]+1.55)}
}

function nearTaken(taken,x,y,radius){var r2=radius*radius;for(var i=0;i<taken.length;i++){var dx=taken[i].x-x;var dy=taken[i].y-y;if(dx*dx+dy*dy<r2)return true}
return false}

function applyDestinations(room,t){var arr=room.agents;var i,a;var fixed=[];var usedDesk=[false,false,false,false,false,false];for(i=0;i<arr.length;i++){a=arr[i];a.eff=effOf(a,t);if(a.eff!=="working"&&a.eff!=="blocked"&&a.desk>=0)a.desk=-1;if((a.eff==="working"||a.eff==="blocked")&&a.desk>=0){if(usedDesk[a.desk])a.desk=-1;else usedDesk[a.desk]=true}
}
for(i=0;i<arr.length;i++){a=arr[i];if((a.eff==="working"||a.eff==="blocked")&&a.desk<0){for(var d=0;d<6;d++){if(!usedDesk[d]){usedDesk[d]=true;a.desk=d;break}
}
}
}
room.working=false;room.blocked=false;for(i=0;i<arr.length;i++){a=arr[i];if(a.eff==="working")room.working=true;if(a.eff==="blocked")room.blocked=true;if(a.eff==="working"&&a.desk>=0){fixed.push(seatScreen(a.desk))}
else if(a.eff==="blocked"&&a.desk>=0){fixed.push(blockScreen(a.desk))}
}
var taken=fixed.slice();for(i=0;i<arr.length;i++){a=arr[i];var needs=a.eff==="idle"||a.eff==="done"||a.eff==="error"||(a.eff==="working"||a.eff==="blocked")&&a.desk<0;if(!needs){a.stand=-1;continue}
if(a.stand>=0){var sp=standScreen(a.stand);if(!nearTaken(taken,sp.x,sp.y,20)){taken.push(sp);continue}
}
a.stand=-1}
for(i=0;i<arr.length;i++){a=arr[i];var need2=a.eff==="idle"||a.eff==="done"||a.eff==="error"||(a.eff==="working"||a.eff==="blocked")&&a.desk<0;if(!need2||a.stand>=0)continue;var found=-1;for(var s=0;s<STANDS.length;s++){var pt=standScreen(s);if(!nearTaken(taken,pt.x,pt.y,20)){found=s;taken.push(pt);break}
}
if(found<0){var k=i+STANDS.length;var s2=STANDS[k%STANDS.length];var extra={x:lx(s2[0]+.45,s2[1]+.3),y:ly(s2[0]+.45,s2[1]+.3)}
;taken.push(extra);found=k}
a.stand=found}
for(i=0;i<arr.length;i++){a=arr[i];var tx,ty,pose;if(a.eff==="working"&&a.desk>=0){var dd=DESKS[a.desk];tx=dd[0]-.68;ty=dd[1]-.68;pose="seated"}
else if(a.eff==="blocked"&&a.desk>=0){var bd=DESKS[a.desk];tx=bd[0];ty=bd[1]+1.55;pose="stand"}
else{var idx=a.stand>=0?a.stand:0;if(idx<STANDS.length){tx=STANDS[idx][0];ty=STANDS[idx][1]}
else{var base=STANDS[idx%STANDS.length];tx=base[0]+.45;ty=base[1]+.3}
pose="stand"}
setTarget(a,tx,ty,pose,t)}
}

function setTarget(a,tx,ty,pose,t){a.targetPose=pose;if(a.walk&&Math.abs(a.walk.tx-tx)<.01&&Math.abs(a.walk.ty-ty)<.01){a.walk.pose=pose;return}
var dx=tx-a.x,dy=ty-a.y;if(Math.abs(dx)<.02&&Math.abs(dy)<.02){a.x=tx;a.y=ty;a.walk=null;a.pose=pose;return}
if(reduced){a.x=tx;a.y=ty;a.walk=null;a.pose=pose;return}
var dist=Math.sqrt(dx*dx+dy*dy);a.walk={fx:a.x,fy:a.y,tx,ty,t0:t,dur:Math.min(1.15,.5+dist*.11),pose}
;a.pose="walk"}

function updateAgents(t,dt){for(var i=0;i<rooms.length;i++){var room=rooms[i];var dirty=false;for(var j=0;j<room.agents.length;j++){var a=room.agents[j];var e=effOf(a,t);if(e!==a.eff){a.eff=e;dirty=true}
if(a.walk){var p=(t-a.walk.t0)/a.walk.dur;if(p>=1){a.x=a.walk.tx;a.y=a.walk.ty;a.pose=a.walk.pose;a.walk=null}
else if(p>0){var q=easeInOut(p);a.x=lerp(a.walk.fx,a.walk.tx,q);a.y=lerp(a.walk.fy,a.walk.ty,q);a.pose="walk"}
}
}
if(dirty)applyDestinations(room,t);var lv=room.leavers;for(var k=lv.length-1;k>=0;k--){var p2=(t-lv[k].leaveAt)/420;if(p2>=1)lv.splice(k,1);else lv[k].alpha=1-p2}
}
updateParticles(t,dt)}

function particleTotal(){var n=0;for(var i=0;i<rooms.length;i++){var arr=rooms[i].agents;for(var j=0;j<arr.length;j++)n+=arr[j].particles.length}
return n}

function updateParticles(t,dt){if(reduced||typeof document!=="undefined"&&document.hidden)return;if(dt>.2)dt=.2;var total=particleTotal();for(var i=0;i<rooms.length;i++){var room=rooms[i];var arr=room.agents;for(var j=0;j<arr.length;j++){var a=arr[j];var list=a.particles;for(var k=list.length-1;k>=0;k--){var p=list[k];p.life-=dt;if(p.life<=0){list.splice(k,1);total--;continue}
p.x+=p.vx*dt;p.y+=p.vy*dt}
if(a.eff==="working"&&a.pose==="seated"&&total<40&&t>=a.nextParticle){var D=a.desk>=0?DESKS[a.desk]:null;var wx,wy;if(D){wx=room.ox+lx(D[0],D[1])+(Math.random()-.5)*12;wy=room.oy+ly(D[0],D[1])-24}
else{wx=room.ox+lx(a.x,a.y);wy=room.oy+ly(a.x,a.y)-34}
var glyph=GLYPHS[Math.random()*GLYPHS.length|0];list.push({x:wx,y:wy,vx:(Math.random()-.5)*10/Math.max(.4,view.z),vy:(-15-Math.random()*7)/Math.max(.4,view.z),life:1.3+Math.random()*.9,max:2.2,glyph}
);total++;a.nextParticle=t+620+Math.random()*650}
}
}
}

function box(g,cx,cy,w,d,h,top,left,right,edge){var x1=lx(cx-w/2,cy-d/2),y1=ly(cx-w/2,cy-d/2);var x2=lx(cx+w/2,cy-d/2),y2=ly(cx+w/2,cy-d/2);var x3=lx(cx+w/2,cy+d/2),y3=ly(cx+w/2,cy+d/2);var x4=lx(cx-w/2,cy+d/2),y4=ly(cx-w/2,cy+d/2);g.fillStyle=left;g.beginPath();g.moveTo(x4,y4-h);g.lineTo(x3,y3-h);g.lineTo(x3,y3);g.lineTo(x4,y4);g.closePath();g.fill();g.fillStyle=right;g.beginPath();g.moveTo(x3,y3-h);g.lineTo(x2,y2-h);g.lineTo(x2,y2);g.lineTo(x3,y3);g.closePath();g.fill();g.fillStyle=top;g.beginPath();g.moveTo(x1,y1-h);g.lineTo(x2,y2-h);g.lineTo(x3,y3-h);g.lineTo(x4,y4-h);g.closePath();g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=1;g.beginPath();g.moveTo(x1,y1-h);g.lineTo(x2,y2-h);g.lineTo(x3,y3-h);g.lineTo(x4,y4-h);g.closePath();g.stroke()}
}

function flatQuad(g,cx,cy,w,d,fill,stroke,lw){var x1=lx(cx-w/2,cy-d/2),y1=ly(cx-w/2,cy-d/2);var x2=lx(cx+w/2,cy-d/2),y2=ly(cx+w/2,cy-d/2);var x3=lx(cx+w/2,cy+d/2),y3=ly(cx+w/2,cy+d/2);var x4=lx(cx-w/2,cy+d/2),y4=ly(cx-w/2,cy+d/2);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.lineTo(x3,y3);g.lineTo(x4,y4);g.closePath();if(fill){g.fillStyle=fill;g.fill()}
if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}
}

function drawPod(g,room){var T=[-28,-140],R=[280,14],B=[28,140],L=[-280,-14];g.fillStyle="#0d1725";g.beginPath();g.moveTo(L[0],L[1]);g.lineTo(B[0],B[1]);g.lineTo(B[0],B[1]+BASE);g.lineTo(L[0],L[1]+BASE);g.closePath();g.fill();g.strokeStyle="rgba(4,8,14,0.8)";g.lineWidth=1;g.stroke();g.fillStyle="#0a121d";g.beginPath();g.moveTo(B[0],B[1]);g.lineTo(R[0],R[1]);g.lineTo(R[0],R[1]+BASE);g.lineTo(B[0],B[1]+BASE);g.closePath();g.fill();g.stroke();g.fillStyle="#101a28";g.beginPath();g.moveTo(T[0],T[1]);g.lineTo(R[0],R[1]);g.lineTo(B[0],B[1]);g.lineTo(L[0],L[1]);g.closePath();g.fill();for(var tx=0;tx<11;tx++){for(var ty=0;ty<9;ty++){var x=(tx-ty)*HW-28;var y=(tx+ty)*HH-140;g.beginPath();g.moveTo(x,y);g.lineTo(x+HW,y+HH);g.lineTo(x,y+TH);g.lineTo(x-HW,y+HH);g.closePath();g.fillStyle=tx+ty&1?"#111b2a":"#0e1624";g.fill();g.strokeStyle="rgba(4,8,14,0.62)";g.lineWidth=.7;g.stroke()}
}
g.strokeStyle="rgba(126,164,205,0.18)";g.lineWidth=1;g.beginPath();g.moveTo(T[0],T[1]);g.lineTo(R[0],R[1]);g.lineTo(B[0],B[1]);g.lineTo(L[0],L[1]);g.closePath();g.stroke();g.strokeStyle="rgba(3,6,11,0.9)";g.lineWidth=1.3;g.beginPath();g.moveTo(L[0],L[1]+BASE);g.lineTo(B[0],B[1]+BASE);g.lineTo(R[0],R[1]+BASE);g.stroke();g.strokeStyle=hexA(room.accent,.72);g.lineWidth=2;g.lineJoin="round";g.beginPath();g.moveTo(L[0],L[1]);g.lineTo(B[0],B[1]);g.lineTo(R[0],R[1]);g.stroke()}

function drawDesk(g,idx){var D=DESKS[idx];var cx=D[0],cy=D[1];var dx=lx(cx,cy),dy=ly(cx,cy);var dual=idx===1||idx===4;g.fillStyle="rgba(0,0,0,0.22)";g.beginPath();g.ellipse(dx,dy+4,26,8,0,0,TAU);g.fill();box(g,cx,cy,1.35,.7,9.5,"#241c17","#17110e","#120d0b","rgba(118,88,64,0.44)");var fx4=lx(cx-.675,cy+.35),fy4=ly(cx-.675,cy+.35);var fx3=lx(cx+.675,cy+.35),fy3=ly(cx+.675,cy+.35);var fx2=lx(cx+.675,cy-.35),fy2=ly(cx+.675,cy-.35);g.strokeStyle="rgba(154,116,84,0.32)";g.lineWidth=.8;g.beginPath();g.moveTo(fx4,fy4-9.5);g.lineTo(fx3,fy3-9.5);g.lineTo(fx2,fy2-9.5);g.stroke();var top=dy-10;g.strokeStyle="#1c1a1a";g.lineWidth=1.2;if(dual){monitor(g,dx-9.2,top,11,7.5,4);monitor(g,dx+9.2,top,11,7.5,4)}
else{monitor(g,dx,top,18,10,4)}
var kx1=lx(cx-.34,cy-.03),ky1=ly(cx-.34,cy-.03);var kx2=lx(cx+.14,cy-.03),ky2=ly(cx+.14,cy-.03);var kx3=lx(cx+.14,cy+.21),ky3=ly(cx+.14,cy+.21);var kx4=lx(cx-.34,cy+.21),ky4=ly(cx-.34,cy+.21);g.fillStyle="#243342";g.beginPath();g.moveTo(kx1,ky1-10.4);g.lineTo(kx2,ky2-10.4);g.lineTo(kx3,ky3-10.4);g.lineTo(kx4,ky4-10.4);g.closePath();g.fill();g.strokeStyle="rgba(165,195,220,0.12)";g.lineWidth=.7;g.stroke();g.strokeStyle="rgba(165,195,220,0.08)";for(var kr=1;kr<=2;kr++){var kt=kr/3;g.beginPath();g.moveTo(lerp(kx1,kx2,.1),lerp(ky1,ky2,.1)+(ky4-ky1)*kt-10.4);g.lineTo(lerp(kx1,kx2,.9),lerp(ky1,ky2,.9)+(ky4-ky1)*kt-10.4);g.stroke()}
if(idx===0||idx===3){mug(g,cx-.52,cy-.18,dy-10)}
if(idx===2||idx===5){flatQuad(g,cx-.4,cy-.02,.24,.17,"rgba(214,220,224,0.16)","rgba(214,220,224,0.10)",.5)}
}

function monitor(g,x,deskTop,w,h,stand){g.strokeStyle="#141d28";g.lineWidth=2;g.beginPath();g.moveTo(x,deskTop-1);g.lineTo(x,deskTop-stand);g.stroke();var y=deskTop-stand-h;g.fillStyle="#0a1017";rr(g,x-w/2,y,w,h,1.6);g.fill();g.strokeStyle="rgba(118,150,178,0.30)";g.lineWidth=.9;g.stroke();g.fillStyle="#071019";g.fillRect(x-w/2+1.2,y+1.2,w-2.4,h-2.4);g.fillStyle="rgba(130,170,200,0.10)";g.fillRect(x-w/2+2.2,y+2.2,w-4.4,1)}

function mug(g,cx,cy,topY){var x=lx(cx,cy),y=ly(cx,cy);g.fillStyle="#d7cbb8";g.beginPath();g.ellipse(x,topY-.5,2.4,1.1,0,0,TAU);g.fill();g.fillStyle="#b9ab96";g.fillRect(x-2.4,topY-3,4.8,2.6);g.strokeStyle="#8f826f";g.lineWidth=.8;g.beginPath();g.arc(x+2.6,topY-1.8,1.2,-Math.PI/2,Math.PI/2);g.stroke()}

function drawChair(g,cx,cy){var x=lx(cx,cy);var sy=ly(cx,cy);g.fillStyle="rgba(0,0,0,0.26)";g.beginPath();g.ellipse(x,sy+2,8.5,3.2,0,0,TAU);g.fill();g.strokeStyle="#0b111a";g.lineWidth=1.2;g.beginPath();g.moveTo(x-3.5,sy-2);g.lineTo(x-4.5,sy+1);g.moveTo(x+3.5,sy-2);g.lineTo(x+4.5,sy+1);g.stroke();box(g,cx,cy,.52,.42,6,"#223044","#141d2a","#101722","rgba(8,12,18,0.8)");g.fillStyle="#2a3a52";rr(g,x-5.6,sy-18.2,11.2,9.2,2.6);g.fill();g.strokeStyle="rgba(6,10,16,0.8)";g.lineWidth=.8;g.stroke();g.strokeStyle="rgba(160,190,220,0.16)";g.lineWidth=.6;g.beginPath();g.moveTo(x-4.2,sy-17.6);g.lineTo(x+4.2,sy-17.6);g.stroke();g.fillStyle="#263547";g.beginPath();g.ellipse(x,sy-2.4,5.2,2.2,0,0,TAU);g.fill()}

function drawLounge(g,room){flatQuad(g,1.45,6.9,1.32,1.02,"#182335",hexA(room.accent,.58),1);flatQuad(g,1.45,6.9,1,.72,null,hexA(room.accent,.24),.8);flatQuad(g,1.45,6.9,.36,.26,null,hexA(room.accent,.16),.7);flatQuad(g,1.45,6.63,1.08,.07,null,hexA(room.accent,.18),.6);flatQuad(g,1.45,7.17,1.08,.07,null,hexA(room.accent,.18),.6);var tx=lx(1.45,6.85),ty=ly(1.45,6.85);g.fillStyle="rgba(0,0,0,0.22)";g.beginPath();g.ellipse(tx,ty+2,14,5,0,0,TAU);g.fill();box(g,1.45,6.85,.7,.45,6,"#2b3544","#1a222d","#141b25","rgba(130,165,196,0.14)");mug(g,1.28,6.8,ty-6);drawArmchair(g,.8,6.2,-1);drawArmchair(g,2.22,7.42,1);var px=lx(.55,5.55),py=ly(.55,5.55);g.fillStyle="rgba(0,0,0,0.2)";g.beginPath();g.ellipse(px,py+2,7,2.6,0,0,TAU);g.fill();box(g,.55,5.55,.3,.24,7,"#2a2522","#1a1714","#151210","rgba(0,0,0,0.4)");var leafTop=py-8;for(var i=0;i<5;i++){var ang=-Math.PI*.9+i*.44;g.save();g.translate(px+Math.cos(ang)*2.2,leafTop+Math.sin(ang)*2.4);g.rotate(ang);g.fillStyle=i%2?"#3d6856":"#345a4b";g.beginPath();g.ellipse(0,0,4.4,1.7,0,0,TAU);g.fill();g.strokeStyle="rgba(5,10,9,0.5)";g.lineWidth=.6;g.stroke();g.restore()}
}

function drawArmchair(g,cx,cy,dir){var x=lx(cx,cy),y=ly(cx,cy);g.fillStyle="rgba(0,0,0,0.22)";g.beginPath();g.ellipse(x,y+2,10,4,0,0,TAU);g.fill();box(g,cx,cy,.6,.52,6,"#33405a","#1d2637","#171e2c","rgba(130,155,190,0.16)");box(g,cx,cy-.24,.6,.14,13,"#2b3750","#1a2233","#161d2b","rgba(120,145,180,0.14)");g.fillStyle="rgba(160,185,215,0.08)";g.fillRect(x-6+dir,y-8,12,2)}

function drawRack(g){var x=lx(RACK[0],RACK[1]),y=ly(RACK[0],RACK[1]);g.fillStyle="rgba(0,0,0,0.28)";g.beginPath();g.ellipse(x,y+3,16,5.5,0,0,TAU);g.fill();box(g,RACK[0],RACK[1],RACK_W,RACK_D,RACK_H,"#151e2a","#0b131d","#09111a","rgba(120,155,190,0.18)");var x4=lx(RACK[0]-RACK_W/2,RACK[1]+RACK_D/2);var y4=ly(RACK[0]-RACK_W/2,RACK[1]+RACK_D/2);var x3=lx(RACK[0]+RACK_W/2,RACK[1]+RACK_D/2);var y3=ly(RACK[0]+RACK_W/2,RACK[1]+RACK_D/2);g.strokeStyle="rgba(130,165,200,0.16)";g.lineWidth=.8;for(var i=1;i<5;i++){var q=i/5;g.beginPath();g.moveTo(lerp(x4,x3,.08),lerp(y4,y3,.08)-RACK_H*q);g.lineTo(lerp(x4,x3,.92),lerp(y4,y3,.92)-RACK_H*q);g.stroke()}
}

function buildCache(room){var S=2;var X=-302,Y=-150,CW=604,CH=348;var cv=document.createElement("canvas");cv.width=Math.ceil(CW*S);cv.height=Math.ceil(CH*S);var g=cv.getContext("2d");if(!g)return null;g.scale(S,S);g.translate(-X,-Y);g.save();g.translate(0,62);g.scale(1,.5);var grad=g.createRadialGradient(0,0,12,0,0,330);grad.addColorStop(0,"rgba(0,0,0,0.58)");grad.addColorStop(.6,"rgba(0,0,0,0.25)");grad.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=grad;g.beginPath();g.arc(0,0,330,0,TAU);g.fill();g.restore();drawPod(g,room);flatQuad(g,9.55,8.15,1.1,.55,"#0c1420",hexA(room.accent,.22),.8);drawLounge(g,room);drawRack(g);for(var i=0;i<6;i++){drawChair(g,DESKS[i][0]-.68,DESKS[i][1]-.68)}
return{img:cv,x:X,y:Y,w:CW,h:CH}
}

function buildDeskCache(room){var S=2;var X=-188,Y=-118,CW=376,CH=230;var cv=document.createElement("canvas");cv.width=Math.ceil(CW*S);cv.height=Math.ceil(CH*S);var g=cv.getContext("2d");if(!g)return null;g.scale(S,S);g.translate(-X,-Y);for(var i=0;i<6;i++)drawDesk(g,i);return{img:cv,x:X,y:Y,w:CW,h:CH}
}

function roomVisible(r){var sx=(r.ox-view.x)*view.z+W/2;var sy=(r.oy-view.y)*view.z+H/2;var hw=300*view.z,hh=190*view.z;return sx+hw>-60&&sx-hw<W+60&&sy+hh>-60&&sy-hh<H+60}

function drawScreens(g,room,t){for(var i=0;i<room.agents.length;i++){var a=room.agents[i];if(a.eff!=="working"||a.desk<0||a.pose!=="seated")continue;var D=DESKS[a.desk];var dx=lx(D[0],D[1]);var top=ly(D[0],D[1])-10;var dual=a.desk===1||a.desk===4;if(dual){screenGlow(g,room.ox+dx-8.5,room.oy+top,10,7,4,t);screenGlow(g,room.ox+dx+8.5,room.oy+top,10,7,4,t)}
else{screenGlow(g,room.ox+dx,room.oy+top,16,9,4,t)}
}
}

function screenGlow(g,x,deskTop,w,h,stand,t){var y=deskTop-stand-h;var pulse=reduced?1:.88+Math.sin(t*.003)*.12;g.fillStyle="rgba(94,234,212,0.07)";g.fillRect(x-w/2-4,y+h+stand-3,w+8,5);g.fillStyle="rgba(94,234,212,0.10)";g.fillRect(x-w/2-2,y-2,w+4,h+4);g.fillStyle="rgba(94,234,212,"+(.52*pulse).toFixed(3)+")";g.fillRect(x-w/2+1.2,y+1.2,w-2.4,h-2.4);g.fillStyle="rgba(4,12,16,0.45)";g.fillRect(x-w/2+2.4,y+2.6,(w-4.8)*.68,1);g.fillRect(x-w/2+2.4,y+4.8,(w-4.8)*.46,1)}

function drawRackLeds(g,room,t){var x4=lx(RACK[0]-RACK_W/2,RACK[1]+RACK_D/2);var y4=ly(RACK[0]-RACK_W/2,RACK[1]+RACK_D/2);var x3=lx(RACK[0]+RACK_W/2,RACK[1]+RACK_D/2);var y3=ly(RACK[0]+RACK_W/2,RACK[1]+RACK_D/2);for(var i=0;i<4;i++){var u=.28+i*.13;var v=.26+i%2*.14;var lx0=lerp(x4,x3,u);var ly0=lerp(y4,y3,u)-RACK_H*v;var on=room.working&&(reduced||(t*.0017+i*.31)%1<.56);var col=i%2?"#5eead4":"#7dd3fc";g.fillStyle=on?col:"#26313f";g.fillRect(room.ox+lx0-.9,room.oy+ly0-.9,1.8,1.8)}
}

function drawEdgePulse(g,room,t){if(!room.blocked)return;var a=reduced?.62:.4+.3*Math.sin(t*.005);g.strokeStyle="rgba(251,191,36,"+a.toFixed(3)+")";g.lineWidth=2.6/view.z;g.lineJoin="round";g.beginPath();g.moveTo(room.ox-280,room.oy-14);g.lineTo(room.ox+28,room.oy+140);g.lineTo(room.ox+280,room.oy+14);g.stroke()}

function agentFeet(rec){return{x:rec.room.ox+lx(rec.x,rec.y),y:rec.room.oy+ly(rec.x,rec.y)}
}

function drawAgentRing(g,rec,t){var f=agentFeet(rec);var z=view.z;if(rec.eff==="blocked"){var ring=reduced?.7:.5+.35*Math.sin(t*.005+rec.phase);g.strokeStyle="rgba(251,191,36,"+ring.toFixed(3)+")";g.lineWidth=1.6/z;g.beginPath();g.ellipse(f.x,f.y+1,11.5,5.4,0,0,TAU);g.stroke()}
if(rec.id===selectedId&&!rec.leaving){g.strokeStyle="rgba(125,211,252,0.95)";g.lineWidth=1.8/z;g.beginPath();g.ellipse(f.x,f.y+1,13,6.2,0,0,TAU);g.stroke();g.strokeStyle="rgba(125,211,252,0.30)";g.lineWidth=.9/z;g.beginPath();g.ellipse(f.x,f.y+1,9.5,4.5,0,0,TAU);g.stroke()}
}

function drawAgent(g,rec,t,isSelected,skipRing){var f=agentFeet(rec);var outline=isSelected?"#7dd3fc":"#05080d";var alpha=rec.alpha;if(alpha<=0)return;g.globalAlpha=alpha;g.fillStyle="rgba(0,0,0,0.32)";g.beginPath();g.ellipse(f.x,f.y+1,7.5,2.9,0,0,TAU);g.fill();if(!skipRing)drawAgentRing(g,rec,t);if(rec.pose==="seated")drawSeated(g,rec,t,f.x,f.y,outline);else drawStanding(g,rec,t,f.x,f.y,outline);g.globalAlpha=1}

function drawLeg(g,x1,y1,x2,y2,color,outline,zoom){g.strokeStyle=outline;g.lineWidth=4.6;g.lineCap="round";g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle=color;g.lineWidth=3.1;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}

function drawArm(g,x1,y1,x2,y2,color,outline,zoom,hand){g.strokeStyle=outline;g.lineWidth=4;g.lineCap="round";g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle=color;g.lineWidth=2.6;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();if(hand){g.fillStyle=hand;g.beginPath();g.arc(x2,y2,1.5,0,TAU);g.fill()}
}

function drawHead(g,rec,t,x,y,outline,zoom){var hair=rec.hair;g.fillStyle=rec.skin;g.strokeStyle=outline;g.lineWidth=1.05/zoom;g.beginPath();g.arc(x,y,4.6,0,TAU);g.fill();g.stroke();g.fillStyle=rec.hairColor;if(hair===0){g.beginPath();g.arc(x,y,4.8,Math.PI*1.02,Math.PI*1.98);g.closePath();g.fill()}
else if(hair===1){g.beginPath();g.arc(x,y,4.8,Math.PI*1.03,Math.PI*1.92);g.lineTo(x+4.4,y-2.2);g.lineTo(x+1.5,y-3.4);g.closePath();g.fill()}
else if(hair===2){g.beginPath();g.arc(x,y,4.8,Math.PI*1,Math.PI*2);g.closePath();g.fill();g.beginPath();g.arc(x-4.4,y-3.4,2.1,0,TAU);g.fill()}
else if(hair===3){g.beginPath();g.arc(x-3,y-2.6,2,0,TAU);g.arc(x,y-4,2.2,0,TAU);g.arc(x+3,y-2.6,2,0,TAU);g.fill()}
else{g.beginPath();g.arc(x,y,4.8,Math.PI*1.05,Math.PI*1.95);g.lineTo(x+3.6,y-2);g.closePath();g.fill()}
var blink=!reduced&&(t*.001+rec.blinkPhase)%4.7<.13;g.fillStyle="#141a22";if(blink){g.fillRect(x-2.6,y-.7,1.8,.8);g.fillRect(x+.8,y-.7,1.8,.8)}
else{g.fillRect(x-2.4,y-1.3,1.1,1.3);g.fillRect(x+1.3,y-1.3,1.1,1.3)}
}

function drawStanding(g,rec,t,x,y,outline){var z=view.z;var walking=rec.pose==="walk";var working=rec.eff==="working";var blocked=rec.eff==="blocked";var ph=rec.phase;var bob=0;var swing=0;if(walking&&!reduced){bob=Math.abs(Math.sin(t*.011+ph))*.9;swing=Math.sin(t*.011+ph)*2.6}
else if(!reduced){bob=Math.sin(t*.0018+ph)*.28}
var by=y-bob;var pants="#1b2433";drawLeg(g,x-3,by-8.2,x-3.6+swing,y,pants,outline,z);drawLeg(g,x+3,by-8.2,x+3.6-swing,y,pants,outline,z);g.fillStyle=rec.body;g.strokeStyle=outline;g.lineWidth=1.05/z;rr(g,x-6,by-21.6,12,14.6,4.4);g.fill();g.stroke();g.fillStyle=rec.bodyDark;g.fillRect(x-4.6,by-20.4,9.2,1.4);g.fillStyle="rgba(255,255,255,0.07)";g.fillRect(x-5.2,by-18.8,1.2,7.8);var cup=rec.eff==="idle"&&!walking&&!reduced&&(t*.001+ph*1.7)%9<1.5;var s=reduced?0:Math.sin(t*.012+ph);var lhx=x-6.6,lhy=by-12;var rhx=x+6.6,rhy=by-12;if(walking){lhx=x-6.2+swing*.9;lhy=by-12.4;rhx=x+6.2-swing*.9;rhy=by-11.6}
else if(blocked){lhx=x-6.8;lhy=by-11.6;rhx=x+7;rhy=by-29}
else if(cup){lhx=x-6.4;lhy=by-12.2;rhx=x+5;rhy=by-15.2}
else if(working){lhx=x-4.5+s*1.3;lhy=by-12.4;rhx=x+4.5-s*1.3;rhy=by-12.4}
drawArm(g,x-5.2,by-18.8,lhx,lhy,rec.body,outline,z,rec.skin);drawArm(g,x+5.2,by-18.8,rhx,rhy,rec.body,outline,z,rec.skin);if(blocked){g.fillStyle=rec.skin;g.strokeStyle=outline;g.lineWidth=1.05/z;g.beginPath();g.arc(x+7,by-29.6,2.1,0,TAU);g.fill();g.stroke()}
drawHead(g,rec,t,x,by-26,outline,z);if(cup){g.fillStyle="#d7cbb8";rr(g,rhx-1.7,rhy-2.4,3.4,3.2,.8);g.fill();g.strokeStyle="#6d6254";g.lineWidth=.6;g.stroke()}
}

function drawSeated(g,rec,t,x,y,outline){var z=view.z;var working=rec.eff==="working";g.save();g.translate(x,y);g.scale(1.14,1.14);g.translate(-x,-y);var ph=rec.phase;var bob=reduced?0:working?Math.sin(t*.004+ph)*.45:Math.sin(t*.002+ph)*.2;var by=y-bob;g.fillStyle="#1b2433";g.beginPath();g.ellipse(x-3.4,y-2.2,2.4,1.5,0,0,TAU);g.ellipse(x+3.4,y-2.2,2.4,1.5,0,0,TAU);g.fill();g.fillStyle=rec.body;g.strokeStyle=outline;g.lineWidth=1.05/z;rr(g,x-5.8,by-15.8,11.6,12.2,4.2);g.fill();g.stroke();g.fillStyle=rec.bodyDark;g.fillRect(x-4.4,by-14.7,8.8,1.2);g.fillStyle="rgba(255,255,255,0.06)";g.fillRect(x-5,by-13.4,1.1,6.6);drawHead(g,rec,t,x,by-19.8,outline,z);g.restore()}

function drawSeatedArms(g,rec,t,x,y,outline){var z=view.z;var ph=rec.phase;var bob=reduced?0:rec.eff==="working"?Math.sin(t*.004+ph)*.45:Math.sin(t*.002+ph)*.2;var by=y-bob;var s=reduced?0:Math.sin(t*.012+ph)*1.3;g.save();g.translate(x,y);g.scale(1.14,1.14);g.translate(-x,-y);drawArm(g,x-4.8,by-13.6,x-4.5,by-9.8+s,rec.body,outline,z,rec.skin);drawArm(g,x+4.8,by-13.6,x+4.5,by-9.8-s,rec.body,outline,z,rec.skin);g.restore()}

function drawParticles(t){if(reduced)return;ctx.font="8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";ctx.textAlign="center";ctx.textBaseline="middle";for(var i=0;i<rooms.length;i++){var arr=rooms[i].agents;for(var j=0;j<arr.length;j++){var list=arr[j].particles;for(var k=0;k<list.length;k++){var p=list[k];var a=Math.min(1,(p.max-p.life)/.25,p.life/.5)*.68;if(a<=0)continue;var sx=(p.x-view.x)*view.z+W/2;var sy=(p.y-view.y)*view.z+H/2;if(sx<-20||sx>W+20||sy<-20||sy>H+20)continue;ctx.fillStyle="rgba(94,234,212,"+a.toFixed(3)+")";ctx.fillText(p.glyph,sx,sy)}
}
}
ctx.textAlign="left";ctx.textBaseline="alphabetic"}

function drawBadges(t){for(var i=0;i<rooms.length;i++){var room=rooms[i];if(!roomVisible(room))continue;var arr=room.agents;for(var j=0;j<arr.length;j++){var a=arr[j];var st=null;if(a.eff==="blocked")st="blocked";else if((a.status==="done"||a.status==="error")&&t<a.badgeUntil)st=a.status;if(!st)continue;var f=agentFeet(a);var sx=(f.x-view.x)*view.z+W/2;var sy=(f.y-view.y)*view.z+H/2;var lift=a.pose==="seated"?33:40;var by=sy-lift*view.z-7;if(sx<-30||sx>W+30||by<-30||by>H+30)continue;var col=STATUS[st];var scale=1;if(st==="blocked"){if(!reduced)scale=1+Math.sin(t*.006)*.07}
else{var age=t-(a.badgeUntil-1e4);if(!reduced&&age<220)scale=.62+.38*easeInOut(age/220);if(!reduced)by+=Math.sin(t*.002+a.phase)*1.4}
var size=18*scale;var x=Math.round(sx-size/2);var y=Math.round(by-size/2);ctx.save();ctx.shadowColor=hexA(col,.45);ctx.shadowBlur=6;ctx.fillStyle="rgba(8,13,20,0.94)";rr(ctx,x,y,size,size,5);ctx.fill();ctx.restore();ctx.strokeStyle=hexA(col,.55);ctx.lineWidth=1;rr(ctx,x+.5,y+.5,size-1,size-1,5);ctx.stroke();ctx.fillStyle=col;ctx.font=SANS_11;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(GLYPH[st],x+size/2,y+size/2+.5)}
}
ctx.textAlign="left";ctx.textBaseline="alphabetic"}

function drawLabels(){ctx.textBaseline="alphabetic";for(var i=0;i<rooms.length;i++){var room=rooms[i];if(!roomVisible(room)||!room.label){room.labelRect=null;continue}
var bx=(room.ox-150-view.x)*view.z+W/2;var by=(room.oy+134-view.y)*view.z+H/2;var lw=room.label.w,lh=32;if(bx>W+20||by>H+20||bx+lw<-20||by+lh<-20){room.labelRect=null;continue}
ctx.fillStyle="rgba(8,13,21,0.93)";rr(ctx,bx,by,lw,lh,5);ctx.fill();ctx.strokeStyle="rgba(148,163,184,0.14)";ctx.lineWidth=1;rr(ctx,bx+.5,by+.5,lw-1,lh-1,5);ctx.stroke();ctx.fillStyle=hexA(room.accent,.95);ctx.beginPath();ctx.arc(bx+10.5,by+11,2.6,0,TAU);ctx.fill();ctx.fillStyle="#e2eaf4";ctx.font=SANS_12;ctx.textAlign="left";ctx.fillText(room.label.name,bx+19,by+15);ctx.fillStyle="#7f93a8";ctx.font=MONO_10;ctx.fillText(room.label.count,bx+19,by+26);room.labelRect={x:bx,y:by,w:lw,h:lh}
}
}

function draw(t){if(W<=0||H<=0)return;ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,W,H);var z=view.z;ctx.save();ctx.translate(W/2,H/2);ctx.scale(z,z);ctx.translate(-view.x,-view.y);for(var i=0;i<rooms.length;i++){var room=rooms[i];if(!roomVisible(room))continue;if(!room.cache)room.cache=buildCache(room);if(!room.deskCache)room.deskCache=buildDeskCache(room);if(room.cache){var c=room.cache;ctx.drawImage(c.img,room.ox+c.x,room.oy+c.y,c.w,c.h)}
drawRackLeds(ctx,room,t);drawEdgePulse(ctx,room,t);var render=room.render;render.length=0;var agents=room.agents;for(var j=0;j<agents.length;j++)render.push(agents[j]);for(var k=0;k<room.leavers.length;k++)render.push(room.leavers[k]);render.sort(function(a,b){return a.y-b.y||(a.id<b.id?-1:1)}
);for(var m=0;m<render.length;m++){var preDesk=render[m].pose==="seated"||render[m].pose==="walk";if(preDesk){drawAgent(ctx,render[m],t,render[m].id===selectedId&&!render[m].leaving,true)}
}
if(room.deskCache){var dc=room.deskCache;ctx.drawImage(dc.img,room.ox+dc.x,room.oy+dc.y,dc.w,dc.h)}
drawScreens(ctx,room,t);for(var n=0;n<render.length;n++){var post=render[n].pose!=="seated"&&render[n].pose!=="walk";if(post){drawAgent(ctx,render[n],t,render[n].id===selectedId&&!render[n].leaving,false)}
}
for(var p=0;p<render.length;p++){var pr=render[p];if(pr.pose==="seated"){var sf=agentFeet(pr);ctx.globalAlpha=pr.alpha;drawSeatedArms(ctx,pr,t,sf.x,sf.y,pr.id===selectedId?"#7dd3fc":"#05080d");ctx.globalAlpha=1}
if((pr.pose==="seated"||pr.pose==="walk")&&pr.id===selectedId&&!pr.leaving){drawAgentRing(ctx,pr,t)}
}
}
ctx.restore();drawParticles(t);drawBadges(t);drawLabels()}

function pointFromEvent(e){var r;try{r=canvas.getBoundingClientRect()}
catch(err){r=bounds}
return{x:e.clientX-r.left,y:e.clientY-r.top}
}

function agentHitAt(x,y){var best=null;var bestY=-Infinity;var z=view.z;for(var i=rooms.length;i-- >0;){var room=rooms[i];var arr=room.agents;for(var j=arr.length;j-- >0;){var a=arr[j];if(a.leaving)continue;var f=agentFeet(a);var sx=(f.x-view.x)*z+W/2;var sy=(f.y-view.y)*z+H/2;var hw=Math.max(10,11*z);var top=sy-Math.max(26,34*z);if(x>=sx-hw&&x<=sx+hw&&y>=top&&y<=sy+3){if(sy>bestY){bestY=sy;best={type:"agent",agentId:a.id,workspaceId:room.id}
}
}
}
}
return best}

function roomHitAt(x,y){var roomBest=null;var roomBestY=-Infinity;for(var i=0;i<rooms.length;i++){var room=rooms[i];if(!roomVisible(room))continue;var rect=room.labelRect;if(rect&&x>=rect.x&&x<=rect.x+rect.w&&y>=rect.y&&y<=rect.y+rect.h){if(room.oy>roomBestY){roomBestY=room.oy;roomBest=room}
continue}
var wx=(x-W/2)/view.z+view.x;var wy=(y-H/2)/view.z+view.y;var rxp=wx-room.ox;var ryp=wy-room.oy;var hit=inPoly(rxp,ryp,[-28,-140,280,14,28,140,-280,-14])||inPoly(rxp,ryp,[-280,-14,28,140,28,158,-280,4])||inPoly(rxp,ryp,[28,140,280,14,280,32,28,158]);if(hit&&room.oy>roomBestY){roomBestY=room.oy;roomBest=room}
}
if(!roomBest)return null;return{type:"room",workspaceId:roomBest.id}
}

function hitTest(x,y){var a=agentHitAt(x,y);if(a)return a;return roomHitAt(x,y)}

function emitSelect(hit){if(onSelect)onSelect(hit)}

function selectAt(x,y){var hit=hitTest(x,y);if(hit&&hit.type==="agent")selectedId=hit.agentId;else selectedId=null;emitSelect(hit)}

function updateHover(x,y){if(destroyed)return;var hit=hitTest(x,y);var key=hit?hit.type==="agent"?"a:"+hit.agentId:"r:"+hit.workspaceId:"";if(key!==hoverKey){hoverKey=key;if(onHover)onHover(hit)}
canvas.style.cursor=hit?"pointer":"grab"}

function clearHover(){if(hoverKey!==""){hoverKey="";if(onHover)onHover(null)}
canvas.style.cursor="grab"}

function onPointerDown(e){if(destroyed)return;if(e.pointerType==="mouse"&&e.button!==0)return;var p=pointFromEvent(e);pointers.set(e.pointerId,{x:p.x,y:p.y}
);try{canvas.setPointerCapture(e.pointerId)}
catch(err){}
try{canvas.focus({preventScroll:true}
)}
catch(err2){try{canvas.focus()}
catch(err3){}
}
if(pointers.size===1){downInfo={x:p.x,y:p.y}
;panStart={x:target.x,y:target.y,z:target.z,px:p.x,py:p.y}
;pinch=null}
else if(pointers.size===2){downInfo=null;panStart=null;startPinch()}
canvas.style.cursor="grabbing";if(e.pointerType!=="mouse"){try{e.preventDefault()}
catch(err4){}
}
}

function startPinch(){var arr=[];pointers.forEach(function(v){arr.push(v)}
);if(arr.length<2){pinch=null;return}
var mx=(arr[0].x+arr[1].x)/2;var my=(arr[0].y+arr[1].y)/2;var dx=arr[1].x-arr[0].x;var dy=arr[1].y-arr[0].y;pinch={d:Math.max(1,Math.sqrt(dx*dx+dy*dy)),z:target.z,wx:(mx-W/2)/target.z+target.x,wy:(my-H/2)/target.z+target.y}
}

function onPointerMove(e){if(destroyed)return;var p=pointFromEvent(e);if(!pointers.has(e.pointerId)){if(pointers.size===0)updateHover(p.x,p.y);return}
pointers.set(e.pointerId,{x:p.x,y:p.y}
);if(pointers.size>=2){if(!pinch)startPinch();if(pinch){var arr=[];pointers.forEach(function(v){arr.push(v)}
);if(arr.length>=2){var mx=(arr[0].x+arr[1].x)/2;var my=(arr[0].y+arr[1].y)/2;var dx=arr[1].x-arr[0].x;var dy=arr[1].y-arr[0].y;var dist=Math.max(1,Math.sqrt(dx*dx+dy*dy));var nz=clamp(pinch.z*(dist/pinch.d),.3,2.2);target.z=nz;target.x=pinch.wx-(mx-W/2)/nz;target.y=pinch.wy-(my-H/2)/nz;userMoved=true}
}
downInfo=null;if(e.pointerType!=="mouse"){try{e.preventDefault()}
catch(err){}
}
}
else if(panStart){var dxm=p.x-panStart.px;var dym=p.y-panStart.py;if(downInfo&&Math.abs(p.x-downInfo.x)<6&&Math.abs(p.y-downInfo.y)<6){}
if(Math.abs(dxm)>.5||Math.abs(dym)>.5){target.x=panStart.x-dxm/panStart.z;target.y=panStart.y-dym/panStart.z;userMoved=true;canvas.style.cursor="grabbing"}
if(e.pointerType!=="mouse"){try{e.preventDefault()}
catch(err2){}
}
}
}

function onPointerUp(e){if(destroyed)return;var p=pointFromEvent(e);var click=downInfo&&pointers.has(e.pointerId)&&Math.abs(p.x-downInfo.x)<6&&Math.abs(p.y-downInfo.y)<6&&pointers.size===1;pointers.delete(e.pointerId);try{canvas.releasePointerCapture(e.pointerId)}
catch(err){}
if(pointers.size===0){downInfo=null;panStart=null;pinch=null;if(click)selectAt(p.x,p.y);updateHover(p.x,p.y)}
else if(pointers.size===1){var only=null;pointers.forEach(function(v){only=v}
);if(only){panStart={x:target.x,y:target.y,z:target.z,px:only.x,py:only.y}
}
downInfo=null;pinch=null}
}

function onPointerCancel(e){pointers.delete(e.pointerId);panStart=null;pinch=null;downInfo=null;try{canvas.releasePointerCapture(e.pointerId)}
catch(err){}
canvas.style.cursor="grab"}

function onWheel(e){if(destroyed)return;try{e.preventDefault()}
catch(err){}
var p=pointFromEvent(e);var delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?H:1);var factor=Math.exp(-delta*.0016);factor=clamp(factor,.72,1.38);zoomAt(p.x,p.y,factor)}

function visibleAgentHits(){var out=[];for(var i=0;i<rooms.length;i++){var room=rooms[i];if(!roomVisible(room))continue;for(var j=0;j<room.agents.length;j++){var a=room.agents[j];out.push({type:"agent",agentId:a.id,workspaceId:room.id}
)}
}
return out}

function onKeyDown(e){if(destroyed)return;if(typeof document!=="undefined"&&document.activeElement!==canvas)return;if(e.metaKey||e.ctrlKey||e.altKey)return;var k=e.key;var handled=true;var step=84/target.z;if(k==="ArrowLeft"){target.x-=step;userMoved=true}
else if(k==="ArrowRight"){target.x+=step;userMoved=true}
else if(k==="ArrowUp"){target.y-=step;userMoved=true}
else if(k==="ArrowDown"){target.y+=step;userMoved=true}
else if(k==="+"||k==="="){zoomAt(W/2,H/2,1.2)}
else if(k==="-"||k==="_"){zoomAt(W/2,H/2,1/1.2)}
else if(k==="0"){fitAllView(false)}
else if(k==="["||k==="]"){var list=visibleAgentHits();if(!list.length){selectedId=null;emitSelect(null)}
else{var idx=-1;for(var i=0;i<list.length;i++){if(list[i].agentId===selectedId){idx=i;break}
}
if(idx<0)idx=k==="]"?0:list.length-1;else idx=(idx+(k==="]"?1:-1)+list.length)%list.length;selectedId=list[idx].agentId;emitSelect(list[idx])}
}
else handled=false;if(handled)e.preventDefault()}

function onVisibility(){lastFrame=0}

function onLeave(){if(pointers.size===0)clearHover()}

function frame(ts){if(destroyed)return;rafId=requestAnimationFrame(frame);var t=typeof ts==="number"?ts:nowMs();var hidden=typeof document!=="undefined"&&document.hidden;if(hidden){if(lastFrame&&t-lastFrame<66)return}
var dt=lastTime?(t-lastTime)/1e3:0;lastTime=t;lastFrame=t;if(reduced){view.x=target.x;view.y=target.y;view.z=target.z}
else{view.x+=(target.x-view.x)*.14;view.y+=(target.y-view.y)*.14;view.z+=(target.z-view.z)*.14;if(Math.abs(target.x-view.x)<.01)view.x=target.x;if(Math.abs(target.y-view.y)<.01)view.y=target.y;if(Math.abs(target.z-view.z)<4e-4)view.z=target.z}
updateAgents(t,dt);draw(t)}
var ro=null;if(typeof ResizeObserver!=="undefined"){try{ro=new ResizeObserver(function(){resize()}
);ro.observe(canvas)}
catch(e){ro=null}
}
window.addEventListener("resize",resize);if(typeof document!=="undefined")document.addEventListener("visibilitychange",onVisibility);canvas.addEventListener("pointerdown",onPointerDown);canvas.addEventListener("pointermove",onPointerMove);canvas.addEventListener("pointerup",onPointerUp);canvas.addEventListener("pointercancel",onPointerCancel);canvas.addEventListener("pointerleave",onLeave);canvas.addEventListener("wheel",onWheel,{passive:false}
);canvas.addEventListener("keydown",onKeyDown);resize();rafId=requestAnimationFrame(frame);return{setState,setSelectedAgent,fitAll:function(){if(!destroyed)fitAllView(false)}
,focusAgent:function(id,offsetY){if(destroyed)return;var rec=agentById[String(id)];if(!rec)return;target.x=rec.room.ox+lx(rec.x,rec.y);target.y=rec.room.oy+ly(rec.x,rec.y)-14;target.z=1.45;if(typeof offsetY==="number"&&offsetY!==0)target.y-=offsetY/target.z;userMoved=true}
,focusWorkspace:function(id){if(destroyed)return;var room=roomById[String(id)];if(!room)return;target.x=room.ox;target.y=room.oy+8;target.z=1.1;userMoved=true}
,setReducedMotion,destroy:function(){if(destroyed)return;destroyed=true;if(rafId)cancelAnimationFrame(rafId);rafId=0;if(ro){try{ro.disconnect()}
catch(e){}
}
window.removeEventListener("resize",resize);if(typeof document!=="undefined")document.removeEventListener("visibilitychange",onVisibility);canvas.removeEventListener("pointerdown",onPointerDown);canvas.removeEventListener("pointermove",onPointerMove);canvas.removeEventListener("pointerup",onPointerUp);canvas.removeEventListener("pointercancel",onPointerCancel);canvas.removeEventListener("pointerleave",onLeave);canvas.removeEventListener("wheel",onWheel);canvas.removeEventListener("keydown",onKeyDown);canvas.style.touchAction=prevTouch;canvas.style.display=prevDisplay;canvas.style.cursor=prevCursor;canvas.style.background=prevBackground;canvas.style.maskImage=prevMask;canvas.style.webkitMaskImage=prevWebkitMask;if(prevTabIndex===null)canvas.removeAttribute("tabindex");else canvas.setAttribute("tabindex",prevTabIndex);for(var i=0;i<rooms.length;i++){rooms[i].cache=null;rooms[i].deskCache=null;rooms[i].agents=[];rooms[i].leavers=[];rooms[i].render=[]}
rooms=[];roomById=Object.create(null);agentById=Object.create(null);pointers.clear()}
}
}
window.IsoSpace={create}
}
)();

