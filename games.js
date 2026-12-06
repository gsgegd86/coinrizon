/* Coinrizon demo games — BTC 28 and ETH 10 round engine.
   Demo only: play money, simulated price feed, no real money anywhere. */
(function(){
'use strict';

var LS_G='cz_global_v3', LS_A='cz_acct_v3:';

/* demo networks: play money only, no address is ever collected or shown */
var NET={
  'usdt-trc20':{id:'usdt-trc20', label:'USDT (TRC20)', unit:'USDT', minDeposit:30, minWithdraw:30},
  'trx':{id:'trx', label:'TRX (TRON)', unit:'TRX', minDeposit:300, minWithdraw:300},
  'vodafone-cash':{id:'vodafone-cash', label:'Vodafone Cash', unit:'EGP', minDeposit:100, minWithdraw:100}
};
function netOf(label){
  var k=Object.keys(NET), i;
  for(i=0;i<k.length;i++){ if(NET[k[i]].label===label) return NET[k[i]]; }
  return NET['usdt-trc20'];
}
function blankAcct(){ return {bal:0, orders:{btc:[],eth:[]}, draws:{btc:[],eth:[]}, lastOrder:{btc:null,eth:null}}; }
function sessionEmail(){
  try{ var s=JSON.parse(localStorage.getItem('cz_session_v1')); if(s&&s.email) return s.email; }catch(e){}
  return 'guest@coinrizon.demo';
}
function loadGlobal(){
  var g=null;
  try{ g=JSON.parse(localStorage.getItem(LS_G)); }catch(e){}
  if(!g||!g.settings) g={settings:{btc:true,eth:true,min:1}, deposits:[], withdrawals:[], news:[]};
  if(!g.deposits) g.deposits=[];
  if(!g.withdrawals) g.withdrawals=[];
  if(!g.news) g.news=[];
  if(!g.settings) g.settings={btc:true,eth:true,min:1};
  return g;
}
function acctFor(email){
  var a=null;
  try{ a=JSON.parse(localStorage.getItem(LS_A+email)); }catch(e){}
  if(!a||a.bal==null) a=blankAcct();
  if(!a.orders) a.orders={btc:[],eth:[]};
  if(!a.orders.btc) a.orders.btc=[];
  if(!a.orders.eth) a.orders.eth=[];
  if(!a.draws) a.draws={btc:[],eth:[]};
  if(!a.draws.btc) a.draws.btc=[];
  if(!a.draws.eth) a.draws.eth=[];
  if(!a.lastOrder) a.lastOrder={btc:null,eth:null};
  return a;
}
function saveAcct(email,a){
  try{ localStorage.setItem(LS_A+email, JSON.stringify({bal:a.bal,orders:a.orders,draws:a.draws,lastOrder:a.lastOrder})); }catch(e){}
}
var G=loadGlobal();
var S=acctFor(sessionEmail());
S.settings=G.settings; S.deposits=G.deposits; S.withdrawals=G.withdrawals; S.news=G.news;
function creditAccount(email,delta){
  var a=acctFor(email);
  a.bal=Math.max(0,Math.round((a.bal+delta)*100)/100);
  saveAcct(email,a);
  if(email===sessionEmail()) S.bal=a.bal;
  return a.bal;
}
function seedDraws(){
  ['btc','eth'].forEach(function(key){
    if(S.draws[key] && S.draws[key].length) return;
    S.draws[key]=[];
    var g=GAMES[key];
    for(var i=12;i>=1;i--){
      var at=Date.now()-i*60000;
      var p=+(g.start+(Math.random()-0.5)*g.step*30).toFixed(g.dec);
      var d=(p.toFixed(g.dec).replace('.','')).split('').map(Number);
      var last=key==='btc'?d.slice(-3):[d[d.length-1]];
      S.draws[key].push({issue:issueOf(at),price:p,digits:last,num:last.reduce(function(a,b){return a+b;},0),period:1,at:at,seed:true});
    }
  });
  save();
}
function save(){
  saveAcct(sessionEmail(),S);
  try{ localStorage.setItem(LS_G, JSON.stringify(G)); }catch(e){}
}
function toast(t){ if(window.__czToast) window.__czToast(t); }

var GAMES={
  btc:{key:'btc',name:'BTC 28',pair:'BTC/USDT',tag:'GAME',dec:2,price:46650.00,step:9,start:46650,
    types:[{k:'big',label:'Big',odds:1.95},{k:'small',label:'Small',odds:1.95},
           {k:'odd',label:'Odd',odds:1.95},{k:'even',label:'Even',odds:1.95},
           {k:'bigodd',label:'Big Odd',odds:3.80},{k:'smallodd',label:'Small Odd',odds:3.80},
           {k:'bigeven',label:'Big Even',odds:3.80},{k:'smalleven',label:'Small Even',odds:3.80}]},
  eth:{key:'eth',name:'ETH 10',pair:'ETH/USDT',tag:'SPORTS',dec:1,price:1445.2,step:0.35,start:1445.2,
    types:[{k:'red',label:'Red',odds:1.95},{k:'purple',label:'Purple',odds:4.87},{k:'green',label:'Green',odds:1.95},
           {k:'big',label:'Big',odds:1.95},{k:'small',label:'Small',odds:1.95},
           {k:'d0',label:'0',odds:9.5},{k:'d1',label:'1',odds:9.5},{k:'d2',label:'2',odds:9.5},
           {k:'d3',label:'3',odds:9.5},{k:'d4',label:'4',odds:9.5},{k:'d5',label:'5',odds:9.5},
           {k:'d6',label:'6',odds:9.5},{k:'d7',label:'7',odds:9.5},{k:'d8',label:'8',odds:9.5},
           {k:'d9',label:'9',odds:9.5}]}
};

/* ---------- round maths ---------- */
function digitsOf(g){
  var s=g.price.toFixed(g.dec).replace('.','');
  return s.split('').map(Number);
}
function btcResult(){
  var d=digitsOf(GAMES.btc), last=d.slice(-3);
  return {num:last.reduce(function(a,b){return a+b;},0), digits:last};
}
function ethResult(){
  var d=digitsOf(GAMES.eth), last=d[d.length-1];
  return {num:last, digits:[last]};
}
function catsOf(key,num){
  var out={};
  if(key==='btc'){
    out.big=num>=14; out.small=num<=13; out.odd=num%2===1; out.even=num%2===0;
    out.bigodd=out.big&&out.odd; out.smallodd=out.small&&out.odd;
    out.bigeven=out.big&&out.even; out.smalleven=out.small&&out.even;
  }else{
    out.red=num%2===0; out.green=num%2===1; out.purple=(num===0||num===5);
    out.big=num>=5; out.small=num<=4; out.d0=num===0; out.d1=num===1; out.d2=num===2;
    out.d3=num===3; out.d4=num===4; out.d5=num===5; out.d6=num===6; out.d7=num===7;
    out.d8=num===8; out.d9=num===9;
  }
  return out;
}
function pad(n,w){ var s=String(n); while(s.length<w) s='0'+s; return s; }
function issueOf(ts){
  var d=new Date(ts);
  var day=d.getFullYear()+pad(d.getMonth()+1,2)+pad(d.getDate(),2);
  var mins=d.getHours()*60+d.getMinutes();
  return day+pad(mins,4);
}
function roundOf(period){
  var ms=period*60000, now=Date.now();
  var idx=Math.floor(now/ms);
  var drawAt=(idx+1)*ms;
  return {idx:idx, drawAt:drawAt, left:drawAt-now};
}
function uid(){ return 'CZ'+String(Date.now()).slice(-9)+Math.floor(Math.random()*90+10); }

/* ---------- state per view ---------- */
var V={key:null,period:1,sel:null,amount:null,price:null,drawAt:null,idx:null,timer:null};

function pushDraw(key,period,rec){
  S.draws[key].unshift({issue:rec.issue,price:rec.price,digits:rec.digits,num:rec.num,period:period,at:rec.at});
  if(S.draws[key].length>60) S.draws[key].length=60;
}

function settleRound(key,period,closePrice,at){
  var g=GAMES[key];
  var res = key==='btc' ? btcResult() : ethResult();
  var rec={issue:issueOf(at), price:closePrice, digits:res.digits, num:res.num, at:at};
  pushDraw(key,period,rec);
  var cats=catsOf(key,res.num);
  S.orders[key].forEach(function(o){
    if(o.status!=='pending'||o.issue!==rec.issue||o.period!==period) return;
    var won = !!cats[o.type];
    o.status='settled'; o.result=res.num; o.price=closePrice; o.digits=res.digits;
    if(won){ o.pl=o.stake*(o.odds-1); S.bal+=o.stake*o.odds; }
    else { o.pl=-o.stake; }
  });
  save();
  return rec;
}

/* ---------- price tick ---------- */
function tickPrice(key){
  var g=GAMES[key];
  var drift=(Math.random()-0.5)*g.step;
  g.price=Math.max(g.start*0.85, Math.min(g.start*1.15, g.price+drift));
}

/* ---------- styles ---------- */
function injectStyle(){
  if(document.getElementById('czg-style')) return;
  var css=[
  '.g-head{display:flex;align-items:center;gap:8px;margin:12px 12px 0;font-size:12px}',
  '.g-head .ci{width:22px;height:22px;border-radius:50%;background:linear-gradient(135deg,#2f6bff,#1e4fd8);display:grid;place-items:center;font-size:11px;font-weight:700;color:#fff}',
  '.g-head b{font-weight:600}.g-head .pct{color:#22c55e;font-size:11px}.g-head .px{margin-inline-start:auto;font-weight:600}',
  '.g-pan{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:9px 12px 0}',
  '.g-p{background:var(--card);border:1px solid var(--line);border-radius:9px;padding:8px 10px;min-height:66px}',
  '.g-p .l{font-size:9.5px;color:var(--mut)}.g-p .v{font-size:15px;font-weight:600;margin-top:2px;letter-spacing:.2px}',
  '.g-p .d{font-size:10px;color:#9fc0ff;margin-top:2px}',
  '.g-chips{display:flex;gap:4px;margin-top:5px;flex-wrap:wrap}',
  '.g-chips b{font-size:9px;font-weight:600;border:1px solid var(--line);border-radius:4px;padding:1px 5px;color:#8fb0ff}',
  '.g-chips b.on{background:rgba(47,107,255,.22);border-color:var(--green);color:#fff}',
  '.g-cd .t{font-size:26px;font-weight:700;letter-spacing:1px;line-height:1.05;margin-top:2px;color:#fff}',
  '.g-cd .t.hot{color:#ff6b7a}',
  '.g-cd .iss{font-size:9px;color:var(--mut);margin-top:3px}',
  '.g-chart{position:relative;margin:9px 12px 0;border:1px solid var(--line);border-radius:9px;overflow:hidden;background:#06121f}',
  '.g-chart canvas{display:block;width:100%;height:150px}',
  '.g-ov{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none}',
  '.g-ov .s{font-size:34px;font-weight:700;color:#ff4d5e;text-shadow:0 2px 12px rgba(0,0,0,.7)}',
  '.g-ov .c{font-size:10px;color:#dbe9ff;text-align:center}',
  '.g-bar{display:flex;align-items:center;gap:8px;margin:9px 12px 0;background:var(--card);border:1px solid var(--line);border-radius:9px;padding:7px 10px;font-size:10.5px}',
  '.g-bar .rules{border:1px solid var(--line);border-radius:5px;padding:3px 7px;color:#cfe0ff}',
  '.g-bar .bal{margin-inline-start:auto;display:flex;flex-direction:column;align-items:flex-end;line-height:1.15}',
  '.g-bar .bal b{font-size:11.5px}.g-bar .bal small{font-size:9px;color:var(--mut)}',
  '.g-bar .sim{display:flex;align-items:center;gap:4px;font-size:9px;color:#9fb6d4}',
  '.g-bar .sw{width:26px;height:15px;border-radius:8px;background:var(--green);position:relative}',
  '.g-bar .sw:after{content:"";position:absolute;right:2px;top:2px;width:11px;height:11px;border-radius:50%;background:#fff}',
  '.g-row{display:flex;align-items:center;gap:6px;margin:9px 12px 0;font-size:11px;color:#a9c4b6}',
  '.g-row b{font-weight:600;border:1px solid var(--line);border-radius:6px;padding:5px 10px;color:#cfe0ff;font-size:10.5px}',
  '.g-row b.on{background:#0a2340;border-color:var(--green);color:#fff}',
  '.g-lbl{margin:11px 12px 6px;font-size:11px;color:#a9c4b6}',
  '.g-types{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 12px}',
  '.g-types b{border:1px solid var(--line);border-radius:7px;padding:7px 2px;text-align:center;font-size:10.5px;font-weight:600;color:#dff3e8;line-height:1.25}',
  '.g-types b i{display:block;font-style:normal;font-size:9px;color:var(--green3);margin-top:2px}',
  '.g-types b.on{background:#0a2340;border-color:var(--green)}',
  '.g-colors{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:0 12px}',
  '.g-colors b{border:1px solid var(--line);border-radius:8px;padding:8px 4px;text-align:center;font-size:11px;font-weight:600}',
  '.g-colors b i{display:block;font-style:normal;font-size:9px;color:var(--green3);margin-top:2px}',
  '.g-colors b.on{background:#0a2340;border-color:var(--green)}',
  '.g-digits{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:0 12px}',
  '.g-digits b{border:1px solid var(--line);border-radius:7px;padding:7px 2px;text-align:center;font-size:11px;font-weight:600}',
  '.g-digits b i{display:block;font-style:normal;font-size:8.5px;color:var(--green3);margin-top:1px}',
  '.g-digits b.on{background:#0a2340;border-color:var(--green)}',
  '.g-hist{display:flex;gap:3px;overflow:hidden;margin:9px 12px 0;font-size:9.5px}',
  '.g-hist span{width:16px;height:16px;border-radius:3px;display:grid;place-items:center;background:#0a1a2e;color:#9fb6d4;flex:0 0 auto}',
  '.g-hist span.red{background:rgba(255,77,94,.25);color:#ffb3bb}',
  '.g-hist span.green{background:rgba(34,197,94,.22);color:#a9f0c2}',
  '.g-hist span.purple{background:rgba(168,85,247,.25);color:#e2c8ff}',
  '.g-q{display:flex;align-items:center;gap:6px;margin:10px 12px 0}',
  '.g-q .in{flex:1;display:flex;align-items:center;gap:6px;background:#0a2340;border:1px solid var(--line);border-radius:7px;padding:8px 10px}',
  '.g-q input{flex:1;background:none;border:0;outline:none;color:#fff;font-size:11.5px;font-family:inherit;width:100%}',
  '.g-q .chip{font-size:10px;color:#cfe0ff;border:1px solid var(--line);border-radius:5px;padding:4px 6px}',
  '.g-q .chip:active{background:#0a2340}',
  '.g-tt{display:flex;gap:16px;margin:13px 14px 0;font-size:12px;color:#a9c4b6}',
  '.g-tt b{color:#fff;font-weight:600;border-bottom:2px solid var(--green);padding-bottom:4px}',
  '.g-go{display:block;width:calc(100% - 24px);margin:10px 12px 0;text-align:center;background:var(--green);color:#fff;font-size:13px;font-weight:700;border:0;border-radius:9px;padding:11px}',
  '.g-ord{margin:9px 12px 0;border:1px solid var(--line);border-radius:9px;background:var(--card);padding:9px 10px;font-size:10px;color:#a9c4b6}',
  '.g-ord .t{display:flex;align-items:center;gap:6px;font-size:11px;color:#fff;margin-bottom:6px}',
  '.g-ord .t em{font-style:normal;font-size:9px;border:1px solid var(--line);border-radius:4px;padding:1px 5px;color:#8fb0ff}',
  '.g-ord .t span{margin-inline-start:auto;font-size:9px}',
  '.g-ord .r{display:flex;justify-content:space-between;padding:2px 0}',
  '.g-ord .r b{color:#e9f4ee;font-weight:600}',
  '.g-win{color:#22c55e}.g-lose{color:#ff6b7a}',
  '.g-tbl{width:calc(100% - 24px);border-collapse:collapse;margin:8px 12px 0;font-size:10px}',
  '.g-tbl th{color:#7f9a8d;font-weight:500;text-align:left;padding:5px 4px;border-bottom:1px solid var(--line)}',
  '.g-tbl td{padding:5px 4px;border-bottom:1px solid rgba(47,107,255,.08);color:#dff3e8}',
  '.g-rules{margin:12px 14px 0;font-size:11px;color:#c8d8ee;line-height:1.6}',
  '.g-rules h3{font-size:13px;margin:14px 0 6px;color:#fff}',
  '.g-rules p{margin:0 0 8px}',
  '.g-rules code{color:#9fc0ff;font-family:inherit}'
  ].join('');
  var st=document.createElement('style'); st.id='czg-style'; st.textContent=css;
  document.head.appendChild(st);
}

/* ---------- helpers for views ---------- */
function balStr(){ return S.bal.toFixed(2); }
function catsLabel(key,num){
  var c=catsOf(key,num), out=[];
  if(key==='btc'){
    out.push(c.big?'Big':'Small'); out.push(c.odd?'Odd':'Even');
    out.push((c.big?'Big ':'Small ')+(c.odd?'Odd':'Even'));
  }else{
    if(c.purple) out.push('Purple'); else out.push(c.red?'Red':'Green');
    out.push(c.big?'Big':'Small'); out.push('Digit '+num);
  }
  return out;
}
function lastDraw(key){
  var d=S.draws[key][0];
  if(d) return d;
  // seeded placeholder so the panel is never empty
  var g=GAMES[key];
  var seedPrice=+(g.start+(Math.random()-0.5)*g.step*40).toFixed(g.dec);
  var digits=(seedPrice.toFixed(g.dec).replace('.','')).split('').map(Number);
  var last=key==='btc'?digits.slice(-3):[digits[digits.length-1]];
  var num=last.reduce(function(a,b){return a+b;},0);
  return {issue:issueOf(Date.now()), price:seedPrice, digits:last, num:num, at:Date.now(), seed:true};
}
function fmtTime(ts){
  var d=new Date(ts);
  function p(n){return String(n).padStart(2,'0');}
  return p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds())+' '+p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
}
function clockStr(ms){
  var s=Math.max(0,Math.floor(ms/1000));
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}

/* ---------- the ticket view ---------- */
function gameView(key){
  var g=GAMES[key], d=lastDraw(key), cats=catsOf(key,d.num);
  var head='<div class="g-head"><div class="ci">'+g.name.slice(0,1)+'</div><b>'+g.pair+'</b>'+
    '<span class="pct" id="gPct">+0.00%</span><span class="px" id="gPx">'+g.price.toFixed(g.dec)+'</span></div>';
  var panels='<div class="g-pan">'+
    '<div class="g-p"><div class="l">Last Draw Res: <span id="gLast">'+d.price.toFixed(g.dec)+'</span></div>'+
      '<div class="v" id="gDigits">'+(key==='btc'? d.digits.join(' + ')+' = '+d.num : '= '+d.num)+'</div>'+
      '<div class="g-chips" id="gChips">'+catsLabel(key,d.num).map(function(x){return '<b class="on">'+x+'</b>';}).join('')+'</div></div>'+
    '<div class="g-p g-cd"><div class="l" id="gPeriodLbl">1Min</div><div class="t" id="gClock">00:00</div>'+
      '<div class="iss">Issue No.<span id="gIssue">—</span></div></div>'+
  '</div>';
  var mid;
  if(key==='btc'){
    mid='<div class="g-chart"><canvas id="gCanvas" width="760" height="300"></canvas>'+
      '<div class="g-ov"><div style="text-align:center"><div class="s" id="gOv">--</div><div class="c">Countdown to the draw</div></div></div></div>';
  }else{
    mid='<div class="g-lbl" style="margin-top:10px">Last 20 draws:</div>'+
      '<div class="g-hist" id="gHist"></div>'+
      '<div class="g-chart" style="background:#06121f;height:104px">'+
      '<div style="position:absolute;inset:0;display:grid;place-items:center"><div style="text-align:center">'+
      '<div style="font-size:30px;font-weight:700;color:#ff4d5e;text-shadow:0 2px 12px rgba(0,0,0,.7)" id="gOv">--</div>'+
      '<div style="font-size:10px;color:#dbe9ff">Countdown to the draw</div></div></div></div>';
  }
  var bar='<div class="g-bar"><a class="rules" href="#/'+(key==='btc'?'btcRules':'ethRules')+'">☰ Rules</a>'+
    '<span class="bal"><b><span id="gBal">'+balStr()+'</span> USDT</b><small id="gPl">Play money</small></span>'+
    '<span class="sim">Simulation <i class="sw"></i></span></div>';
  var row='<div class="g-row"><span>Time:</span><b class="on" data-p="1">1Min</b><b data-p="3">3Min</b><b data-p="5">5Min</b>'+
    '<span style="margin-inline-start:auto;font-size:10px;color:#7f9a8d" id="gPeriodTag">Period ›</span></div>';
  var sel;
  if(key==='btc'){
    sel='<div class="g-lbl">Select the type:</div><div class="g-types" id="gSel">'+
      g.types.map(function(t){return '<b data-t="'+t.k+'">'+t.label+'<i>'+t.odds.toFixed(2)+'X</i></b>';}).join('')+'</div>';
  }else{
    var colors=g.types.filter(function(t){return ['red','purple','green'].indexOf(t.k)>=0;});
    var digits=g.types.filter(function(t){return /^d[0-9]$/.test(t.k);});
    var sizes=g.types.filter(function(t){return ['big','small'].indexOf(t.k)>=0;});
    sel='<div class="g-lbl">Choose Color:</div><div class="g-colors" id="gSelC">'+
      colors.map(function(t){return '<b data-t="'+t.k+'">'+t.label+'<i>X '+t.odds.toFixed(2)+'</i></b>';}).join('')+'</div>'+
      '<div class="g-lbl">Choose Number:</div><div class="g-digits" id="gSelD">'+
      digits.map(function(t){return '<b data-t="'+t.k+'">'+t.k.slice(1)+'<i>9.5X</i></b>';}).join('')+'</div>'+
      '<div class="g-lbl">Choose Size:</div><div class="g-types" id="gSelS" style="grid-template-columns:repeat(2,1fr)">'+
      sizes.map(function(t){return '<b data-t="'+t.k+'">'+t.label+'<i>'+t.odds.toFixed(2)+'X</i></b>';}).join('')+'</div>';
  }
  var qty='<div class="g-q"><div class="in"><input id="gAmt" placeholder="Enter Quantity" inputmode="decimal"></div>'+
    '<span class="chip" data-amt="min">min</span><span class="chip" data-amt="2.5">X2.5</span>'+
    '<span class="chip" data-amt="3">X3</span><span class="chip" data-amt="all">All</span></div>';
  var tt='<div class="g-tt"><b>Trade</b><a href="#/'+(key==='btc'?'btcRec':'ethRec')+'">My Order</a></div>';
  return head+panels+mid+bar+row+sel+qty+
    '<div id="gMsg" style="margin:8px 12px 0;font-size:10px;color:#9fc0ff;min-height:14px"></div>'+
    '<button class="g-go" id="gGo">Trade</button>'+tt+
    '<div id="gOrders"></div>'+
    '<div style="height:14px"></div>'+tabbar('');
}

/* ---------- paint ---------- */
var candles=[];
function seedCandles(price){
  candles=[]; var p=price;
  for(var i=0;i<44;i++){ var o=p, c=o+(Math.random()-0.5)*10; candles.push({o:o,c:c,h:Math.max(o,c)+Math.random()*5,l:Math.min(o,c)-Math.random()*5}); p=c; }
}
function drawChart(key){
  var cv=document.getElementById('gCanvas'); if(!cv) return;
  var g=GAMES[key], ctx=cv.getContext('2d'), W=cv.width, H=cv.height, padR=90;
  ctx.clearRect(0,0,W,H);
  var mn=Infinity,mx=-Infinity;
  candles.forEach(function(k){mn=Math.min(mn,k.l);mx=Math.max(mx,k.h);});
  var pad=(mx-mn)*0.1||1; mn-=pad; mx+=pad;
  function Y(v){ return H-((v-mn)/(mx-mn))*H*0.9-H*0.05; }
  ctx.font='13px "DejaVu Sans Mono",monospace'; ctx.textAlign='left';
  for(var i=0;i<4;i++){
    var val=mn+(mx-mn)*i/3, y=Y(val);
    ctx.strokeStyle='rgba(255,255,255,.06)'; ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W-padR,y); ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle='#5f8474'; ctx.fillText(val.toFixed(g.dec===1?1:0), W-padR+8, y+5);
  }
  var gap=(W-padR)/candles.length, bw=gap*0.62;
  candles.forEach(function(k,i){
    var x=i*gap+gap/2, up=k.c>=k.o;
    ctx.strokeStyle=up?'#22c55e':'#ff4d5e'; ctx.fillStyle=up?'#22c55e':'#ff4d5e';
    ctx.beginPath(); ctx.moveTo(x,Y(k.h)); ctx.lineTo(x,Y(k.l)); ctx.lineWidth=1.6; ctx.stroke();
    var y1=Y(Math.max(k.o,k.c)), y2=Y(Math.min(k.o,k.c));
    ctx.fillRect(x-bw/2,y1,bw,Math.max(2,y2-y1));
  });
  var last=candles[candles.length-1];
  if(last){
    ctx.fillStyle='#2f6bff'; ctx.fillRect(W-padR+2,Y(last.c)-11,padR-4,21);
    ctx.fillStyle='#fff'; ctx.font='bold 13px "DejaVu Sans Mono",monospace';
    ctx.fillText(last.c.toFixed(g.dec), W-padR+7, Y(last.c)+4);
  }
}

