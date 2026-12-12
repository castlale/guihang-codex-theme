(async (cssText, artDataUrl, theme, initialUsage) => {
  const STATE_KEY = "__CODEX_THEME_STUDIO_STATE__";
  const STYLE_ID = "codex-theme-studio-style";
  const DECORATIONS_ID = "codex-theme-studio-decorations";
  const MARKER = "codex-theme-studio-skin";
  window.__CODEX_THEME_STUDIO_DISABLED__ = false;
  const prefs=["diana-porcelain","diana-night"].includes(theme.id) && ["4.0.0","4.1.0","4.1.1","5.0.0","5.1.0","5.2.0","5.3.0"].includes(theme.version) ? theme.diana : null;

// Fixed, local Theme Studio extension. No theme-supplied scripts or data access.
function createDianaRipple() {
  const W = 7, H = 15, step = 1 / 600;
  const chars = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const smooth = v => {
    const k = Math.max(0, Math.min(1, v));
    return k * k * (3 - 2 * k);
  };
  function hash(x, y) {
    let v = (374761393 * x + 668265263 * y) | 0;
    v = ((v ^ (v >>> 13)) * 1274126177) | 0;
    return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x-i);
    const a = hash(i, j), b = hash(i, j+1);
    const top = a + (hash(i+1,j) - a) * u;
    return top + (b + (hash(i+1,j+1) - b) * u - top) * smooth(y-j);
  }
  const fbm = (x,y) => (noise(x,y)*4 + noise(2.1*x+7,2.1*y+3)*2 + noise(4.3*x+13,4.3*y+11))/7;
  function glyph(x,y,t) {
    const n = hash(x*131+t,y*197+t*7);
    return hash(x*7+t*13,y*11+t*3) < .3 ? Math.floor(n*10) : 10 + Math.floor(n*52);
  }

  function field(cols, rows) {
    const count = cols * rows, floats = () => new Float32Array(count);
    const h = floats(), v = floats(), speed2 = floats(), drag = floats(), turbulence = floats();
    const glow = floats(), patch = floats(), mask = floats(), data = new Uint8Array(count * 4);
    const clouds = new Map(), sources = [], phase = Math.random()*1000;
    let active = false, acc = 0, tick = -1;
    mask.fill(1);
    for (let y=0; y<rows; y++) for (let x=0; x<cols; x++) {
      const i=y*cols+x, dx=x*W, dy=y*H;
      const edge = Math.min(x,y,cols-x-1,rows-y-1);
      drag[i] = 1 + 12*Math.max(0,1-edge/6)**2;
      turbulence[i] = Math.min(1.4,Math.max(.3,1+1.44*(fbm(dx/180+phase,dy/180+phase)-.5)));
      patch[i] = .3 + .7*smooth((fbm((dx+W/2)/60+31,(dy+H/2)/60+17)-.35)/.3);
    }
    function disturb(cx,cy) {
      if(prefs) {
        // Two analytic wave fronts replace the 600 Hz integration loop.
        if(sources.length===2)sources.shift();
        const distance=floats();
        for(let i=0;i<count;i++)distance[i]=Math.hypot((i%cols-cx)*W,(Math.floor(i/cols)-cy)*H);
        sources.push({distance,time:0});
        return;
      }
      const duration = (1 + Math.floor(Math.random()*2))/6;
      const radius = 36*(.7 + Math.random()*1.1), amplitude = 1.4*(.6 + Math.random()*.8);
      // Calculate each source's Gaussian footprint just once, outside the 600 Hz loop.
      const indexes = [], weights = [];
      for (let y=0; y<rows; y++) for (let x=0; x<cols; x++) {
        const i=y*cols+x, dx=(x-cx)*W, dy=(y-cy)*H;
        const speed=(80+1020*Math.exp(-Math.hypot(dx,dy)/240))*turbulence[i];
        speed2[i]=Math.max(speed2[i],speed*speed);
        if (Math.abs(x-cx)<=Math.ceil(3*radius/W) && Math.abs(y-cy)<=Math.ceil(3*radius/H)) {
          indexes.push(i);
          weights.push(Math.exp(-(dx*dx+dy*dy)/(2*radius*radius)));
        }
      }
      sources.push({time:0,duration,amplitude,indexes,weights});
      active=true;
    }
    function integrate() {
      for (let y=0,i=0; y<rows; y++) for (let x=0; x<cols; x++,i++) {
        const u=h[i];
        const lap=((x?h[i-1]:u)+(x+1<cols?h[i+1]:u)-2*u)/(W*W)
          + ((y?h[i-cols]:u)+(y+1<rows?h[i+cols]:u)-2*u)/(H*H);
        v[i] += (speed2[i]*lap - drag[i]*v[i])*step;
      }
      let peak=0;
      for (let i=0; i<count; i++) {
        h[i] += v[i]*step;
        peak=Math.max(peak,Math.abs(h[i]));
      }
      for (let j=0; j<sources.length; j++) {
        const s=sources[j], omega=12*Math.PI;
        const power=s.amplitude*Math.sin(Math.PI*s.time/s.duration)*Math.cos(omega*s.time)*omega*step;
        for (let i=0;i<s.indexes.length;i++) h[s.indexes[i]] += power*s.weights[i];
        s.time+=step;
        if(s.time>=s.duration) sources.splice(j--,1);
      }
      active=sources.length>0 || peak>.003;
      if(!active) { h.fill(0); v.fill(0); speed2.fill(0); }
    }
    function update(ms,dt,dark) {
      if(prefs){
        for(const wave of sources)wave.time+=dt;
        while(sources.length && sources[0].time>=1.2)sources.shift();
      }
      if(active) {
        acc+=Math.min(.05,dt);
        while(acc>=step) { if(active) integrate(); acc-=step; }
      }
      const next=Math.floor(ms/500), offset=Math.floor(ms*.008/W);
      const fade=Math.exp(-Math.min(dt,.1)/1.2);
      let busy=active || sources.length>0;
      for(const key of clouds.keys()) if(key<offset || key>=offset+cols) clouds.delete(key);
      for(let x=0; x<cols; x++) {
        const key=x+offset;
        let col=clouds.get(key);
        if(!col) {
          col=new Float32Array(rows);
          for(let y=0;y<rows;y++) col[y]=smooth((fbm((key+.5)*W/100,(y+.5)*H/100)-.595)/.2);
          clouds.set(key,col);
        }
        for(let y=0; y<rows; y++) {
          const i=y*cols+x, p=i*4;
          let blue=active ? Math.tanh(3.5*Math.abs(h[i])) : 0;
          if(prefs){
            for(let j=0;j<sources.length;j++){
              const wave=sources[j],t=wave.time;
              const d=wave.distance[i] - 510*t*(1-.24*t);
              if(d>66||d< -145)continue;
              const pulse=Math.max(smooth(1-Math.abs(d)/50),.46*smooth(1-Math.abs(d+80)/62));
              blue=Math.max(blue,pulse*(1-smooth(t/1.2)));
            }
          }
          const light=Math.max(glow[i]*fade,blue);
          glow[i]=prefs ? blue : light<.01 ? 0 : light;
          if(glow[i]) busy=true;
          const alpha=mask[i]*Math.min(1,(dark ? .24 : .26)*col[y]+(prefs?.water==="full"?.036:prefs?.water==="light"?.018:0)+(glow[i]?patch[i]*(.3*light+.85*blue):0));
          if(next!==tick) data[p]=glyph(x,y,next);
          data[p+1]=alpha<.01 ? 0 : Math.round(alpha*255);
          data[p+2]=glow[i] ? Math.round(blue*255) : 0;
        }
      }
      tick=next;
      return busy;
    }
    // Fade out before reaching controls. Positions are CSS pixels relative to the surface.
    function exclude(rects, accents) {
      mask.fill(1);
      for(const [l,t,r,b] of rects) {
        const pad=44;
        for(let y=Math.max(0,Math.floor((t-pad)/H));y<Math.min(rows,(b+pad)/H);y++) {
          for(let x=Math.max(0,Math.floor((l-pad)/W));x<Math.min(cols,(r+pad)/W);x++) {
            const dx=(x+.5)*W,dy=(y+.5)*H;
            const d=Math.max(l-dx,dx-r,t-dy,dy-b);
            mask[y*cols+x]=Math.min(mask[y*cols+x],smooth((d-10)/32));
          }
        }
      }
      // Only calculated on layout changes. Keep the entire wave visible under the greeting.
      for(const [l,t,r,b] of accents) {
        const cx=(l+r)/2, cy=(t+b)/2, rx=(r-l)*.64+24, ry=(b-t)*.75+22;
        for(let y=Math.max(0,Math.floor((cy-ry)/H));y<Math.min(rows,(cy+ry)/H);y++) {
          for(let x=Math.max(0,Math.floor((cx-rx)/W));x<Math.min(cols,(cx+rx)/W);x++) {
            const u=((x+.5)*W-cx)/rx, v=((y+.5)*H-cy)/ry;
            const gain=.58+.42*smooth(u*u+v*v);
            mask[y*cols+x]=Math.min(mask[y*cols+x],gain);
          }
        }
      }
    }
    return {data,disturb,update,exclude};
  }
  function renderer(canvas,gl,cols,rows) {
    const program=gl.createProgram();
    function shader(type,body) {
      const id=gl.createShader(type);
      gl.shaderSource(id,"#version 300 es\n"+body);
      gl.compileShader(id);
      if(!gl.getShaderParameter(id,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(id));
      gl.attachShader(program,id);
      gl.deleteShader(id);
    }
    shader(gl.VERTEX_SHADER,`
      void main(){
        vec2 uv=vec2((gl_VertexID<<1)&2, gl_VertexID&2);
        gl_Position=vec4(uv*2.-1.,0.,1.);
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      uniform vec2 resolution, grid;
      uniform sampler2D cells, atlas;
      uniform vec3 ink, wave;
      uniform float quiet;
      out vec4 pixel;
      void main(){
        vec2 p=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y)*grid/resolution;
        vec4 cell=texelFetch(cells,ivec2(p),0);
        vec2 uv=(fract(p)+vec2(round(255.*cell.r),0.))/vec2(62.,1.);
        float alpha=texture(atlas,uv).a * cell.g * mix(quiet,1.,smoothstep(0.,.4,cell.b));
        pixel=vec4(mix(ink,wave,cell.b)*alpha,alpha);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniform=name=>gl.getUniformLocation(program,name);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(uniform("resolution"),canvas.width,canvas.height);
    gl.uniform2f(uniform("grid"),cols,rows);
    function texture(name,unit,filter) {
      const tex=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+unit);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,key,filter);
      for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
      gl.uniform1i(uniform(name),unit);
      return tex;
    }
    const ratio=canvas.width/(cols*W), w=Math.ceil(ratio*W), h=Math.ceil(ratio*H);
    const sheet=document.createElement("canvas");
    sheet.width=w*chars.length;
    sheet.height=h;
    const ctx=sheet.getContext("2d");
    ctx.scale(w/W,h/H);
    ctx.fillStyle="white";
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.font="10px Consolas,monospace";
    for(let i=0;i<chars.length;i++) ctx.fillText(chars[i],W*(i+.5),H/2);
    const atlas=texture("atlas",1,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
    const cells=texture("cells",0,gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,cols,rows);
    const ink=uniform("ink"),wave=uniform("wave"),quiet=uniform("quiet");
    return {
      draw(data,colors) {
        gl.uniform3fv(ink,colors.ink);
        gl.uniform3fv(wave,colors.wave);
        gl.uniform1f(quiet,colors.quiet);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,cols,rows,gl.RGBA,gl.UNSIGNED_BYTE,data);
        gl.drawArrays(gl.TRIANGLES,0,3);
      },
      dispose() {
        gl.deleteTexture(cells);
        gl.deleteTexture(atlas);
        gl.deleteProgram(program);
      }
    };
  }
  function mount(main) {
    const canvas=document.createElement("canvas");
    canvas.id="diana-glyph-water";
    canvas.setAttribute("aria-hidden","true");
    canvas.style.cssText="position:fixed;pointer-events:none;display:block";
    const gl=canvas.getContext("webgl2",{alpha:true,antialias:false,premultipliedAlpha:true});
    if(!gl) return null;
    const events=new AbortController(), opts={signal:events.signal,passive:true};
    let clock=performance.now();
    let typing=0,resizing=0,blurred=false,manual=false;
    const dormant=()=>prefs && (blurred || typing || resizing);
    const still=()=>reduced.matches || prefs?.paused || prefs?.water==="still" || manual;
    let view,sim,cols,rows,scale,raf,timer,last=0,elapsed=0,paused=false,layout="",dead=false;
    document.body.append(canvas);
    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      raf=timer=0;
    }
    function request() {
      clearTimeout(timer);
      if(!raf && !dead && !dormant() && !document.hidden && !gl.isContextLost()) raf=requestAnimationFrame(frame);
    }
    const color=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    let palette, paletteKey="";
    function frame(now) {
      raf=0;
      if(dead || !view || gl.isContextLost() || document.hidden || dormant()) return;
      if(!main.isConnected || !main.classList.contains("codex-theme-home-shell")) return dispose();
      const dt=Math.max(0,now-last)/1000;
      last=now;
      if(!paused) elapsed+=Math.max(0,now-clock);
      clock=now;
      const style=getComputedStyle(canvas);
      const a=style.getPropertyValue("--water-ink").trim(), b=style.getPropertyValue("--water-wave").trim();
      const q=Number(style.getPropertyValue("--water-idle"));
      if(paletteKey!==a+b+q) {
        if(![a,b].every(v=>/^#[0-9a-f]{6}$/i.test(v))) return dispose();
        paletteKey=a+b+q;
        palette={ink:color(a),wave:color(b),quiet:q};
      }
      const busy=sim.update(reduced.matches?0:elapsed,paused?0:dt,document.body.hasAttribute("data-ds-dark-theme"));
      view.draw(sim.data,palette);
      if(paused) return;
      if(busy) timer=setTimeout(request,Math.max(0,(prefs ? (prefs.water==="full"?34:45):26)-(performance.now()-now)));
      else timer=setTimeout(request,501-elapsed%500);
    }
    function sync(force=false) {
      if(dead || gl.isContextLost() || (prefs && resizing && force!==true)) return;
      const box=main.getBoundingClientRect();
      const zoom=canvas.currentCSSZoom || 1;
      const width=Math.round(box.width/zoom), height=Math.round(box.height/zoom);
      if(!width || !height || !box.width || !box.height) { stop(); canvas.hidden=true; canvas.style.display="none"; return; }
      const sx=1/zoom,sy=1/zoom;
      const rects=[], accents=[];
      for(const node of main.querySelectorAll('header,footer,h1,h2,.heading-xl,[data-testid="home-icon"],[class*="ComposerLayoutRoot-"],.composer-surface-chrome,button,a[href],textarea,input,[contenteditable=true],[role=button],[role=tab]')) {
        const r=node.getBoundingClientRect();
        if(!r.width || !r.height) continue;
        const greeting=node.closest('.heading-xl,h1,h2,[data-testid="home-icon"]');
        if(greeting && greeting!==node) continue; // Project selector inside the greeting.
        const area=[(r.left-box.left)*sx,(r.top-box.top)*sy,(r.right-box.left)*sx,(r.bottom-box.top)*sy];
        (greeting ? accents : rects).push(area);
      }
      const key=JSON.stringify([box.left,box.top,sx,sy,width,height,rects,accents]);
      const dpr=Math.min(devicePixelRatio||1,2);
      const reset=force===true || !view || cols!==Math.ceil(width/W) || rows!==Math.ceil(height/H) || dpr!==scale;
      if(!reset && layout===key && !canvas.hidden) return;
      layout=key;
      canvas.hidden=false;
      Object.assign(canvas.style,{display:"block",left:box.left*sx+"px",top:box.top*sy+"px"});
      if(reset) {
        scale=dpr; cols=Math.ceil(width/W); rows=Math.ceil(height/H);
        view?.dispose();
        canvas.width=Math.round(W*cols*scale);
        canvas.height=Math.round(H*rows*scale);
        view=renderer(canvas,gl,cols,rows);
        sim=field(cols,rows);
        last=performance.now();
      }
      // Crop partial cells at the edges without stretching any glyph.
      canvas.style.width=cols*W+"px";
      canvas.style.height=rows*H+"px";
      canvas.style.clipPath="inset(0 "+(cols*W-width)+"px "+(rows*H-height)+"px 0)";
      const factor=box.width / (main.offsetWidth*zoom);
      canvas.style.setProperty("--portrait-width",362*factor+"px");
      canvas.style.setProperty("--mask-x",(cols*W-width)+"px");
      canvas.style.setProperty("--mask-y",(rows*H-height)+"px");
      sim.exclude(rects,accents);
      request();
    }
    function press(e) {
      if(e.button!==0 || paused || dormant() || !sim || gl.isContextLost() || document.hidden) return;
      if(e.target.closest?.('button,a,input,textarea,[contenteditable=true],[role=button],[class*="ComposerLayoutRoot-"],.composer-surface-chrome'))return;
      const r=canvas.getBoundingClientRect();
      const x=Math.floor((e.clientX-r.left)*cols/r.width), y=Math.floor((e.clientY-r.top)*rows/r.height);
      if(x<0 || x>=cols || y<0 || y>=rows) return;
      sim.disturb(x,y);
      last=performance.now();
      request();
    }
    function pause(value) {
      manual=value;paused=still();
      stop();
      clock=last=performance.now();
      if(reduced.matches && sim) { elapsed=0; sync(true); }
      else if(!paused) request();
    }
    function finishResize(){
      resizing=0;
      if(dead)return;
      clock=last=performance.now();
      sync();request();
    }
    function resized(){
      if(!prefs)return sync();
      stop();clearTimeout(resizing);
      resizing=setTimeout(finishResize,135);
    }
    const resize=new ResizeObserver(resized);
    function dispose() {
      if(dead) return;
      dead=true;
      clearTimeout(resizing);clearTimeout(typing);
      stop();
      resize.disconnect();
      events.abort();
      view?.dispose();
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      view=sim=null;
    }
    try {
      main.addEventListener("pointerdown",press,{...opts,capture:true});
      main.addEventListener("scroll",sync,opts);
      window.addEventListener("resize",resized,opts);
      if(prefs){
        window.addEventListener("blur",()=>{blurred=true;stop()},opts);
        window.addEventListener("focus",()=>{blurred=false;clock=last=performance.now();request()},opts);
        main.addEventListener("beforeinput",()=>{
          stop();clearTimeout(typing);
          typing=setTimeout(()=>{typing=0;clock=last=performance.now();request()},500);
        },{...opts,capture:true});
      }
      reduced.addEventListener("change",()=>pause(false),opts);
      document.addEventListener("visibilitychange",()=>{stop();clock=last=performance.now();request();},opts);
      canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();stop();},{signal:events.signal});
      canvas.addEventListener("webglcontextrestored",()=>sync(true),opts);
      resize.observe(main);
      const composer=main.querySelector('.composer-surface-chrome,[class*="ComposerLayoutRoot-"]');
      if(composer) resize.observe(composer);
      paused=still();
      sync();
      if(prefs && !document.hasFocus()) {
        stop();frame(performance.now());blurred=true;stop();
      }
      return {main,canvas,dispose,sync,pause};
    } catch { dispose(); return null; }
  }
  let current,failed=false;
  function dispose() { current?.dispose(); current=null; }
  return {
    sync(main) {
      if(current && (current.main!==main || !current.canvas.isConnected)) dispose();
      if(!main || failed) return;
      if(current) current.sync();
      else { current=mount(main); failed=!current; }
    },
    pause(value) { current?.pause(value); },
    dispose
  };
}

  const water = prefs || theme.id === "diana-ripple" && ["3.1.0","3.1.1","3.1.2","3.1.3","3.1.4"].includes(theme.version) ? createDianaRipple() : null;
  const smoothDiana = prefs || water && ["3.1.3","3.1.4"].includes(theme.version);
  const previous = window[STATE_KEY];
  previous?.effects?.dispose();
  previous?.releaseIdle?.();
  const flags=["ceramic","portrait","accent","paused"];
  for(const key of flags){
    const attr="data-diana-"+key;
    if(prefs)document.documentElement.setAttribute(attr,String(prefs[key]));
    else document.documentElement.removeAttribute(attr);
  }
  if(prefs || ["diana-porcelain","diana-night"].includes(previous?.themeId)) document.getElementById(DECORATIONS_ID)?.remove();
  previous?.water?.dispose();
  document.documentElement.classList.remove("diana-portrait-on");
  previous?.observer?.disconnect();
  if (previous?.timer) clearInterval(previous.timer);
  if (previous?.scheduler) clearTimeout(previous.scheduler);
  if (previous?.resize) removeEventListener("resize", previous.resize);

  const sameArt = previous?.themeId === theme.id && previous?.themeVersion === theme.version;
  if (previous?.artUrl && !sameArt) URL.revokeObjectURL(previous.artUrl);
  const artUrl = sameArt ? previous.artUrl : (() => {
    if (!artDataUrl) return "none";
    const comma = artDataUrl.indexOf(",");
    const binary = atob(artDataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return URL.createObjectURL(new Blob([bytes], { type: artDataUrl.slice(5, artDataUrl.indexOf(";")) || "image/png" }));
  })();
  if (artUrl !== "none" && !sameArt) {
    const image = new Image();
    image.src = artUrl;
    try { await image.decode(); } catch { /* Gradient fallback remains usable. */ }
  }

  const visibleRect = (node) => {
    if (!(node instanceof Element)) return null;
    const style = getComputedStyle(node);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return null;
    const rect = node.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1 || rect.bottom <= 0 || rect.right <= 0 || rect.top >= innerHeight || rect.left >= innerWidth) return null;
    return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height };
  };

  const expand = (rect, amount) => ({
    left: rect.left - amount, top: rect.top - amount, right: rect.right + amount, bottom: rect.bottom + amount,
    width: rect.width + amount * 2, height: rect.height + amount * 2,
  });
  const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const interactiveRects = (scope=document) => [...scope.querySelectorAll('button,a[href],input,textarea,select,[contenteditable="true"],[role="button"],[role="link"],[role="menuitem"],[role="option"],[role="tab"]')]
    .filter((node) => !node.closest(`#${DECORATIONS_ID}`))
    .map(visibleRect)
    .filter(Boolean);

  const addText = (parent, className, value) => {
    const node = document.createElement("div");
    node.className = className;
    node.textContent = String(value ?? "");
    parent.appendChild(node);
    return node;
  };

  const createQuotaRows = (parent) => {
    const rows = document.createElement("div");
    rows.className = "cts-quota-rows";
    for (const slot of ["primary", "secondary"]) {
      const row = document.createElement("div");
      row.className = "cts-quota-row";
      row.dataset.window = slot;
      const line = document.createElement("div");
      line.className = "cts-quota-line";
      addText(line, "cts-quota-label", "—");
      addText(line, "cts-quota-value", "—");
      const track = document.createElement("div");
      track.className = "cts-quota-track";
      const fill = document.createElement("div");
      fill.className = "cts-quota-fill";
      track.appendChild(fill);
      row.append(line, track);
      rows.appendChild(row);
    }
    parent.appendChild(rows);
  };

  const createCard = (className, config) => {
    const card = document.createElement("section");
    card.className = `cts-decoration-card ${className}`;
    card.hidden = true;
    const inner = document.createElement("div");
    inner.className = "cts-decoration-inner";
    addText(inner, "cts-decoration-icon", config.icon);
    addText(inner, "cts-decoration-eyebrow", config.eyebrow);
    addText(inner, "cts-decoration-title", config.title);
    addText(inner, "cts-decoration-caption", config.caption);
    if (config.content === "quota") {
      card.dataset.content = "quota";
      createQuotaRows(inner);
    }
    card.appendChild(inner);
    return card;
  };

  const durationLabel = (minutes) => {
    if (!Number.isFinite(minutes) || minutes <= 0) return "Window";
    if (minutes % 1440 === 0) return `${minutes / 1440}d`;
    if (minutes % 60 === 0) return `${minutes / 60}h`;
    return `${minutes}m`;
  };

  const resetLabel = (value) => {
    if (!Number.isFinite(value)) return "";
    try { return new Intl.DateTimeFormat(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value)); }
    catch { return ""; }
  };

  const renderQuotaRow = (card, slot, window) => {
    const row = card.querySelector(`.cts-quota-row[data-window="${slot}"]`);
    if (!row) return;
    row.hidden = !window;
    if (!window) return;
    row.querySelector(".cts-quota-label").textContent = durationLabel(window.windowDurationMins);
    row.querySelector(".cts-quota-value").textContent = `${window.remainingPercent}%`;
    row.querySelector(".cts-quota-fill").style.width = `${window.remainingPercent}%`;
  };

  const updateUsage = (usage) => {
    const card = document.querySelector(`#${DECORATIONS_ID} .cts-sidebar-widget[data-content="quota"]`);
    if (!card) return false;
    if(prefs){
      if(usage?.status==="ready" && usage.staleAt<=Date.now())usage={...usage,status:"stale"};
      const key=usage?.updatedAt+"-"+usage?.status;
      if(card.dataset.snapshot===key)return true;
      card.dataset.snapshot=key;
    }
    const chinese = navigator.language?.toLowerCase().startsWith("zh");
    card.querySelector(".cts-decoration-icon").textContent = "%";
    const eyebrow = card.querySelector(".cts-decoration-eyebrow");
    const title = card.querySelector(".cts-decoration-title");
    const caption = card.querySelector(".cts-decoration-caption");
    eyebrow.textContent = "CODEX / QUOTA";
    const usable = usage?.status === "ready" || usage?.status === "stale";
    if (!usable || (!usage.primary && !usage.secondary && !usage.individual)) {
      title.textContent = chinese ? "额度暂不可用" : "Quota unavailable";
      caption.textContent = chinese ? "只读额度数据当前不可用" : "Read-only data is not available";
      renderQuotaRow(card, "primary", null);
      renderQuotaRow(card, "secondary", null);
      card.dataset.usageStatus = "unavailable";
      return true;
    }
    const primary = usage.primary ?? usage.individual;
    const secondary = usage.secondary;
    title.textContent = usage.reached
      ? (chinese ? "额度已用尽" : "Limit reached")
      : (chinese ? `剩余 ${primary?.remainingPercent ?? secondary?.remainingPercent}%` : `${primary?.remainingPercent ?? secondary?.remainingPercent}% remaining`);
    const reset = resetLabel(primary?.resetsAt ?? secondary?.resetsAt);
    const stateText = usage.status === "stale"
      ? (chinese ? "数据可能已过期" : "May be outdated")
      : (chinese ? "实时只读额度" : "Live read-only usage");
    caption.textContent = `${stateText}${reset ? ` · ${chinese ? "重置" : "resets"} ${reset}` : ""}`;
    renderQuotaRow(card, "primary", primary);
    renderQuotaRow(card, "secondary", secondary);
    card.dataset.usageStatus = usage.status;
    return true;
  };

  const ensureDecorations = () => {
    let container = document.getElementById(DECORATIONS_ID);
    if (!container || container.parentElement !== document.body || container.dataset.themeVersion !== `${theme.id}@${theme.version}`) {
      container?.remove();
      container = document.createElement("div");
      container.id = DECORATIONS_ID;
      container.setAttribute("aria-hidden", "true");
      container.dataset.themeId = theme.id;
      container.dataset.themeVersion = `${theme.id}@${theme.version}`;
      const sidebar = createCard("cts-sidebar-widget", theme.decorations.sidebarWidget);
      sidebar.dataset.slot = "sidebar-gap-widget";
      const corner = createCard("cts-corner-card", theme.decorations.cornerCard);
      corner.dataset.slot = "bottom-corner-card";
      container.append(sidebar, corner);
      document.body.appendChild(container);
    }
    return container;
  };

  const setBox = (node, rect) => {
    if(prefs){
      const z=document.body.currentCSSZoom||1;
      rect={left:rect.left/z,top:rect.top/z,width:rect.width/z,height:rect.height/z};
    }
    node.style.left = `${Math.round(rect.left)}px`;
    node.style.top = `${Math.round(rect.top)}px`;
    node.style.width = `${Math.round(rect.width)}px`;
    node.style.height = `${Math.round(rect.height)}px`;
    delete node.dataset.hiddenReason;
    node.hidden = false;
  };

  const hideCard = (node, reason) => {
    if(!node.hidden)node.hidden=true;
    if(node.dataset.hiddenReason!==reason)node.dataset.hiddenReason=reason;
  };

  const placeSidebarWidget = (node, aside, controls) => {
    if (!theme.decorations.sidebarWidget.enabled) return hideCard(node, "disabled");
    const bounds = visibleRect(aside);
    if (!bounds || bounds.width < 188 || bounds.height < 520) return hideCard(node, "missing-or-compact-sidebar");
    const zoom=prefs?document.body.currentCSSZoom||1:1;
    if(bounds.width<180*zoom)return hideCard(node,"narrow");
    const width = Math.min(176*zoom, bounds.width - 24);
    const height = 142*zoom;
    const insetTop = bounds.top + 76;
    const insetBottom = bounds.bottom - 68;
    const blockers = controls
      .filter((rect) => rect.right > bounds.left && rect.left < bounds.right && rect.bottom > insetTop && rect.top < insetBottom)
      .sort((a, b) => a.top - b.top);
    const gaps = [];
    let cursor = insetTop;
    for (const blocker of blockers) {
      if (blocker.top > cursor) gaps.push({ top: cursor, bottom: blocker.top });
      cursor = Math.max(cursor, blocker.bottom);
    }
    if (cursor < insetBottom) gaps.push({ top: cursor, bottom: insetBottom });
    const gap = gaps.filter((item) => item.bottom - item.top >= height + 18).sort((a, b) => (b.bottom - b.top) - (a.bottom - a.top))[0];
    if (!gap) return hideCard(node, "no-safe-gap");
    const candidate = {
      left: bounds.left + (bounds.width - width) / 2,
      top: gap.top + (gap.bottom - gap.top - height) / 2,
      right: bounds.left + (bounds.width + width) / 2,
      bottom: gap.top + (gap.bottom - gap.top + height) / 2,
      width,
      height,
    };
    if ((prefs ? interactiveRects() : controls).some((rect) => overlaps(candidate, expand(rect, 8)))) return hideCard(node, "interactive-collision");
    setBox(node, candidate);
  };

  const placeCornerCard = (node, main, controls) => {
    if (!theme.decorations.cornerCard.enabled) return hideCard(node, "disabled");
    const bounds = visibleRect(main);
    if (!bounds || bounds.width < 820 || bounds.height < 620) return hideCard(node, "missing-or-compact-main");
    const width = 178;
    const height = 112;
    const candidates = [
      { left: bounds.right - width - 24, top: bounds.bottom - height - 86 },
      { left: bounds.right - width - 24, top: bounds.top + Math.max(92, bounds.height * 0.56) },
    ];
    for (const position of candidates) {
      const candidate = { ...position, right: position.left + width, bottom: position.top + height, width, height };
      if (candidate.top < bounds.top + 58 || candidate.bottom > bounds.bottom - 12) continue;
      if (controls.some((rect) => overlaps(candidate, expand(rect, 10)))) continue;
      setBox(node, candidate);
      return;
    }
    hideCard(node, "no-collision-free-candidate");
  };

  function installDianaEffects(options) {
    const controller=new AbortController();
    const on=(node,type,fn)=>node.addEventListener(type,fn,{capture:true,passive:true,signal:controller.signal});
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const forced=matchMedia("(forced-colors: active)");
    const blocked=()=>options.paused||reduce.matches||forced.matches||document.hidden||!document.hasFocus();
    const editor='main .ProseMirror[data-codex-composer][contenteditable=true]';
    let raf=0, cursor=null, last=null, composing=false, dragging=false, commit=null;
    let watch=null,transcript=null, fadeTimer=0;
    const stats={caret:0,stream:0};
    const ranges=[], buckets=[];
    function reset(){
      cancelAnimationFrame(raf);raf=0;last=null;cursor?.cancel();cursor=null;
      commit=null;
    }
    function clearRanges(){
      clearTimeout(fadeTimer);fadeTimer=0;ranges.length=0;
      for(const b of buckets)b.clear();
    }
    function stop(){
      composing=dragging=false;reset();clearRanges();
    }
    // Read the live collapsed range, including the empty paragraph before its first glyph.
    function point(ed){
      const sel=getSelection();
      if(!sel?.isCollapsed||!sel.rangeCount||!ed.contains(sel.focusNode))return null;
      const node=sel.focusNode, el=node.nodeType===3?node.parentElement:node;
      if(el.closest('[contenteditable=false],code,pre,[dir=rtl]'))return null;
      let r=sel.getRangeAt(0).getClientRects()[0];
      if(!r?.height&&node.nodeType===1&&node.matches('p')&&node.childNodes.length<=1&&(!node.firstChild||node.firstChild.nodeName==='BR')){
        const p=node.getBoundingClientRect(),h=parseFloat(getComputedStyle(node).fontSize)*(ed.currentCSSZoom||1);
        r={left:p.left,top:p.top+(p.height-h)/2,height:h,width:0};
      }
      if(!r?.height||r.width>1)return null;
      const box=ed.getBoundingClientRect(),z=ed.currentCSSZoom||1;
      if(r.left<box.left-1||r.left>box.right+1||r.top<box.top-1||r.top+r.height>box.bottom+1)return null;
      return {ed,x:(r.left-box.left)/z-ed.clientLeft,y:(r.top-box.top)/z-ed.clientTop,h:r.height/z};
    }
    function track(){
      raf=0;
      const ed=document.activeElement;
      if(blocked()||composing||dragging||!ed?.matches(editor))return reset();
      const b=point(ed);
      if(!b)return reset();
      let a=last;last=b;
      if(!a||a.ed!==ed)return;
      if(Math.abs(b.x-a.x)<.3&&Math.abs(b.y-a.y)<.3)return;
      // Interrupted motion continues at the currently painted location.
      if(cursor?.playState==="running"){
        const s=getComputedStyle(ed);
        const x=parseFloat(s.backgroundPositionX),y=parseFloat(s.backgroundPositionY);
        if(s.backgroundPositionX.endsWith("px")&&s.backgroundPositionY.endsWith("px"))a={...a,x,y};
      }
      cursor?.cancel();cursor=null;
      const dx=b.x-a.x,dy=b.y-a.y;
      if(Math.abs(dy)>Math.max(36,b.h*1.9)||Math.abs(dx)>460||Math.abs(dy)>8&&Math.abs(dx)>120)return;
      const s=getComputedStyle(ed),color=s.getPropertyValue("--signal-blue").trim();
      if(s.backgroundImage!=="none"||s.direction!=="ltr"||s.writingMode!=="horizontal-tb"||!/^#[0-9a-f]{6}$/i.test(color))return;
      // Animation owns the only visible caret. Cancellation automatically restores the native one.
      const paint=(p,w)=>({caretColor:"transparent",backgroundImage:"linear-gradient("+color+","+color+")",
        backgroundRepeat:"no-repeat",backgroundSize:w+"px "+b.h+"px",backgroundPosition:p.x+"px "+p.y+"px"});
      const width=Math.min(3.8,2+Math.abs(dx)/14);
      cursor=ed.animate([paint(a,width),paint(b,1.65)],{duration:Math.min(215,142+Math.abs(dx)*.5),easing:"cubic-bezier(.23,.55,.25,1)"});
      if(getComputedStyle(ed).caretColor!=="rgba(0, 0, 0, 0)")return reset();
      stats.caret++;
    }
    function queueCaret(){
      if(!raf&&!dragging&&!composing)raf=requestAnimationFrame(track);
    }
    if(options.caret&&!options.paused){
      on(document,"compositionstart",e=>{
        if(!e.target.matches?.(editor))return;
        reset();composing=true;commit=point(e.target);
      });
      on(document,"compositionend",()=>{
        if(!composing)return;
        composing=false;last=commit;commit=null;queueCaret();
      });
      on(document,"beforeinput",e=>{
        if(!e.target.matches?.(editor)||composing||e.isComposing||blocked())return;
        if(/paste|drop|history|linebreak|paragraph/i.test(e.inputType))return reset();
        if(!last)last=point(e.target);
      });
      on(document,"input",e=>{if(!e.isComposing&&e.target.matches?.(editor))queueCaret()});
      on(document,"focusin",e=>{if(e.target.matches?.(editor))queueCaret()});
      on(document,"selectionchange",()=>{
        if(!document.activeElement?.matches(editor)||composing||dragging)return;
        if(!getSelection()?.isCollapsed)reset();else queueCaret();
      });
      on(document,"pointerdown",e=>{
        if(!e.target.closest?.(editor)||e.button!==0)return reset();
        dragging=true;cancelAnimationFrame(raf);raf=0;cursor?.cancel();cursor=null;
      });
      on(window,"pointerup",()=>{if(dragging){dragging=false;queueCaret()}});
      on(window,"pointercancel",()=>{dragging=false;reset()});
      on(document,"focusout",e=>{if(e.target.matches?.(editor)){composing=dragging=false;reset()}});
      on(document,"scroll",e=>{if(e.target.contains?.(document.activeElement))reset()});
      on(window,"resize",reset);
      queueCaret();
    }
    // Only newly appended prose receives a temporary highlight. No text or node rewrites.
    const names=["diana-ink-0","diana-ink-1","diana-ink-2","diana-ink-3","diana-ink-4"];
    if(options.stream&&!options.paused&&window.Highlight&&CSS.highlights){
      for(const name of names){
        const group=new Highlight();buckets.push(group);CSS.highlights.set(name,group);
      }
    }
    function advance(){
      fadeTimer=0;
      if(blocked())return clearRanges();
      const now=performance.now();
      for(let i=ranges.length-1;i>=0;i--){
        const item=ranges[i],stage=Math.floor((now-item.at)/60);
        if(item.stage===stage)continue;
        buckets[item.stage].delete(item.range);
        if(stage>=buckets.length||!item.range.startContainer.isConnected)ranges.splice(i,1);
        else{item.stage=stage;buckets[stage].add(item.range)}
      }
      if(ranges.length)fadeTimer=setTimeout(advance,50);
    }
    function fade(node,from,now){
      if(node.nodeType!==3||node.length<=from||!node.isConnected||node.length-from>512)return;
      const paragraph=node.parentElement?.closest("p,li");
      if(!paragraph||paragraph.closest('pre,code,table,[role=dialog]')||
        node.parentElement.closest('a,code,kbd,button,pre,.katex,[contenteditable=true]'))return;
      const range=new StaticRange({startContainer:node,startOffset:from,endContainer:node,endOffset:node.length});
      if(ranges.length>=32){const old=ranges.shift();buckets[old.stage].delete(old.range)}
      ranges.push({range,stage:0,at:now});buckets[0].add(range);stats.stream++;
      if(!fadeTimer)fadeTimer=setTimeout(advance,62);
    }
    const prose='[data-markdown-text-style="assistant-message"]';
    function attach(){
      if(!buckets.length)return;
      const root=document.querySelector('[data-app-shell-active-page=true] main [data-rail-chat-transcript=true]')||
        [...document.querySelectorAll('main [data-rail-chat-transcript=true]')].find(n=>n.getClientRects().length);
      if(root===transcript)return;
      watch?.disconnect();clearRanges();transcript=root;
      if(!root)return;
      const recent=new WeakMap();
      watch=new MutationObserver(records=>{
        if(blocked()||records.length>48||!getSelection()?.isCollapsed)return;
        const now=performance.now(),seen=new Set();
        for(const rec of records){
          const node=rec.target,el=node.nodeType===3?node.parentElement:node;
          const md=el?.closest(prose);
          if(!md||!md.isConnected||md.closest('pre,code,table,[role=dialog]'))continue;
          const live=now-(recent.get(md)??-Infinity)<2600;
          if(node.nodeType===3){
            if(seen.has(node)||!rec.oldValue||node.length<=rec.oldValue.length||!node.data.startsWith(rec.oldValue))continue;
            seen.add(node);recent.set(md,now);fade(node,rec.oldValue.length,now);
          }else if(rec.addedNodes.length===1){
            const next=rec.addedNodes[0],old=rec.removedNodes[0];
            if(next.nodeType===3&&old?.nodeType===3&&old.length>0&&next.data.startsWith(old.data)){
              recent.set(md,now);fade(next,old.length,now);
            }else if(!old&&next===node.lastChild){
              if(!live&&node!==md&&el.closest('p,li')&&next.previousSibling)recent.set(md,now);
              if(!live)continue;
              recent.set(md,now);
              if(next.nodeType===3)fade(next,0,now);
              else if(next.matches?.('p,span,li,strong,em')){
                const walker=document.createTreeWalker(next,NodeFilter.SHOW_TEXT);
                for(let j=0;j<8&&walker.nextNode();j++)fade(walker.currentNode,0,now);
              }
            }
          }
        }
      });
      watch.observe(root,{subtree:true,childList:true,characterData:true,characterDataOldValue:true});
    }
    // Only bind the thread that actually rendered a wide-screen orbit.
    let orbitPanel=null, resumeOrbit=0;
    function endOrbitScroll(){
      clearTimeout(resumeOrbit);
      orbitPanel?.removeAttribute("data-orbit-scrolling");
      resumeOrbit=0;
    }
    function onThreadScroll(event){
      if(!event.target.classList?.contains("thread-scroll-container"))return;
      if(!resumeOrbit)orbitPanel.setAttribute("data-orbit-scrolling","");
      clearTimeout(resumeOrbit);
      resumeOrbit=setTimeout(endOrbitScroll,240);
    }
    function bindOrbitPanel(node){
      if(node===orbitPanel)return;
      endOrbitScroll();
      orbitPanel?.removeEventListener("scroll",onThreadScroll,true);
      orbitPanel=node;
      if(node)on(node,"scroll",onThreadScroll);
    }
    if(theme.version==="5.3.0"){
      const lifetime={signal:controller.signal};
      const syncOrbitFocus=()=>document.documentElement.toggleAttribute("data-orbit-sleep",document.hidden||!document.hasFocus());
      window.addEventListener("blur",syncOrbitFocus,lifetime);
      window.addEventListener("focus",syncOrbitFocus,lifetime);
      document.addEventListener("visibilitychange",syncOrbitFocus,lifetime);
      on(document,"animationstart",event=>{
        if(event.animationName==="lunar-earth")bindOrbitPanel(event.target);
      });
      on(document,"animationcancel",event=>{
        if(event.animationName==="lunar-earth"&&event.target===orbitPanel)bindOrbitPanel(null);
      });
      // Reapplying preferences can preserve CSS animations without a new start event.
      if(previous?.themeVersion===theme.version){
        const current=document.getAnimations().find(a=>a.animationName==="lunar-earth");
        if(current?.effect?.target)bindOrbitPanel(current.effect.target);
      }
      syncOrbitFocus();
    }
    on(window,"blur",stop);on(document,"visibilitychange",stop);on(reduce,"change",stop);on(forced,"change",stop);
    attach();
    return {attach,stats,dispose(){
      watch?.disconnect();controller.abort();stop();
      bindOrbitPanel(null);
      document.documentElement.removeAttribute("data-orbit-sleep");
      buckets.forEach((b,i)=>{if(CSS.highlights.get(names[i])===b)CSS.highlights.delete(names[i])});
    }};
  }
  // A palette can change without a version bump. Compare only on injection, never on scroll.
  let initialStyleCheck = true;
  const ensure = () => {
    window[STATE_KEY]?.effects?.attach();
    if (window.__CODEX_THEME_STUDIO_DISABLED__) return;
    const root = document.documentElement;
    if (!root || !document.body) return;
    if (!root.classList.contains(MARKER) || root.dataset.codexThemeStudio !== theme.id || root.dataset.codexThemeStudioVersion !== theme.version || !root.style.getPropertyValue("--codex-theme-art")) {
    root.classList.add(MARKER);
    root.dataset.codexThemeStudio = theme.id;
    root.dataset.codexThemeStudioVersion = theme.version;
    root.style.setProperty("--codex-theme-art", artUrl === "none" ? "none" : `url("${artUrl}")`);

    }
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      (document.head || root).appendChild(style);
    }
    if (style.dataset.themeVersion !== `${theme.id}@${theme.version}` ||
        (initialStyleCheck && style.textContent !== cssText)) {
      style.textContent = cssText;
      style.dataset.themeVersion = `${theme.id}@${theme.version}`;
    }
    initialStyleCheck = false;

    // During a conversation, streamed tokens and virtual list rows do not affect a home-only canvas.
    if (smoothDiana && !(prefs?.sidebar && prefs.quota) && !document.querySelector('[data-testid="home-icon"],[class*="HomeComposer-"],.codex-theme-home-shell') && document.getElementById(DECORATIONS_ID)?.hidden) return;
    const composer = water && [...document.querySelectorAll('main [class*="ComposerLayoutRoot-"]')].find(n=>visibleRect(n) && !n.closest('.messaging-root, [role="dialog"]'));
    const pane = composer?.closest?.('main');
    const main = pane || document.querySelector("main.main-surface") || document.querySelector("main");
    const hasVisible = (root,selector) => [...root.querySelectorAll(selector)].some(visibleRect);
    const isLanding = pane && hasVisible(pane,'[data-testid="home-icon"],[class*="HomeComposer-"]') && !composer.closest('.thread-composer-column');
    const visiblePopup = hasVisible(document,'[role="dialog"],[aria-modal="true"],[role="menu"],[role="listbox"],[popover]:popover-open');
    const home = pane ? (isLanding ? pane : null) : document.querySelector('[role="main"]:has([data-testid="home-icon"])');
    document.querySelectorAll(".codex-theme-home").forEach((node) => node.classList.toggle("codex-theme-home", node === home));
    document.querySelectorAll(".codex-theme-home-shell").forEach((node) => node.classList.toggle("codex-theme-home-shell", Boolean(home && node===main)));
    home?.classList.add("codex-theme-home");
    if (home && main) main.classList.add("codex-theme-home-shell");

    const container = ensureDecorations();
    updateUsage(window[STATE_KEY]?.usage ?? initialUsage);
    const sidebarWidget = container.querySelector(".cts-sidebar-widget");
    const cornerCard = container.querySelector(".cts-corner-card");
    const dialogOpen = water ? visiblePopup : Boolean(document.querySelector('[role="dialog"],[aria-modal="true"]'));
    water?.sync(home && main?.contains(home) && !dialogOpen && prefs?.water!=="off" ? main : null);
    const compact = innerWidth < 1180 || innerHeight < 720;
    const quotaVisibleOnTasks = theme.decorations.sidebarWidget.content === "quota";
    const hideAll=dialogOpen || compact || (!home && !quotaVisibleOnTasks);
    if(container.hidden!==hideAll)container.hidden=hideAll;
    if (container.hidden) {
      if(smoothDiana) root.classList.remove("diana-portrait-on");
      const reason = dialogOpen ? "dialog-open" : compact ? "compact-window" : "not-home";
      hideCard(sidebarWidget, reason);
      hideCard(cornerCard, reason);
      return;
    }
    const aside=document.querySelector("aside.app-shell-left-panel");
    // Check for space in the sidebar before measuring unrelated conversation controls.
    const controls=prefs && !home ? (aside ? interactiveRects(aside) : []) : interactiveRects();
    placeSidebarWidget(sidebarWidget, aside, controls);
    if(prefs)window.__CODEX_THEME_STUDIO_SWITCHER_STATE__?.syncGauge?.();
    if (home && (!prefs || prefs.portrait && innerWidth>1650 && main.getBoundingClientRect().width>1440)) placeCornerCard(cornerCard, main, controls);
    else hideCard(cornerCard, "not-home");
    if(smoothDiana) root.classList.toggle("diana-portrait-on", !!home && !cornerCard.hidden);
  };

  const cleanup = () => {
    window.__CODEX_THEME_STUDIO_DISABLED__ = true;
    const state = window[STATE_KEY];
    state?.water?.dispose();
    state?.effects?.dispose();
    for(const key of flags)document.documentElement.removeAttribute("data-diana-"+key);
    document.documentElement.classList.remove("diana-portrait-on");
    state?.observer?.disconnect();
    if (state?.timer) clearInterval(state.timer);
    if (state?.scheduler) clearTimeout(state.scheduler);
    if (state?.resize) removeEventListener("resize", state.resize);
    state?.releaseIdle?.();
    document.documentElement?.classList.remove(MARKER);
    if (document.documentElement) {
      delete document.documentElement.dataset.codexThemeStudio;
      delete document.documentElement.dataset.codexThemeStudioVersion;
      document.documentElement.style.removeProperty("--codex-theme-art");
    }
    document.querySelectorAll(".codex-theme-home").forEach((node) => node.classList.remove("codex-theme-home"));
    document.querySelectorAll(".codex-theme-home-shell").forEach((node) => node.classList.remove("codex-theme-home-shell"));
    document.getElementById(STYLE_ID)?.remove();
    document.getElementById(DECORATIONS_ID)?.remove();
    if (state?.artUrl && state.artUrl !== "none") URL.revokeObjectURL(state.artUrl);
    delete window[STATE_KEY];
    return true;
  };

  let scheduler = null;
  let sidebarTimer=0;
  const refreshSidebar=()=>{
    clearTimeout(sidebarTimer);
    sidebarTimer=setTimeout(()=>{
      sidebarTimer=0;
      if(!document.hidden&&window[STATE_KEY]?.ensure===ensure)ensure();
    },450);
  };
  const schedule = () => {
    if (scheduler) clearTimeout(scheduler);
    scheduler = setTimeout(() => { scheduler = null; ensure(); }, 160);
    if (window[STATE_KEY]) window[STATE_KEY].scheduler = scheduler;
  };
  const observer = new MutationObserver(smoothDiana ? records => {
    if (scheduler||document.hidden) return;
    for(const record of records) {
      if(prefs && record.target.closest?.("aside.app-shell-left-panel")){
        if(prefs.sidebar&&prefs.quota)refreshSidebar();
        continue;
      }
      if (record.target instanceof Element && record.target.closest('.thread-scroll-container, aside.app-shell-left-panel, .ProseMirror, #codex-theme-studio-decorations')) continue;
      schedule();
      return;
    }
  } : schedule);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  if (water) {
    const routes = new MutationObserver(smoothDiana ? () => {
      if(!scheduler && document.querySelector('.codex-theme-home-shell')) schedule();
    } : schedule);
    routes.observe(document.body,{subtree:true,attributes:true,attributeFilter:['inert','aria-hidden','data-state']});
    const release=water.dispose;
    water.dispose=()=>{routes.disconnect();release()};
  }
  const resize = () => schedule();
  addEventListener("resize", resize, { passive: true });
  const resume=()=>{if(!document.hidden)schedule()};
  const timer = setInterval(()=>{if(!document.hidden&&!sidebarTimer)ensure()},prefs?12000:4000);
  document.addEventListener("visibilitychange",resume);
  const releaseIdle=()=>{clearTimeout(sidebarTimer);document.removeEventListener("visibilitychange",resume)};
  window[STATE_KEY] = { water, cleanup, ensure, updateUsage, usage: initialUsage, observer, resize, timer, scheduler, artUrl, themeId: theme.id, themeVersion: theme.version };
  window[STATE_KEY].releaseIdle=releaseIdle;
  if(prefs)window[STATE_KEY].effects=installDianaEffects(prefs);
  ensure();
  return { installed: true, themeId: theme.id, version: theme.version };
})(__CTS_CSS_JSON__, __CTS_ART_JSON__, __CTS_THEME_JSON__, __CTS_USAGE_JSON__)
