(function() {
  const PLANTS = [
    {"id":"P001","name":"Hamburg Plant","country":"Germany","region":"Europe","lat":53.5511,"lng":9.9937,"otd":94.38,"otq":88.20,"oti":91.50,"otif":85.30,"gross_profit":39.7,"cash":418.0,"plan_adh":93.0,"headcount":450,"status":"Green"},
    {"id":"P002","name":"New York Plant","country":"USA","region":"Americas","lat":40.7128,"lng":-74.0060,"otd":47.94,"otq":72.10,"oti":68.30,"otif":61.20,"gross_profit":22.1,"cash":210.5,"plan_adh":76.0,"headcount":320,"status":"Red"},
    {"id":"P003","name":"Singapore Plant","country":"Singapore","region":"APAC","lat":1.3521,"lng":103.8198,"otd":82.10,"otq":85.40,"oti":79.60,"otif":77.80,"gross_profit":31.5,"cash":305.0,"plan_adh":91.0,"headcount":280,"status":"Green"},
    {"id":"P004","name":"Mumbai Plant","country":"India","region":"APAC","lat":19.0760,"lng":72.8777,"otd":67.50,"otq":63.20,"oti":71.40,"otif":59.80,"gross_profit":18.9,"cash":178.3,"plan_adh":73.0,"headcount":410,"status":"Amber"},
    {"id":"P005","name":"London Plant","country":"UK","region":"Europe","lat":51.5074,"lng":-0.1278,"otd":78.20,"otq":81.30,"oti":76.90,"otif":74.50,"gross_profit":28.4,"cash":290.7,"plan_adh":85.0,"headcount":360,"status":"Amber"},
    {"id":"P006","name":"Shanghai Plant","country":"China","region":"APAC","lat":31.2304,"lng":121.4737,"otd":88.60,"otq":90.10,"oti":87.30,"otif":84.70,"gross_profit":35.2,"cash":380.2,"plan_adh":94.2,"headcount":520,"status":"Green"},
    {"id":"P007","name":"Sao Paulo Plant","country":"Brazil","region":"Americas","lat":-23.5505,"lng":-46.6333,"otd":55.30,"otq":61.40,"oti":58.90,"otif":52.10,"gross_profit":15.6,"cash":145.8,"plan_adh":68.0,"headcount":290,"status":"Red"},
    {"id":"P008","name":"Johannesburg Plant","country":"S Africa","region":"Africa","lat":-26.2041,"lng":28.0473,"otd":61.70,"otq":58.30,"oti":64.20,"otif":56.40,"gross_profit":12.3,"cash":118.5,"plan_adh":71.0,"headcount":210,"status":"Amber"},
    {"id":"P009","name":"Sydney Plant","country":"Australia","region":"APAC","lat":-33.8688,"lng":151.2093,"otd":85.40,"otq":87.60,"oti":83.10,"otif":81.90,"gross_profit":29.8,"cash":275.4,"plan_adh":89.0,"headcount":245,"status":"Green"},
    {"id":"P010","name":"Toronto Plant","country":"Canada","region":"Americas","lat":43.6532,"lng":-79.3832,"otd":72.80,"otq":76.50,"oti":70.20,"otif":68.90,"gross_profit":24.6,"cash":234.1,"plan_adh":80.0,"headcount":315,"status":"Amber"},
    {"id":"P011","name":"Dubai Plant","country":"UAE","region":"Middle East","lat":25.2048,"lng":55.2708,"otd":79.30,"otq":82.70,"oti":77.50,"otif":75.20,"gross_profit":27.1,"cash":265.9,"plan_adh":83.0,"headcount":380,"status":"Amber"},
    {"id":"P012","name":"Mexico City Plant","country":"Mexico","region":"Americas","lat":19.4326,"lng":-99.1332,"otd":58.90,"otq":55.60,"oti":62.30,"otif":50.70,"gross_profit":14.2,"cash":132.6,"plan_adh":66.0,"headcount":275,"status":"Red"}
  ];

  function getColor(s){return{Green:"#2dc653",Amber:"#f4a21e",Red:"#e63946"}[s]||"#888";}
  function latLngToXYZ(lat,lng,r){
    const phi=(90-lat)*Math.PI/180, theta=(lng+180)*Math.PI/180;
    return[-r*Math.sin(phi)*Math.cos(theta), r*Math.cos(phi), r*Math.sin(phi)*Math.sin(theta)];
  }

  const tmpl = document.createElement("template");
  tmpl.innerHTML = `
    <style>
      :host{display:block;width:100%;height:100%;}
      #wrap{position:relative;width:100%;height:100%;background:#050d1f;overflow:hidden;}
      canvas{display:block;}
      #tip{position:absolute;display:none;background:rgba(5,15,40,.95);border:1px solid #2a5298;
        border-radius:8px;padding:10px 14px;color:#fff;font:12px Arial;pointer-events:none;
        min-width:190px;z-index:9;}
      #tip b{color:#4fc3f7;display:block;margin-bottom:6px;font-size:13px;}
      .r{display:flex;justify-content:space-between;margin:2px 0;}
      .l{color:#90caf9;}.v{font-weight:bold;}
      #leg{position:absolute;bottom:14px;left:14px;background:rgba(5,15,40,.85);
        border:1px solid #2a5298;border-radius:6px;padding:8px 12px;color:#fff;font:11px Arial;}
      #leg b{color:#4fc3f7;display:block;margin-bottom:4px;}
      .dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;}
    </style>
    <div id="wrap">
      <canvas id="c"></canvas>
      <div id="tip"></div>
      <div id="leg">
        <b>OTD Performance</b>
        <div><span class="dot" style="background:#2dc653"></span>Green ≥ 80%</div>
        <div><span class="dot" style="background:#f4a21e"></span>Amber 60–79%</div>
        <div><span class="dot" style="background:#e63946"></span>Red &lt; 60%</div>
      </div>
    </div>`;

  class PlantGlobe extends HTMLElement {
    constructor(){super();this.attachShadow({mode:"open"});this.shadowRoot.appendChild(tmpl.content.cloneNode(true));}
    connectedCallback(){this._init();}

    _init(){
      const wrap = this.shadowRoot.getElementById("wrap");
      const canvas = this.shadowRoot.getElementById("c");
      const tip = this.shadowRoot.getElementById("tip");
      const W = wrap.clientWidth||800, H = wrap.clientHeight||600;
      canvas.width=W; canvas.height=H;
      const gl = canvas.getContext("webgl")||canvas.getContext("experimental-webgl");
      if(!gl){canvas.style.display="none"; wrap.innerHTML+='<p style="color:#fff;padding:20px">WebGL not supported</p>'; return;}

      // Fallback: use 2D canvas globe if WebGL issues
      const ctx2 = document.createElement("canvas");
      ctx2.width=W; ctx2.height=H;
      const c2 = ctx2.getContext("2d");
      wrap.insertBefore(ctx2, canvas);
      canvas.style.display="none";

      const cx=W/2, cy=H/2, R=Math.min(W,H)*0.38;
      let rotY=0.3, rotX=0.1, dragging=false, px=0, py=0, autoRot=true;

      const draw = () => {
        c2.clearRect(0,0,W,H);
        // Globe
        const grad = c2.createRadialGradient(cx-R*0.3,cy-R*0.3,R*0.05,cx,cy,R);
        grad.addColorStop(0,"#1a3a6b"); grad.addColorStop(1,"#050d1f");
        c2.beginPath(); c2.arc(cx,cy,R,0,Math.PI*2);
        c2.fillStyle=grad; c2.fill();
        // Grid
        c2.strokeStyle="rgba(30,58,95,0.5)"; c2.lineWidth=0.5;
        for(let lat=-60;lat<=60;lat+=30){
          const y2=cy-R*Math.sin(lat*Math.PI/180)*Math.cos(rotX);
          const rx=R*Math.cos(lat*Math.PI/180);
          c2.beginPath(); c2.ellipse(cx,y2,rx,rx*Math.abs(Math.sin(rotX+0.3)),0,0,Math.PI*2);
          c2.stroke();
        }
        for(let lng=0;lng<360;lng+=30){
          const a=(lng+rotY*180/Math.PI)*Math.PI/180;
          const x2=cx+R*Math.sin(a)*0.95;
          c2.beginPath(); c2.ellipse(x2,cy,R*0.08,R*0.95,0,0,Math.PI*2);
          c2.globalAlpha=0.3; c2.stroke(); c2.globalAlpha=1;
        }
        // Atmosphere
        const atm = c2.createRadialGradient(cx,cy,R*0.92,cx,cy,R*1.08);
        atm.addColorStop(0,"rgba(26,58,107,0)"); atm.addColorStop(1,"rgba(26,58,107,0.25)");
        c2.beginPath(); c2.arc(cx,cy,R*1.08,0,Math.PI*2);
        c2.fillStyle=atm; c2.fill();

        // Bubbles
        const visible=[];
        PLANTS.forEach(p=>{
          const lngR=(p.lng+rotY*180/Math.PI)*Math.PI/180;
          const latR=p.lat*Math.PI/180;
          const cosA=Math.cos(lngR)*Math.cos(latR);
          if(cosA<-0.1) return; // back side
          const bx=cx + R*Math.sin(lngR)*Math.cos(latR);
          const by=cy - R*Math.sin(latR);
          const bsize=4+(p.otd-40)/60*14;
          const col=getColor(p.status);
          // Glow
          const glow=c2.createRadialGradient(bx,by,0,bx,by,bsize*2);
          glow.addColorStop(0,col+"99"); glow.addColorStop(1,col+"00");
          c2.beginPath(); c2.arc(bx,by,bsize*2,0,Math.PI*2);
          c2.fillStyle=glow; c2.fill();
          // Bubble
          c2.beginPath(); c2.arc(bx,by,bsize,0,Math.PI*2);
          c2.fillStyle=col; c2.fill();
          c2.strokeStyle="#fff"; c2.lineWidth=1; c2.stroke();
          // Label
          c2.fillStyle="#fff"; c2.font="bold 10px Arial";
          c2.fillText(p.otd+"%",bx+bsize+2,by+4);
          visible.push({p,bx,by,bsize});
        });
        return visible;
      };

      let visiblePlants=[];
      const loop=()=>{
        if(autoRot) rotY+=0.005;
        visiblePlants=draw();
        requestAnimationFrame(loop);
      };
      loop();

      // Tooltip
      ctx2.addEventListener("mousemove",e=>{
        const rect=ctx2.getBoundingClientRect();
        const mx=e.clientX-rect.left, my=e.clientY-rect.top;
        let hit=null;
        for(const {p,bx,by,bsize} of visiblePlants){
          if(Math.hypot(mx-bx,my-by)<bsize+4){hit=p;break;}
        }
        if(hit){
          const sc=hit.status==="Green"?"#2dc653":hit.status==="Amber"?"#f4a21e":"#e63946";
          tip.style.display="block";
          tip.style.left=(e.clientX-wrap.getBoundingClientRect().left+12)+"px";
          tip.style.top=(e.clientY-wrap.getBoundingClientRect().top-10)+"px";
          tip.innerHTML=`<b>${hit.name}</b>
            <div class="r"><span class="l">Country</span><span class="v">${hit.country}</span></div>
            <div class="r"><span class="l">Region</span><span class="v">${hit.region}</span></div>
            <div class="r"><span class="l">OTD %</span><span class="v" style="color:${sc}">${hit.otd}%</span></div>
            <div class="r"><span class="l">OTQ %</span><span class="v">${hit.otq}%</span></div>
            <div class="r"><span class="l">OTIF %</span><span class="v">${hit.otif}%</span></div>
            <div class="r"><span class="l">Gross Profit</span><span class="v">$${hit.gross_profit}M</span></div>
            <div class="r"><span class="l">Cash</span><span class="v">$${hit.cash}M</span></div>
            <div class="r"><span class="l">Headcount</span><span class="v">${hit.headcount}</span></div>`;
        } else { tip.style.display="none"; }
      });
      ctx2.addEventListener("mousedown",e=>{dragging=true;autoRot=false;const r=ctx2.getBoundingClientRect();px=e.clientX-r.left;py=e.clientY-r.top;});
      ctx2.addEventListener("mouseup",()=>{dragging=false;setTimeout(()=>autoRot=true,3000);});
      ctx2.addEventListener("mousemove",e=>{
        if(!dragging) return;
        const r=ctx2.getBoundingClientRect();
        rotY+=(e.clientX-r.left-px)*0.01; rotX+=(e.clientY-r.top-py)*0.008;
        rotX=Math.max(-1,Math.min(1,rotX));
        px=e.clientX-r.left; py=e.clientY-r.top;
      });
    }
  }
  customElements.define("com-custom-plantglobe", PlantGlobe);
})();