function paint(key){
  var g=GAMES[key];
  var px=document.getElementById('gPx'); if(px) px.textContent=g.price.toFixed(g.dec);
  var pct=document.getElementById('gPct');
  if(pct){ var ch=(g.price-g.start)/g.start*100; pct.textContent=(ch>=0?'+':'')+ch.toFixed(2)+'%'; pct.style.color=ch>=0?'#22c55e':'#ff4d5e'; }
  var left=V.drawAt-Date.now();
  var cl=document.getElementById('gClock');
  if(cl){ cl.textContent=clockStr(left); cl.className='t'+(left<10000?' hot':''); }
  var ov=document.getElementById('gOv'); if(ov) ov.textContent=Math.max(0,Math.ceil(left/1000))+'s';
  var iss=document.getElementById('gIssue'); if(iss) iss.textContent=issueOf(V.drawAt);
  var bal=document.getElementById('gBal'); if(bal) bal.textContent=balStr();
  var cvs=document.getElementById('gCanvas');
  if(cvs&&key==='btc'){
    var lastC=candles[candles.length-1];
    if(lastC){ lastC.c=g.price; lastC.h=Math.max(lastC.h,g.price); lastC.l=Math.min(lastC.l,g.price); }
    drawChart(key);
  }
  if(key==='eth') paintHist();
}
function paintHist(){
  var el=document.getElementById('gHist'); if(!el) return;
  var draws=S.draws.eth.slice(0,20);
  if(!draws.length){ el.innerHTML='<span style="width:auto;background:none;color:#4f6a5e">waiting for the first draw…</span>'; return; }
  el.innerHTML=draws.map(function(d){
    var c=catsOf('eth',d.num), cls=c.purple?'purple':(c.red?'red':'green');
    return '<span class="'+cls+'">'+d.num+'</span>';
  }).join('');
}

/* ---------- orders ---------- */
function renderOrders(key){
  var el=document.getElementById('gOrders'); if(!el) return;
  var list=S.orders[key].slice(0,3);
  if(!list.length){ el.innerHTML='<div class="g-ord" style="text-align:center;color:#4f6a5e">No orders yet. Deposit from the Assets screen, then approve it in the admin panel.</div>'; return; }
  el.innerHTML=list.map(function(o){
    var status = o.status==='pending' ? 'Pending' : (o.pl>0?'Won':'Lost');
    var pl = o.status==='pending' ? '—' : (o.pl>0?'+'+o.pl.toFixed(2):o.pl.toFixed(2));
    var cls = o.status==='pending' ? '' : (o.pl>0?'g-win':'g-lose');
    return '<div class="g-ord"><div class="t">'+o.label+'<em>'+o.odds.toFixed(2)+'X</em>'+
      '<span class="'+cls+'">'+status+'</span></div>'+
      '<div class="r"><span>Issue No</span><b>#'+o.issue+'</b></div>'+
      '<div class="r"><span>Trade Amount</span><b>'+o.stake.toFixed(2)+' USDT</b></div>'+
      '<div class="r"><span>Trade Types</span><b>'+(o.period*60)+'S</b></div>'+
      '<div class="r"><span>Profit/Loss</span><b class="'+cls+'">'+pl+'</b></div>'+
      (o.result!=null?'<div class="r"><span>Winning Numbers</span><b>'+o.digits.join(' + ')+(key==='btc'?' = '+o.result:'')+'</b></div>'+
        '<div class="r"><span>Winning Price</span><b>'+o.price.toFixed(GAMES[key].dec)+'</b></div>':'')+
      '</div>';
  }).join('');
}
function msg(t,color){
  var el=document.getElementById('gMsg'); if(!el) return;
  el.textContent=t; el.style.color=color||'#9fc0ff';
}

/* ---------- actions ---------- */
function selectType(key,k){
  V.sel=k;
  ['gSel','gSelC','gSelD','gSelS'].forEach(function(id){
    var box=document.getElementById(id); if(!box) return;
    Array.prototype.forEach.call(box.children,function(b){ b.classList.toggle('on', b.getAttribute('data-t')===k); });
  });
}
function setAmount(v){
  V.amount=v;
  var inp=document.getElementById('gAmt');
  if(inp) inp.value = (v===null?'':v.toFixed(2));
}
function placeOrder(key){
  var g=GAMES[key];
  if(!V.sel){ msg('Pick a bet type first.','#9fc0ff'); return; }
  var inp=document.getElementById('gAmt');
  var amt=V.amount!=null?V.amount:(parseFloat(inp&&inp.value)||0);
  if(!(amt>0)){ msg('Enter a quantity.','#9fc0ff'); return; }
  if(amt<(S.settings.min||1)){ msg('Minimum stake is '+(S.settings.min||1).toFixed(2)+' USDT.','#9fc0ff'); return; }
  if(S.settings[key]===false){ msg('This game is paused by the admin.','#9fc0ff'); return; }
  if(amt>S.bal){ msg('Not enough demo balance.','#ff6b7a'); return; }
  var t=null; g.types.forEach(function(x){ if(x.k===V.sel) t=x; });
  if(!t) return;
  S.bal-=amt;
  S.orders[key].unshift({id:uid(),type:t.k,label:t.label,odds:t.odds,stake:amt,period:V.period,
    issue:issueOf(V.drawAt),at:Date.now(),status:'pending'});
  S.lastOrder[key]={type:t.k,label:t.label,odds:t.odds,stake:amt,period:V.period};
  save();
  renderOrders(key); paint(key);
  msg('Order placed · '+t.label+' · '+amt.toFixed(2)+' USDT · issue '+issueOf(V.drawAt),'#22c55e');
}
function followOrder(key){
  var l=S.lastOrder[key];
  if(!l){ msg('No previous order to follow.','#9fc0ff'); return; }
  V.period=l.period; V.sel=l.type; setAmount(l.stake);
  var pill=document.querySelector('.g-row b[data-p="'+l.period+'"]'); if(pill) pill.click();
  selectType(key,l.type);
  placeOrder(key);
}
function bindUI(key){
  var sel=document.getElementById('gSel')||document.getElementById('gSelC');
  ['gSel','gSelC','gSelD','gSelS'].forEach(function(id){
    var box=document.getElementById(id); if(!box) return;
    box.onclick=function(e){ var b=e.target.closest('b'); if(!b) return; selectType(key,b.getAttribute('data-t')); };
  });
  var row=document.querySelector('.g-row');
  if(row) row.onclick=function(e){
    var b=e.target.closest('b[data-p]'); if(!b) return;
    Array.prototype.forEach.call(row.querySelectorAll('b[data-p]'),function(x){x.classList.remove('on');});
    b.classList.add('on');
    V.period=parseInt(b.getAttribute('data-p'),10);
    var lbl=document.getElementById('gPeriodLbl'); if(lbl) lbl.textContent=V.period+'Min';
    var r=roundOf(V.period); V.drawAt=r.drawAt; V.idx=r.idx;
    paint(key);
  };
  var q=document.querySelector('.g-q');
  if(q) q.onclick=function(e){
    var c=e.target.closest('.chip'); if(!c) return;
    var v=c.getAttribute('data-amt');
    if(v==='min') setAmount(1);
    else if(v==='all') setAmount(Math.floor(S.bal*100)/100);
    else setAmount(parseFloat(v));
  };
  var go=document.getElementById('gGo'); if(go) go.onclick=function(){ placeOrder(key); };
  var amt=document.getElementById('gAmt'); if(amt) amt.oninput=function(){ V.amount=null; };
}

/* ---------- engine ---------- */
function startView(key){
  stopView();
  injectStyle();
  V.key=key; V.period=1; V.sel=null; V.amount=null;
  var g=GAMES[key];
  g.price=g.start + (Math.random()-0.5)*g.step*20;
  seedCandles(g.price);
  var r=roundOf(1); V.drawAt=r.drawAt; V.idx=r.idx;
  bindUI(key);
  paint(key); renderOrders(key);
  var lbl=document.getElementById('gPeriodLbl'); if(lbl) lbl.textContent='1Min';
  V.timer=setInterval(function(){ loop(key); }, 250);
}
function loop(key){
  var g=GAMES[key], now=Date.now();
  tickPrice(key);
  if(now>=V.drawAt){
    var close=g.price;
    var rec=settleRound(key,V.period,close,V.drawAt);
    var r=roundOf(V.period); V.drawAt=r.drawAt; V.idx=r.idx;
    var lbl=document.getElementById('gPeriodLbl'); if(lbl) lbl.textContent=V.period+'Min';
    paint(key); renderOrders(key);
    msg('Draw '+rec.issue+' · '+rec.digits.join(' + ')+(key==='btc'?' = '+rec.num:'')+' → '+catsLabel(key,rec.num).join(' · '),'#9fc0ff');
    var lastEl=document.getElementById('gLast'); if(lastEl) lastEl.textContent=rec.price.toFixed(g.dec);
    var dg=document.getElementById('gDigits');
    if(dg) dg.textContent = key==='btc' ? rec.digits.join(' + ')+' = '+rec.num : '= '+rec.num;
    var ch=document.getElementById('gChips');
    if(ch) ch.innerHTML=catsLabel(key,rec.num).map(function(x){return '<b class="on">'+x+'</b>';}).join('');
  }
  paint(key);
}
function stopView(){
  if(V.timer){ clearInterval(V.timer); V.timer=null; }
}

/* ---------- record + rules views ---------- */
function recordView(key){
  var g=GAMES[key], draws=S.draws[key].slice(0,12), orders=S.orders[key].slice(0,8);
  var head='<div class="hd"><a href="#/'+(key==='btc'?'btc28':'eth10')+'" style="font-size:16px">‹</a>'+
    '<div class="wm" style="font-size:15px">'+g.name+' · My Order</div></div>';
  var tabs='<div class="g-lbl" style="margin-top:10px">Latest 8 orders, all periods</div>';
  var tbl='<div class="g-lbl">Historical Draw Results</div>'+
    '<table class="g-tbl"><tr><th>Issue</th><th>Price</th><th>Digits</th><th>Result</th></tr>'+
    (draws.length?draws.map(function(d){
      return '<tr><td>#'+d.issue+'</td><td>'+d.price.toFixed(g.dec)+'</td><td>'+d.digits.join('+')+'</td><td>'+d.num+'</td></tr>';
    }).join(''):'<tr><td colspan="4" style="color:#4f6a5e">No draws recorded yet on this device.</td></tr>')+
    '</table>';
  var ords='<div class="g-lbl">My Orders</div>'+
    (orders.length?orders.map(function(o){
      var st=o.status==='pending'?'Pending':(o.pl>0?'Won':'Lost');
      var cls=o.status==='pending'?'':(o.pl>0?'g-win':'g-lose');
      var pl=o.status==='pending'?'—':(o.pl>0?'+'+o.pl.toFixed(2):o.pl.toFixed(2));
      return '<div class="g-ord"><div class="t">'+o.label+'<em>'+o.odds.toFixed(2)+'X</em><span class="'+cls+'">'+st+'</span></div>'+
        '<div class="r"><span>Issue No</span><b>#'+o.issue+'</b></div>'+
        '<div class="r"><span>Trade Amount</span><b>'+o.stake.toFixed(2)+' USDT</b></div>'+
        '<div class="r"><span>Trading Time</span><b>'+fmtTime(o.at)+'</b></div>'+
        '<div class="r"><span>Trade Types</span><b>'+(o.period*60)+'S</b></div>'+
        '<div class="r"><span>Profit/Loss Result</span><b class="'+cls+'">'+pl+'</b></div>'+
        (o.result!=null?'<div class="r"><span>Winning Numbers</span><b>'+o.digits.join(' + ')+(key==='btc'?' = '+o.result:'')+'</b></div>'+
          '<div class="r"><span>Winning Price</span><b>'+o.price.toFixed(g.dec)+'</b></div>':'')+
        '</div>';
    }).join(''):'<div class="g-ord" style="text-align:center;color:#4f6a5e">No orders yet.</div>');
  return head+tabs+tbl+ords+'<div style="height:20px"></div>'+tabbar('');
}

function rulesView(key){
  var body = key==='btc' ? [
    '<h3>BTC 28 — how a round works</h3>',
    '<p>The ticket runs on a clock. Pick a period of <code>1, 3 or 5 minutes</code>; every period is its own round, and rounds close on the clock, at the end of the minute (or of the 3rd / 5th minute). The countdown on the card is the time left in the round that is open for orders, and <code>Issue No.</code> is that round\'s number.</p>',
    '<h3>The result</h3>',
    '<p>When the round closes we take the price of <code>BTC/USDT</code> at that moment, keep the last three digits and add them together. That sum, from <code>0 to 27</code>, is the winning number. Example: price <code>46,689.54</code> → digits 9, 5, 4 → <code>9 + 5 + 4 = 18</code>.</p>',
    '<h3>The eight bets</h3>',
    '<p><b>Big</b> 14–27 · <b>Small</b> 0–13 · <b>Odd</b> 1,3,…,27 · <b>Even</b> 0,2,…,26 — each pays <code>1.95X</code> of the stake, stake included.</p>',
    '<p><b>Big Odd</b> 15,17,…,27 · <b>Small Odd</b> 1,3,…,13 · <b>Big Even</b> 14,16,…,26 · <b>Small Even</b> 0,2,…,12 — each pays <code>3.80X</code>.</p>',
    '<h3>Worked example</h3>',
    '<p>Stake 10 on Small and the sum comes out 18: the stake is lost. Stake 10 on Big and it comes out 18: you get 19.50 back, so 9.50 profit. Stake 10 on Big Even and it comes out 18: you get 38.00 back.</p>',
    '<h3>Quantity</h3>',
    '<p><code>min</code> sets the smallest allowed stake (1.00), <code>X2.5</code> and <code>X3</code> set 2.50 and 3.00, and <code>All</code> puts the whole balance in.</p>'
  ].join('') : [
    '<h3>ETH 10 — how a round works</h3>',
    '<p>Same clock: periods of <code>1, 3 or 5 minutes</code>, rounds close on the clock, and the card shows the countdown plus the round\'s <code>Issue No.</code></p>',
    '<h3>The result</h3>',
    '<p>The winning number is the <b>last digit</b> of the <code>ETH/USDT</code> price when the round closes: <code>0–9</code>. Example: price <code>2228.93</code> → <code>3</code>.</p>',
    '<h3>The bets</h3>',
    '<p><b>Red</b> 0,2,4,6,8 — <code>1.95X</code>. <b>Green</b> 1,3,5,7,9 — <code>1.95X</code>. <b>Purple</b> 0 or 5 — <code>4.87X</code>, and it sits on top of Red and Green, so a 0 or a 5 pays Purple as well as the colour it belongs to.</p>',
    '<p><b>Big</b> 5–9 and <b>Small</b> 0–4 — <code>1.95X</code> each. A single number 0–9 pays <code>9.5X</code>.</p>',
    '<h3>Worked example</h3>',
    '<p>Stake 0.58 on Green and the digit comes out 3: 1.13 back, 0.55 profit. Same stake on Purple and the digit comes out 5: 2.82 back. On the single number 5: 5.51 back.</p>',
    '<h3>Quantity</h3>',
    '<p><code>min</code> 1.00, <code>X2.5</code> 2.50, <code>X3</code> 3.00, <code>All</code> the whole balance. <b>Follow Order</b> repeats your previous order exactly.</p>'
  ].join('');
  return '<div class="hd"><a href="#/'+(key==='btc'?'btc28':'eth10')+'" style="font-size:16px">‹</a>'+
    '<div class="wm" style="font-size:15px">'+GAMES[key].name+' Rule</div></div>'+
    '<div class="g-rules">'+body+
    '<div style="margin:14px 0 0;font-size:9.5px;color:#6b7a86;line-height:1.6">Prices here are simulated, not the live Binance feed.</div>'+
    '</div><div style="height:20px"></div>'+tabbar('');
}

/* a round that closed while the tab was away still settles on return */
function settleStale(){
  var now=Date.now(), issueNow=issueOf(now);
  ['btc','eth'].forEach(function(key){
    var g=GAMES[key];
    S.orders[key].forEach(function(o){
      if(o.status!=='pending') return;
      var d=null;
      S.draws[key].forEach(function(x){ if(x.issue===o.issue) d=x; });
      if(!d){
        if(String(o.issue)>=String(issueNow)) return;
        var p=+(g.start+(Math.random()-0.5)*g.step*20).toFixed(g.dec);
        var digits=(p.toFixed(g.dec).replace('.','')).split('').map(Number);
        var last=key==='btc'?digits.slice(-3):[digits[digits.length-1]];
        d={issue:o.issue,price:p,digits:last,num:last.reduce(function(a,b){return a+b;},0),at:now};
        S.draws[key].unshift(d);
      }
      var cats=catsOf(key,d.num);
      o.status='settled'; o.result=d.num; o.price=d.price; o.digits=d.digits;
      if(cats[o.type]){ o.pl=o.stake*(o.odds-1); S.bal+=o.stake*o.odds; }
      else { o.pl=-o.stake; }
    });
  });
  save();
}

seedDraws();
settleStale();

/* ---------- register routes ---------- */
views.btc28=function(){ return gameView('btc'); };
views.eth10=function(){ return gameView('eth'); };
views.btcRec=function(){ return recordView('btc'); };
views.ethRec=function(){ return recordView('eth'); };
views.btcRules=function(){ return rulesView('btc'); };
views.ethRules=function(){ return rulesView('eth'); };

/* tab bar middle button opens the BTC game everywhere */
var _tb=tabbar;
window.tabbar=function(a){
  return _tb(a).replace('href="#/trade"','href="#/btc28"')
    .replace(/<\/div><\/div>$/, '</div><div class="foot">Play money only · no real money</div></div>');
};

/* home + tab bar point at the games */
var _home=views.home;
views.home=function(){
  return _home()
    .replace('href="#/trade"><b>ETH 10','href="#/eth10"><b>ETH 10')
    .replace(/href="#\/trade"/g,'href="#/btc28"');
};

/* news screen shows admin-published items first */
var _news=views.news;
views.news=function(){
  var S2=S;
  if(!S2.news.length) return _news();
  var extra=S2.news.map(function(n){
    return '<div class="it"><div class="th"></div><div><h4>'+n.title+'</h4><small>'+fmtTime(n.at)+'</small></div></div>';
  }).join('');
  return _news().replace('<div class="nlist">','<div class="nlist">'+extra);
};

/* the assets screen builds its own admin row, only for an admin session */

/* deposit + withdraw: simulated requests on the play balance. No address, no transfer. */
function newRef(){ return 'CZ-'+String(Date.now()).toString(36).slice(-4).toUpperCase()+Math.floor(Math.random()*90+10); }
function paintMin(){
  var n=netOf((document.getElementById('typeVal')||{}).textContent||'');
  var a=document.getElementById('minHint'); if(a) a.textContent='Minimum deposit: '+n.minDeposit+' '+n.unit;
  var b=document.getElementById('wMinHint'); if(b) b.textContent='Minimum withdrawal: '+n.minWithdraw+' '+n.unit;
}
function showRef(id,n,amt,kind){
  var el=document.getElementById('czRef'); if(!el) return;
  el.innerHTML='<div class="comm" style="margin:14px 12px 0"><div class="l">Demo '+kind+' request</div>'+
    '<div class="v">'+amt.toFixed(2)+' '+n.unit+'</div>'+
    '<div class="eq">Reference '+id+' · '+n.label+' · waiting for admin approval</div></div>';
}
function wireDeposit(){
  var b=document.getElementById('depGo'); if(!b) return;
  paintMin();
  b.onclick=function(){
    var amt=parseFloat((document.getElementById('depAmt')||{}).value)||0;
    var n=netOf((document.getElementById('typeVal')||{}).textContent||'');
    if(!(amt>0)){ toast('Enter a deposit amount first.'); return; }
    if(amt<n.minDeposit){ toast('Minimum deposit is '+n.minDeposit+' '+n.unit+' on '+n.label+'.'); return; }
    var id=newRef();
    var txEl=document.getElementById('czTx');
    var tx=txEl?String(txEl.value||'').trim():'';
    G.deposits.unshift({id:id,ref:id,email:sessionEmail(),network:n.label,unit:n.unit,amount:amt,tx:tx,at:Date.now(),status:'pending'});
    save(); showRef(id,n,amt,'deposit');
    toast('Demo deposit '+id+' sent to the admin queue.');
  };
}
function wireWithdraw(){
  var b=document.getElementById('wGo'); if(!b) return;
  paintMin();
  b.onclick=function(){
    var amt=parseFloat((document.getElementById('wamt')||{}).value)||0;
    var n=netOf((document.getElementById('typeVal')||{}).textContent||'');
    var pw=(document.getElementById('wpass')||{}).value||'';
    if(!(amt>0)){ toast('Enter a withdrawal amount first.'); return; }
    if(amt<n.minWithdraw){ toast('Minimum withdrawal is '+n.minWithdraw+' '+n.unit+' on '+n.label+'.'); return; }
    if(amt>S.bal){ toast('That is more than the play balance ('+balStr()+' USDT).'); return; }
    if(!pw){ toast('Enter your login password.'); return; }
    if(!window.CZ||!CZ.verify(sessionEmail(),pw)){ toast('Wrong password for this account.'); return; }
    var id=newRef();
    G.withdrawals.unshift({id:id,ref:id,email:sessionEmail(),network:n.label,unit:n.unit,amount:amt,at:Date.now(),status:'pending'});
    save(); showRef(id,n,amt,'withdrawal');
    toast('Demo withdrawal '+id+' sent to the admin queue.');
  };
}

/* exports used by app.html views and the admin panel */
window.__czBal=function(){ return S.bal; };
window.__czUid=function(){
  var h=0,e=sessionEmail(),i;
  for(i=0;i<e.length;i++) h=(h*31+e.charCodeAt(i))>>>0;
  return String(h%9000000+1000000);
};
window.__czAcctBal=function(email){ return acctFor(email).bal; };
window.__czCredit=creditAccount;
window.__czRequests=function(){
  var e=sessionEmail();
  return {deposits:G.deposits.filter(function(r){return r.email===e;}),
          withdrawals:G.withdrawals.filter(function(r){return r.email===e;})};
};
window.__czPaintMin=paintMin;
window.__czGlobal=G;
window.__czState=S; window.__czSave=save;
window.__czReset=function(){ try{ localStorage.removeItem(LS); }catch(e){} location.reload(); };
window.__czRender=function(){ if(window.render) window.render(); route(); };

function route(){
  injectStyle();
  var h=(location.hash||'#/home').replace('#','').replace('/','');
  if((h==='btc28'||h==='eth10') && !document.getElementById('gClock') && window.render){ window.render(); }
  if(h.indexOf('admin')===0 && !document.querySelector('.ad-h') && window.render){ window.render(); }
  if(h==='btc28') startView('btc');
  else if(h==='eth10') startView('eth');
  else stopView();
  if(h.indexOf('admin')===0 && window.__czAdmin && window.__czAdmin.isAdmin) window.__czAdmin.wire(h);
  if(h==='deposit'){ wireDeposit(); paintMin(); }
  if(h==='withdraw'){ wireWithdraw(); paintMin(); }
}
window.addEventListener('hashchange', route);
if(window.render) window.render();
route();
})();

/* ================= demo admin + play-money request flow ================= */
(function(){
'use strict';
function state(){ return window.__czState; }

var ADM_CSS=[
'.ad-h{display:flex;align-items:center;gap:8px;padding:12px 14px 6px}',
'.ad-h h1{font-size:16px;margin:0}.ad-h em{font-style:normal;font-size:9px;color:#8fb0ff;border:1px solid rgba(47,107,255,.35);border-radius:4px;padding:1px 5px}',
'.ad-demo{margin:10px 12px 0;border:1px dashed rgba(91,147,255,.5);border-radius:10px;background:rgba(47,107,255,.09);padding:12px 10px 10px;text-align:center}',
'.ad-demo b{display:block;font-size:34px;font-weight:800;letter-spacing:12px;line-height:1;color:#5b93ff;padding-inline-start:12px}',
'.ad-demo span{display:block;margin-top:7px;font-size:9px;letter-spacing:1.6px;color:#8fb0ff;text-transform:uppercase}',
'.ad-tabs{display:flex;gap:6px;overflow:auto;margin:8px 12px 0;font-size:10.5px}',
'.ad-tabs a{border:1px solid var(--line);border-radius:6px;padding:5px 9px;color:#a9c4b6;white-space:nowrap}',
'.ad-tabs a.on{background:#0a2340;border-color:var(--green);color:#fff}',
'.ad-c{margin:10px 12px 0;border:1px solid var(--line);border-radius:9px;background:var(--card);padding:10px}',
'.ad-c h4{margin:0 0 6px;font-size:11.5px;color:#fff}',
'.ad-r{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(47,107,255,.1);font-size:10.5px;color:#c8d8ee}',
'.ad-r:last-child{border-bottom:0}',
'.ad-r b{font-weight:600;color:#fff}',
'.ad-r .sp{margin-inline-start:auto;display:flex;gap:5px}',
'.ad-b{border:1px solid var(--line);border-radius:5px;padding:3px 8px;font-size:9.5px;color:#cfe0ff;background:none}',
'.ad-b.ok{border-color:rgba(34,197,94,.5);color:#7ef0a2}',
'.ad-b.no{border-color:rgba(255,77,94,.5);color:#ff9aa5}',
'.ad-in{display:flex;gap:6px;margin-top:8px}',
'.ad-in input,.ad-in select{flex:1;background:#0a2340;border:1px solid var(--line);border-radius:6px;color:#fff;font-size:10.5px;padding:7px 8px;font-family:inherit;outline:none}',
'.ad-sub{background:var(--green);color:#fff;border:0;border-radius:6px;padding:7px 12px;font-size:10.5px;font-weight:600}',
'.ad-empty{color:#4f6a5e;font-size:10.5px;text-align:center;padding:8px 0}',
'.ad-pill{font-size:9px;border-radius:4px;padding:1px 5px;border:1px solid var(--line);color:#8fb0ff}'
].join('');
function inject(){
  if(document.getElementById('ad-style')) return;
  var st=document.createElement('style'); st.id='ad-style'; st.textContent=ADM_CSS; document.head.appendChild(st);
}

function header(title){
  return '<div class="ad-h"><a href="#/home" style="font-size:16px">‹</a><h1>'+title+'</h1><em>Admin</em></div>'+
  '<div class="ad-demo"><b>DEMO</b><span>Internal test panel</span></div>'+
  '<div class="ad-tabs">'+
    '<a href="#/admin" class="'+(!/admin\//.test(location.hash)?'on':'')+'">Users</a>'+
    '<a href="#/admin/deposits" class="'+(/deposits/.test(location.hash)?'on':'')+'">Deposits</a>'+
    '<a href="#/admin/withdrawals" class="'+(/withdrawals/.test(location.hash)?'on':'')+'">Withdrawals</a>'+
    '<a href="#/admin/news" class="'+(/news/.test(location.hash)?'on':'')+'">News</a>'+
    '<a href="#/admin/games" class="'+(/games/.test(location.hash)?'on':'')+'">Games</a>'+
  '</div>';
}
function reqList(list,kind){
  if(!list.length) return '<div class="ad-empty">No '+kind+' requests yet.</div>';
  return list.map(function(r){
    var act = r.status==='pending'
      ? '<button class="ad-b ok" data-ok="'+r.id+'">Approve</button><button class="ad-b no" data-no="'+r.id+'">Reject</button>'
      : '<span class="ad-pill">'+r.status+'</span>';
    return '<div class="ad-r" style="flex-wrap:wrap"><b>'+r.ref+'</b> '+(r.network||'')+
      '<span style="opacity:.7">'+r.amount.toFixed(2)+' '+(r.unit||'USDT')+'</span>'+
      '<span class="sp">'+act+'</span>'+
      '<div style="width:100%;font-size:9px;color:#7f9a8d;word-break:break-all">'+r.email+(r.tx?' · note: '+r.tx:'')+'</div></div>';
  }).join('');
}
function viewUsers(){
  var S=state();
  var list=window.CZ?CZ.users():[];
  return header('Admin panel')+
  '<div class="ad-c"><h4>Accounts on this device</h4>'+
    (list.length?list.map(function(u){
      var bal=window.__czAcctBal?window.__czAcctBal(u.email):0;
      return '<div class="ad-r" style="flex-wrap:wrap"><b>'+u.name+'</b>'+(u.role==='admin'?' <span class="ad-pill">admin</span>':'')+
        '<span class="sp"><span class="ad-pill">'+bal.toFixed(2)+' USDT</span>'+
        '<button class="ad-b" data-adj="100" data-email="'+u.email+'">+100</button>'+
        '<button class="ad-b" data-adj="-100" data-email="'+u.email+'">-100</button></span>'+
        '<div style="width:100%;font-size:9px;color:#7f9a8d;word-break:break-all">'+u.email+'</div></div>';
    }).join(''):'<div class="ad-empty">No accounts yet.</div>')+
  '</div>'+
  '<div class="ad-c"><h4>Platform totals</h4>'+
    '<div class="ad-r"><span>Demo accounts</span><span class="sp"><b>'+list.length+'</b></span></div>'+
    '<div class="ad-r"><span>Open deposit requests</span><span class="sp"><b>'+S.deposits.filter(function(r){return r.status==='pending';}).length+'</b></span></div>'+
    '<div class="ad-r"><span>Open withdrawal requests</span><span class="sp"><b>'+S.withdrawals.filter(function(r){return r.status==='pending';}).length+'</b></span></div>'+
    '<div class="ad-r"><span>Orders settled</span><span class="sp"><b>'+(S.orders.btc.length+S.orders.eth.length)+'</b></span></div>'+
  '</div>'+
  '<div class="ad-c"><h4>Note</h4><div style="font-size:10px;color:#9fb6d4;line-height:1.6">Every figure here is play money held in this browser. There is no payment gateway, no bank, no blockchain and no real balance anywhere in this build.</div></div>'+
  '<div style="height:20px"></div>'+window.tabbar('');
}
function viewReq(kind){
  var S=state(), list = kind==='deposits'?S.deposits:S.withdrawals;
  return header('Admin panel')+
  '<div class="ad-c"><h4>'+(kind==='deposits'?'Deposit requests':'Withdrawal requests')+'</h4>'+reqList(list,kind)+'</div>'+
  '<div class="ad-c"><h4>How it works</h4><div style="font-size:10px;color:#9fb6d4;line-height:1.6">'+
    'A user submits a request from the Deposit or Withdraw screen. It lands here as pending. Approving a deposit credits play money; approving a withdrawal debits it, and is refused if the balance is short. Nothing leaves the browser.</div></div>'+
  '<div style="height:20px"></div>'+window.tabbar('');
}
function viewNews(){
  var S=state();
  return header('Admin panel')+
  '<div class="ad-c"><h4>Published items</h4>'+
    (S.news.length?S.news.map(function(n,i){
      return '<div class="ad-r"><b>'+n.title+'</b><span class="sp"><button class="ad-b no" data-del="'+i+'">Delete</button></span></div>';
    }).join(''):'<div class="ad-empty">No admin news yet. The News screen still shows the starter items.</div>')+
  '</div>'+
  '<div class="ad-c"><h4>Add a news item</h4>'+
    '<div class="ad-in"><input id="adNt" placeholder="Headline"></div>'+
    '<div class="ad-in"><input id="adNb" placeholder="Short body"></div>'+
    '<div class="ad-in"><button class="ad-sub" id="adAdd">Publish</button></div>'+
  '</div>'+
  '<div style="height:20px"></div>'+window.tabbar('');
}
function viewGames(){
  var S=state();
  return header('Admin panel')+
  '<div class="ad-c"><h4>Games</h4>'+
    '<div class="ad-r"><b>BTC 28</b><span style="opacity:.7">'+S.draws.btc.length+' draws stored</span>'+
      '<span class="sp"><button class="ad-b '+(S.settings.btc?'ok':'no')+'" data-toggle="btc">'+(S.settings.btc?'Running':'Paused')+'</button></span></div>'+
    '<div class="ad-r"><b>ETH 10</b><span style="opacity:.7">'+S.draws.eth.length+' draws stored</span>'+
      '<span class="sp"><button class="ad-b '+(S.settings.eth?'ok':'no')+'" data-toggle="eth">'+(S.settings.eth?'Running':'Paused')+'</button></span></div>'+
  '</div>'+
  '<div class="ad-c"><h4>Minimum stake (USDT)</h4>'+
    '<div class="ad-in"><input id="adMin" value="'+S.settings.min+'" inputmode="decimal"><button class="ad-sub" id="adMinSave">Save</button></div>'+
  '</div>'+
  '<div class="ad-c"><h4>Round settings</h4>'+
    '<div class="ad-r"><span>Periods offered</span><span class="sp"><b>1 / 3 / 5 min</b></span></div>'+
    '<div class="ad-r"><span>Draw rule BTC</span><span class="sp"><b>last 3 digits, summed</b></span></div>'+
    '<div class="ad-r"><span>Draw rule ETH</span><span class="sp"><b>last digit</b></span></div>'+
    '<div class="ad-r"><span>Odds</span><span class="sp"><b>1.95 / 3.80 / 4.87 / 9.5</b></span></div>'+
  '</div>'+
  '<div class="ad-c"><h4>Clear demo data</h4>'+
    '<div class="ad-in"><button class="ad-sub" id="adReset">Reset balances, orders and draws</button></div></div>'+
  '<div style="height:20px"></div>'+window.tabbar('');
}
function toast(t){
  var d=document.getElementById('cz-toast');
  if(!d){ d=document.createElement('div'); d.id='cz-toast';
    d.style.cssText='position:fixed;left:12px;right:12px;bottom:86px;z-index:99;background:#0a2340;border:1px solid #2f6bff;color:#dbe9ff;font-size:11px;border-radius:8px;padding:9px 11px;text-align:center';
    document.body.appendChild(d);
  }
  d.textContent=t; d.style.opacity='1';
  clearTimeout(window.__czToastT);
  window.__czToastT=setTimeout(function(){ d.style.opacity='0'; },2600);
}
window.__czToast=toast;

function wireAdmin(h){
  inject();
  var S=state();
  document.addEventListener('click', function(e){}, {once:true});
  var root=document.getElementById('app');
  root.onclick=function(e){
    var b=e.target.closest('button'); if(!b) return;
    if(b.hasAttribute('data-ok')||b.hasAttribute('data-no')){
      var id=b.getAttribute('data-ok')||b.getAttribute('data-no');
      var ok=b.hasAttribute('data-ok');
      var list=/withdrawals/.test(h)?S.withdrawals:S.deposits;
      list.forEach(function(r){
        if(r.id!==id||r.status!=='pending') return;
        if(!ok){ r.status='rejected'; return; }
        if(list===S.withdrawals){
          if(r.amount>window.__czAcctBal(r.email)){ r.status='rejected (short balance)'; }
          else { window.__czCredit(r.email,-r.amount); r.status='approved'; }
        }else{
          window.__czCredit(r.email,r.amount); r.status='approved';
        }
      });
      window.__czSave(); location.hash='#/'+h; window.__czRender(); return;
    }
    if(b.hasAttribute('data-adj')){
      var d=parseFloat(b.getAttribute('data-adj'));
      window.__czCredit(b.getAttribute('data-email'),d);
      window.__czSave(); window.__czRender(); return;
    }
    if(b.hasAttribute('data-del')){
      S.news.splice(parseInt(b.getAttribute('data-del'),10),1); window.__czSave(); window.__czRender(); return;
    }
    if(b.hasAttribute('data-toggle')){
      var k=b.getAttribute('data-toggle'); S.settings[k]=!S.settings[k]; window.__czSave(); window.__czRender(); return;
    }
    if(b.id==='adAdd'){
      var t=(document.getElementById('adNt')||{}).value||'', y=(document.getElementById('adNb')||{}).value||'';
      if(!t.trim()){ toast('Give the item a headline.'); return; }
      S.news.unshift({title:t.trim(),body:y.trim(),at:Date.now()});
      window.__czSave(); window.__czRender(); toast('Published to the News screen.'); return;
    }
    if(b.id==='adMinSave'){
      var m=parseFloat((document.getElementById('adMin')||{}).value);
      if(m>0){ S.settings.min=m; window.__czSave(); toast('Minimum stake set to '+m.toFixed(2)+' USDT.'); }
      return;
    }
    if(b.id==='adReset'){
      if(window.confirm('Reset all demo data in this browser?')){ window.__czReset(); }
      return;
    }
  };
}

Object.keys(window.__czAdminViews||{}).forEach(function(k){}); 
function gateView(){
  return '<div class="ad-h"><a href="#/assets" style="font-size:16px">‹</a><h1>Admin panel</h1><em>Admin only</em></div>'+
  '<div class="ad-c" style="margin:14px 12px 0"><h4>Admin account required</h4>'+
  '<div style="font-size:10.5px;color:#9fb6d4;line-height:1.7">This panel only opens for the demo admin account. '+
  'Sign out from Assets, then log in with admin@coinrizon.demo and admin123.</div>'+
  '<div class="ad-in"><a class="ad-sub" href="#/assets" style="text-align:center;text-decoration:none">Back to the app</a></div></div>'+
  window.tabbar('');
}
var isAdmin=!!(window.CZ&&CZ.session()&&CZ.session().role==='admin');
window.__czAdmin={isAdmin:isAdmin, wire:wireAdmin, views:{admin:viewUsers, 'admin/deposits':function(){return viewReq('deposits');},
  'admin/withdrawals':function(){return viewReq('withdrawals');}, 'admin/news':viewNews, 'admin/games':viewGames}};
if(window.views){ Object.keys(window.__czAdmin.views).forEach(function(k){
  window.views[k]=isAdmin?window.__czAdmin.views[k]:gateView;
}); }
})();
