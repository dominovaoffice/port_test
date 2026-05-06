// ═══════════════════════════════════════════════════════════════
//  TrueFocus — Vanilla JS port of the React Bits component
// ═══════════════════════════════════════════════════════════════
function initTrueFocus(containerId, options) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const {
    sentence = 'True Focus',
    separator = ' ',
    manualMode = false,
    blurAmount = 5,
    borderColor = 'green',
    glowColor = 'rgba(0, 255, 0, 0.6)',
    animationDuration = 0.5,
    pauseBetweenAnimations = 1
  } = options || {};

  const words = sentence.split(separator);
  let currentIndex = 0;
  let lastActiveIndex = null;
  let interval = null;

  // Build HTML
  let html = '';
  words.forEach((word, index) => {
    html += `<span class="focus-word" data-index="${index}" style="--border-color: ${borderColor}; --glow-color: ${glowColor}; transition: filter ${animationDuration}s ease">${word}</span>`;
  });
  
  html += `
    <div class="focus-frame" style="--border-color: ${borderColor}; --glow-color: ${glowColor}; transition: transform ${animationDuration}s ease, width ${animationDuration}s ease, height ${animationDuration}s ease, opacity ${animationDuration}s ease">
      <span class="corner top-left"></span>
      <span class="corner top-right"></span>
      <span class="corner bottom-left"></span>
      <span class="corner bottom-right"></span>
    </div>
  `;
  container.innerHTML = html;
  container.classList.add('focus-container');

  const wordRefs = container.querySelectorAll('.focus-word');
  const frame = container.querySelector('.focus-frame');

  function updateFocus() {
    if (currentIndex === null || currentIndex === -1) {
      frame.style.opacity = '0';
      return;
    }
    frame.style.opacity = '1';

    const parentRect = container.getBoundingClientRect();
    const activeWord = wordRefs[currentIndex];
    if (!activeWord) return;
    const activeRect = activeWord.getBoundingClientRect();

    const x = activeRect.left - parentRect.left;
    const y = activeRect.top - parentRect.top;

    frame.style.transform = `translate(${x}px, ${y}px)`;
    frame.style.width = `${activeRect.width}px`;
    frame.style.height = `${activeRect.height}px`;

    wordRefs.forEach((word, index) => {
      if (index === currentIndex) {
        word.classList.add('active');
        word.style.filter = 'blur(0px)';
      } else {
        word.classList.remove('active');
        word.style.filter = `blur(${blurAmount}px)`;
      }
    });
  }

  // Let browser render the spans so we can getBoundingClientRect
  requestAnimationFrame(() => {
    updateFocus();
  });

  if (!manualMode) {
    interval = setInterval(() => {
      currentIndex = (currentIndex + 1) % words.length;
      updateFocus();
    }, (animationDuration + pauseBetweenAnimations) * 1000);
  }

  wordRefs.forEach((word, index) => {
    word.addEventListener('mouseenter', () => {
      if (manualMode) {
        lastActiveIndex = index;
        currentIndex = index;
        updateFocus();
      }
    });
    word.addEventListener('mouseleave', () => {
      if (manualMode) {
        currentIndex = lastActiveIndex;
        updateFocus();
      }
    });
  });

  window.addEventListener('resize', () => {
    updateFocus();
  });
}

// ═══════════════════════════════════════════════════════════════
//  FallingText — Vanilla JS port of the React Bits component
// ═══════════════════════════════════════════════════════════════
function initFallingText(containerId, targetId, canvasContainerId, options) {
  const container = document.getElementById(containerId);
  const textTarget = document.getElementById(targetId);
  const canvasContainer = document.getElementById(canvasContainerId);

  // MatterJS is loaded via CDN; if not present, exit gently.
  if (!container || !textTarget || !canvasContainer || typeof Matter === 'undefined') return;

  const {
    text = '',
    highlightWords = [],
    highlightClass = 'highlighted',
    trigger = 'hover',
    backgroundColor = 'transparent',
    wireframes = false,
    gravity = 1,
    mouseConstraintStiffness = 0.2,
    fontSize = '1.2rem'
  } = options;

  let effectStarted = false;

  const words = text.split(' ');
  const newHTML = words.map(word => {
    // Determine target word to highlight (ignoring punctuation roughly)
    const cleanWord = word.replace(/[.,]/g, '');
    const isHighlighted = highlightWords.some(hw => cleanWord === hw || cleanWord.startsWith(hw));
    return `<span class="word ${isHighlighted ? highlightClass : ''}">${word}</span>`;
  }).join(' ');

  textTarget.innerHTML = newHTML;
  textTarget.style.fontSize = fontSize;

  function startEffect() {
    if (effectStarted) return;
    effectStarted = true;

    const { Engine, Render, World, Bodies, Runner, Mouse, MouseConstraint } = Matter;

    const containerRect = container.getBoundingClientRect();
    const width = containerRect.width;
    const height = containerRect.height;

    if (width <= 0 || height <= 0) return;

    // Freeze container dimensions so it doesn't collapse
    container.style.width = `${width}px`;
    container.style.height = `${height}px`;

    const engine = Engine.create();
    engine.world.gravity.y = gravity;

    const render = Render.create({
      element: canvasContainer,
      engine,
      options: {
        width,
        height,
        background: backgroundColor,
        wireframes
      }
    });

    const boundaryOptions = { isStatic: true, render: { fillStyle: 'transparent' } };
    const floor = Bodies.rectangle(width / 2, height + 25, width, 50, boundaryOptions);
    const leftWall = Bodies.rectangle(-25, height / 2, 50, height, boundaryOptions);
    const rightWall = Bodies.rectangle(width + 25, height / 2, 50, height, boundaryOptions);
    const ceiling = Bodies.rectangle(width / 2, -25, width, 50, boundaryOptions);

    const wordSpans = textTarget.querySelectorAll('.word');
    const wordBodies = [...wordSpans].map(elem => {
      const rect = elem.getBoundingClientRect();
      const x = rect.left - containerRect.left + rect.width / 2;
      const y = rect.top - containerRect.top + rect.height / 2;

      const body = Bodies.rectangle(x, y, rect.width, rect.height, {
        render: { fillStyle: 'transparent' },
        restitution: 0.8,
        frictionAir: 0.01,
        friction: 0.2
      });

      Matter.Body.setVelocity(body, {
        x: (Math.random() - 0.5) * 5,
        y: 0
      });
      Matter.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.05);
      return { elem, body };
    });

    // Make position absolute and align it with bodies
    wordBodies.forEach(({ elem, body }) => {
      elem.style.position = 'absolute';
      elem.style.left = `${body.position.x - body.bounds.max.x + body.bounds.min.x / 2}px`;
      elem.style.top = `${body.position.y - body.bounds.max.y + body.bounds.min.y / 2}px`;
      elem.style.transform = 'none';
      elem.style.margin = '0';
    });

    canvasContainer.style.pointerEvents = 'auto'; // enable dragging via mouse constraint

    const mouse = Mouse.create(container);
    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: {
        stiffness: mouseConstraintStiffness,
        render: { visible: false }
      }
    });
    render.mouse = mouse;

    World.add(engine.world, [floor, leftWall, rightWall, ceiling, mouseConstraint, ...wordBodies.map(wb => wb.body)]);

    const runner = Runner.create();
    Runner.run(runner, engine);
    Render.run(render);

    function updateLoop() {
      wordBodies.forEach(({ body, elem }) => {
        const { x, y } = body.position;
        elem.style.left = `${x}px`;
        elem.style.top = `${y}px`;
        elem.style.transform = `translate(-50%, -50%) rotate(${body.angle}rad)`;
      });
      Matter.Engine.update(engine);
      requestAnimationFrame(updateLoop);
    }
    updateLoop();
  }

  if (trigger === 'auto') {
    startEffect();
  } else if (trigger === 'scroll') {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        startEffect();
        observer.disconnect();
      }
    }, { threshold: 0.1 });
    observer.observe(container);
  } else if (trigger === 'hover') {
    container.addEventListener('mouseenter', startEffect, { once: true });
  } else if (trigger === 'click') {
    container.addEventListener('click', startEffect, { once: true });
  }
}


// ═══════════════════════════════════════════════════════════════
//  Lightning — Vanilla JS port of the React Bits component
// ═══════════════════════════════════════════════════════════════
function initLightning(canvasId, options) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const {
    hue = 230,
    xOffset = 0,
    speed = 1,
    intensity = 1,
    size = 1
  } = options || {};

  const resizeCanvas = () => {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  };
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
  if (!gl) {
    console.error('WebGL not supported');
    return;
  }

  const vertexShaderSource = `
    attribute vec2 aPosition;
    void main() {
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `;

  const fragmentShaderSource = `
    precision mediump float;
    uniform vec2 iResolution;
    uniform float iTime;
    uniform float uHue;
    uniform float uXOffset;
    uniform float uSpeed;
    uniform float uIntensity;
    uniform float uSize;
    
    #define OCTAVE_COUNT 10

    vec3 hsv2rgb(vec3 c) {
        vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0,4.0,2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
        return c.z * mix(vec3(1.0), rgb, c.y);
    }

    float hash11(float p) {
        p = fract(p * .1031);
        p *= p + 33.33;
        p *= p + p;
        return fract(p);
    }

    float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * .1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
    }

    mat2 rotate2d(float theta) {
        float c = cos(theta);
        float s = sin(theta);
        return mat2(c, -s, s, c);
    }

    float noise(vec2 p) {
        vec2 ip = floor(p);
        vec2 fp = fract(p);
        float a = hash12(ip);
        float b = hash12(ip + vec2(1.0, 0.0));
        float c = hash12(ip + vec2(0.0, 1.0));
        float d = hash12(ip + vec2(1.0, 1.0));
        
        vec2 t = smoothstep(0.0, 1.0, fp);
        return mix(mix(a, b, t.x), mix(c, d, t.x), t.y);
    }

    float fbm(vec2 p) {
        float value = 0.0;
        float amplitude = 0.5;
        for (int i = 0; i < OCTAVE_COUNT; ++i) {
            value += amplitude * noise(p);
            p *= rotate2d(0.45);
            p *= 2.0;
            amplitude *= 0.5;
        }
        return value;
    }

    void mainImage( out vec4 fragColor, in vec2 fragCoord ) {
        vec2 uv = fragCoord / iResolution.xy;
        uv = 2.0 * uv - 1.0;
        uv.x *= iResolution.x / iResolution.y;
        uv.x += uXOffset;
        
        uv += 2.0 * fbm(uv * uSize + 0.8 * iTime * uSpeed) - 1.0;
        
        float dist = abs(uv.x);
        vec3 baseColor = hsv2rgb(vec3(uHue / 360.0, 0.7, 0.8));
        vec3 col = baseColor * pow(mix(0.0, 0.07, hash11(iTime * uSpeed)) / dist, 1.0) * uIntensity;
        col = pow(col, vec3(1.0));
        float a = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
        fragColor = vec4(col, a);
    }

    void main() {
        mainImage(gl_FragColor, gl_FragCoord.xy);
    }
  `;

  const compileShader = (source, type) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };

  const vertexShader = compileShader(vertexShaderSource, gl.VERTEX_SHADER);
  const fragmentShader = compileShader(fragmentShaderSource, gl.FRAGMENT_SHADER);
  if (!vertexShader || !fragmentShader) return;

  const program = gl.createProgram();
  if (!program) return;
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program linking error:', gl.getProgramInfoLog(program));
    return;
  }
  gl.useProgram(program);

  const vertices = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

  const aPosition = gl.getAttribLocation(program, 'aPosition');
  gl.enableVertexAttribArray(aPosition);
  gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

  const iResolutionLocation = gl.getUniformLocation(program, 'iResolution');
  const iTimeLocation = gl.getUniformLocation(program, 'iTime');
  const uHueLocation = gl.getUniformLocation(program, 'uHue');
  const uXOffsetLocation = gl.getUniformLocation(program, 'uXOffset');
  const uSpeedLocation = gl.getUniformLocation(program, 'uSpeed');
  const uIntensityLocation = gl.getUniformLocation(program, 'uIntensity');
  const uSizeLocation = gl.getUniformLocation(program, 'uSize');

  const startTime = performance.now();
  let rafId;

  const render = () => {
    resizeCanvas();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(iResolutionLocation, canvas.width, canvas.height);
    const currentTime = performance.now();
    gl.uniform1f(iTimeLocation, (currentTime - startTime) / 1000.0);
    gl.uniform1f(uHueLocation, hue);
    gl.uniform1f(uXOffsetLocation, xOffset);
    gl.uniform1f(uSpeedLocation, speed);
    gl.uniform1f(uIntensityLocation, intensity);
    gl.uniform1f(uSizeLocation, size);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    rafId = requestAnimationFrame(render);
  };
  rafId = requestAnimationFrame(render);

  return function destroy() {
    window.removeEventListener('resize', resizeCanvas);
    cancelAnimationFrame(rafId);
  };
}

// ═══════════════════════════════════════════════════════════════
//  ShapeGrid — Vanilla JS port of the React Bits component
function initShapeGrid(canvas, options) {
  const {
    direction      = 'diagonal',
    speed          = 0.28,
    borderColor    = '#ffffff',
    squareSize     = 40,
    hoverFillColor = '#222',
    shape          = 'hexagon',
    hoverTrailAmount = 5
  } = options || {};

  const ctx    = canvas.getContext('2d');
  const isHex  = shape === 'hexagon';
  const isTri  = shape === 'triangle';
  const hexHoriz = squareSize * 1.5;
  const hexVert  = squareSize * Math.sqrt(3);

  const gridOffset    = { x: 0, y: 0 };
  let   hoveredSquare = null;
  const trailCells    = [];
  const cellOpacities = new Map();
  let   rafId         = null;

  // ── Resize ──────────────────────────────────────────────────
  function resizeCanvas() {
    canvas.width  = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // ── Shape draw helpers ───────────────────────────────────────
  function drawHex(cx, cy, size) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const vx = cx + size * Math.cos(a);
      const vy = cy + size * Math.sin(a);
      i === 0 ? ctx.moveTo(vx, vy) : ctx.lineTo(vx, vy);
    }
    ctx.closePath();
  }

  function drawCircle(cx, cy, size) {
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.closePath();
  }

  function drawTriangle(cx, cy, size, flip) {
    ctx.beginPath();
    if (flip) {
      ctx.moveTo(cx, cy + size / 2);
      ctx.lineTo(cx + size / 2, cy - size / 2);
      ctx.lineTo(cx - size / 2, cy - size / 2);
    } else {
      ctx.moveTo(cx, cy - size / 2);
      ctx.lineTo(cx + size / 2, cy + size / 2);
      ctx.lineTo(cx - size / 2, cy + size / 2);
    }
    ctx.closePath();
  }

  // ── Draw Grid ────────────────────────────────────────────────
  function drawGrid() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (isHex) {
      const colShift = Math.floor(gridOffset.x / hexHoriz);
      const offsetX  = ((gridOffset.x % hexHoriz) + hexHoriz) % hexHoriz;
      const offsetY  = ((gridOffset.y % hexVert)  + hexVert)  % hexVert;
      const cols = Math.ceil(canvas.width  / hexHoriz) + 3;
      const rows = Math.ceil(canvas.height / hexVert)  + 3;

      for (let col = -2; col < cols; col++) {
        for (let row = -2; row < rows; row++) {
          const cx = col * hexHoriz + offsetX;
          const cy = row * hexVert + ((col + colShift) % 2 !== 0 ? hexVert / 2 : 0) + offsetY;
          const key   = `${col},${row}`;
          const alpha = cellOpacities.get(key);
          if (alpha) {
            ctx.globalAlpha = alpha;
            drawHex(cx, cy, squareSize);
            ctx.fillStyle = hoverFillColor;
            ctx.fill();
            ctx.globalAlpha = 1;
          }
          drawHex(cx, cy, squareSize);
          ctx.strokeStyle = borderColor;
          ctx.stroke();
        }
      }

    } else if (isTri) {
      const halfW    = squareSize / 2;
      const colShift = Math.floor(gridOffset.x / halfW);
      const rowShift = Math.floor(gridOffset.y / squareSize);
      const offsetX  = ((gridOffset.x % halfW)      + halfW)      % halfW;
      const offsetY  = ((gridOffset.y % squareSize)  + squareSize) % squareSize;
      const cols = Math.ceil(canvas.width  / halfW)      + 4;
      const rows = Math.ceil(canvas.height / squareSize) + 4;

      for (let col = -2; col < cols; col++) {
        for (let row = -2; row < rows; row++) {
          const cx   = col * halfW      + offsetX;
          const cy   = row * squareSize + squareSize / 2 + offsetY;
          const flip = ((col + colShift + row + rowShift) % 2 + 2) % 2 !== 0;
          const key   = `${col},${row}`;
          const alpha = cellOpacities.get(key);
          if (alpha) {
            ctx.globalAlpha = alpha;
            drawTriangle(cx, cy, squareSize, flip);
            ctx.fillStyle = hoverFillColor;
            ctx.fill();
            ctx.globalAlpha = 1;
          }
          drawTriangle(cx, cy, squareSize, flip);
          ctx.strokeStyle = borderColor;
          ctx.stroke();
        }
      }

    } else if (shape === 'circle') {
      const offsetX = ((gridOffset.x % squareSize) + squareSize) % squareSize;
      const offsetY = ((gridOffset.y % squareSize) + squareSize) % squareSize;
      const cols = Math.ceil(canvas.width  / squareSize) + 3;
      const rows = Math.ceil(canvas.height / squareSize) + 3;

      for (let col = -2; col < cols; col++) {
        for (let row = -2; row < rows; row++) {
          const cx  = col * squareSize + squareSize / 2 + offsetX;
          const cy  = row * squareSize + squareSize / 2 + offsetY;
          const key = `${col},${row}`;
          const alpha = cellOpacities.get(key);
          if (alpha) {
            ctx.globalAlpha = alpha;
            drawCircle(cx, cy, squareSize);
            ctx.fillStyle = hoverFillColor;
            ctx.fill();
            ctx.globalAlpha = 1;
          }
          drawCircle(cx, cy, squareSize);
          ctx.strokeStyle = borderColor;
          ctx.stroke();
        }
      }

    } else {
      // square (default)
      const offsetX = ((gridOffset.x % squareSize) + squareSize) % squareSize;
      const offsetY = ((gridOffset.y % squareSize) + squareSize) % squareSize;
      const cols = Math.ceil(canvas.width  / squareSize) + 3;
      const rows = Math.ceil(canvas.height / squareSize) + 3;

      for (let col = -2; col < cols; col++) {
        for (let row = -2; row < rows; row++) {
          const sx  = col * squareSize + offsetX;
          const sy  = row * squareSize + offsetY;
          const key = `${col},${row}`;
          const alpha = cellOpacities.get(key);
          if (alpha) {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = hoverFillColor;
            ctx.fillRect(sx, sy, squareSize, squareSize);
            ctx.globalAlpha = 1;
          }
          ctx.strokeStyle = borderColor;
          ctx.strokeRect(sx, sy, squareSize, squareSize);
        }
      }
    }

    // Radial vignette — fades grid toward edges (matches original component + adds depth)
    const grad = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, 0,
      canvas.width / 2, canvas.height / 2,
      Math.sqrt(canvas.width ** 2 + canvas.height ** 2) / 2
    );
    grad.addColorStop(0,   'rgba(0,0,0,0)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0)');
    grad.addColorStop(1,   'rgba(0,0,0,0.82)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // ── Cell opacity interpolation (trail + hover) ───────────────
  function updateCellOpacities() {
    const targets = new Map();
    if (hoveredSquare)
      targets.set(`${hoveredSquare.x},${hoveredSquare.y}`, 1);

    if (hoverTrailAmount > 0) {
      for (let i = 0; i < trailCells.length; i++) {
        const key = `${trailCells[i].x},${trailCells[i].y}`;
        if (!targets.has(key))
          targets.set(key, (trailCells.length - i) / (trailCells.length + 1));
      }
    }

    for (const [key] of targets)
      if (!cellOpacities.has(key)) cellOpacities.set(key, 0);

    for (const [key, opacity] of cellOpacities) {
      const target = targets.get(key) || 0;
      const next   = opacity + (target - opacity) * 0.15;
      next < 0.005 ? cellOpacities.delete(key) : cellOpacities.set(key, next);
    }
  }

  // ── Animation loop ───────────────────────────────────────────
  function updateAnimation() {
    const eff  = Math.max(speed, 0.1);
    const wrapX = isHex ? hexHoriz * 2 : squareSize;
    const wrapY = isHex ? hexVert : isTri ? squareSize * 2 : squareSize;

    switch (direction) {
      case 'right':    gridOffset.x = (gridOffset.x - eff + wrapX) % wrapX; break;
      case 'left':     gridOffset.x = (gridOffset.x + eff + wrapX) % wrapX; break;
      case 'up':       gridOffset.y = (gridOffset.y + eff + wrapY) % wrapY; break;
      case 'down':     gridOffset.y = (gridOffset.y - eff + wrapY) % wrapY; break;
      case 'diagonal':
        gridOffset.x = (gridOffset.x - eff + wrapX) % wrapX;
        gridOffset.y = (gridOffset.y - eff + wrapY) % wrapY;
        break;
    }
    updateCellOpacities();
    drawGrid();
    rafId = requestAnimationFrame(updateAnimation);
  }

  // ── Mouse tracking (exact port of React logic) ───────────────
  function getCell(mouseX, mouseY) {
    if (isHex) {
      const colShift = Math.floor(gridOffset.x / hexHoriz);
      const offsetX  = ((gridOffset.x % hexHoriz) + hexHoriz) % hexHoriz;
      const offsetY  = ((gridOffset.y % hexVert)  + hexVert)  % hexVert;
      const col = Math.round((mouseX - offsetX) / hexHoriz);
      const rowOff = (col + colShift) % 2 !== 0 ? hexVert / 2 : 0;
      const row = Math.round((mouseY - offsetY - rowOff) / hexVert);
      return { x: col, y: row };
    } else if (isTri) {
      const halfW   = squareSize / 2;
      const offsetX = ((gridOffset.x % halfW)      + halfW)      % halfW;
      const offsetY = ((gridOffset.y % squareSize)  + squareSize) % squareSize;
      return {
        x: Math.round((mouseX - offsetX) / halfW),
        y: Math.floor((mouseY - offsetY) / squareSize)
      };
    } else {
      const offsetX = ((gridOffset.x % squareSize) + squareSize) % squareSize;
      const offsetY = ((gridOffset.y % squareSize) + squareSize) % squareSize;
      return {
        x: Math.floor((mouseX - offsetX) / squareSize),
        y: Math.floor((mouseY - offsetY) / squareSize)
      };
    }
  }

  function handleMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const { x: col, y: row } = getCell(e.clientX - rect.left, e.clientY - rect.top);
    if (!hoveredSquare || hoveredSquare.x !== col || hoveredSquare.y !== row) {
      if (hoveredSquare && hoverTrailAmount > 0) {
        trailCells.unshift({ ...hoveredSquare });
        if (trailCells.length > hoverTrailAmount) trailCells.length = hoverTrailAmount;
      }
      hoveredSquare = { x: col, y: row };
    }
  }

  function handleMouseLeave() {
    if (hoveredSquare && hoverTrailAmount > 0) {
      trailCells.unshift({ ...hoveredSquare });
      if (trailCells.length > hoverTrailAmount) trailCells.length = hoverTrailAmount;
    }
    hoveredSquare = null;
  }

  canvas.addEventListener('mousemove', handleMouseMove);
  canvas.addEventListener('mouseleave', handleMouseLeave);
  rafId = requestAnimationFrame(updateAnimation);

  // Return cleanup (mirrors useEffect return in React)
  return function destroy() {
    window.removeEventListener('resize', resizeCanvas);
    cancelAnimationFrame(rafId);
    canvas.removeEventListener('mousemove', handleMouseMove);
    canvas.removeEventListener('mouseleave', handleMouseLeave);
  };
}

// ═══════════════════════════════════════════════════════════════
//  ElectricBorder — Vanilla JS port of the React Bits component
// ═══════════════════════════════════════════════════════════════
const ElectricBorderUtils = (function() {
  const random = (x) => {
    return (Math.sin(x * 12.9898) * 43758.5453) % 1;
  };

  const noise2D = (x, y) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;

    const a = random(i + j * 57);
    const b = random(i + 1 + j * 57);
    const c = random(i + (j + 1) * 57);
    const d = random(i + 1 + (j + 1) * 57);

    const ux = fx * fx * (3.0 - 2.0 * fx);
    const uy = fy * fy * (3.0 - 2.0 * fy);

    return a * (1 - ux) * (1 - uy) + b * ux * (1 - uy) + c * (1 - ux) * uy + d * ux * uy;
  };

  const octavedNoise = (x, octaves, lacunarity, gain, baseAmplitude, baseFrequency, time, seed, baseFlatness) => {
    let y = 0;
    let amplitude = baseAmplitude;
    let frequency = baseFrequency;

    for (let i = 0; i < octaves; i++) {
      let octaveAmplitude = amplitude;
      if (i === 0) octaveAmplitude *= baseFlatness;
      y += octaveAmplitude * noise2D(frequency * x + seed * 100, time * frequency * 0.3);
      frequency *= lacunarity;
      amplitude *= gain;
    }

    return y;
  };

  const getCornerPoint = (centerX, centerY, radius, startAngle, arcLength, progress) => {
    const angle = startAngle + progress * arcLength;
    return {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle)
    };
  };

  const getRoundedRectPoint = (t, left, top, width, height, radius) => {
    const straightWidth = width - 2 * radius;
    const straightHeight = height - 2 * radius;
    const cornerArc = (Math.PI * radius) / 2;
    const totalPerimeter = 2 * straightWidth + 2 * straightHeight + 4 * cornerArc;
    const distance = t * totalPerimeter;

    let accumulated = 0;

    // Top edge
    if (distance <= accumulated + straightWidth) {
      const progress = (distance - accumulated) / straightWidth;
      return { x: left + radius + progress * straightWidth, y: top };
    }
    accumulated += straightWidth;

    // Top-right corner
    if (distance <= accumulated + cornerArc) {
      const progress = (distance - accumulated) / cornerArc;
      return getCornerPoint(left + width - radius, top + radius, radius, -Math.PI / 2, Math.PI / 2, progress);
    }
    accumulated += cornerArc;

    // Right edge
    if (distance <= accumulated + straightHeight) {
      const progress = (distance - accumulated) / straightHeight;
      return { x: left + width, y: top + radius + progress * straightHeight };
    }
    accumulated += straightHeight;

    // Bottom-right corner
    if (distance <= accumulated + cornerArc) {
      const progress = (distance - accumulated) / cornerArc;
      return getCornerPoint(left + width - radius, top + height - radius, radius, 0, Math.PI / 2, progress);
    }
    accumulated += cornerArc;

    // Bottom edge
    if (distance <= accumulated + straightWidth) {
      const progress = (distance - accumulated) / straightWidth;
      return { x: left + width - radius - progress * straightWidth, y: top + height };
    }
    accumulated += straightWidth;

    // Bottom-left corner
    if (distance <= accumulated + cornerArc) {
      const progress = (distance - accumulated) / cornerArc;
      return getCornerPoint(left + radius, top + height - radius, radius, Math.PI / 2, Math.PI / 2, progress);
    }
    accumulated += cornerArc;

    // Left edge
    if (distance <= accumulated + straightHeight) {
      const progress = (distance - accumulated) / straightHeight;
      return { x: left, y: top + height - radius - progress * straightHeight };
    }
    accumulated += straightHeight;

    // Top-left corner
    const progress = (distance - accumulated) / cornerArc;
    return getCornerPoint(left + radius, top + radius, radius, Math.PI, Math.PI / 2, progress);
  };
  
  return { octavedNoise, getRoundedRectPoint };
})();

function initElectricBorder(container, options) {
  if (!container) return;

  const {
    color = '#5227FF',
    speed = 1,
    chaos = 0.12,
    borderRadius = 24
  } = options || {};
  
  // Wrap existing content inside an .eb-content div
  const contentWrapper = document.createElement('div');
  contentWrapper.className = 'eb-content';
  
  while(container.firstChild) {
    contentWrapper.appendChild(container.firstChild);
  }
  
  const canvasContainer = document.createElement('div');
  canvasContainer.className = 'eb-canvas-container';
  const canvas = document.createElement('canvas');
  canvas.className = 'eb-canvas';
  canvasContainer.appendChild(canvas);
  
  const layers = document.createElement('div');
  layers.className = 'eb-layers';
  layers.innerHTML = `
    <div class="eb-glow-1"></div>
    <div class="eb-glow-2"></div>
    <div class="eb-background-glow"></div>
  `;
  
  container.appendChild(canvasContainer);
  container.appendChild(layers);
  container.appendChild(contentWrapper);
  
  container.classList.add('electric-border');
  container.style.setProperty('--electric-border-color', color);
  container.style.borderRadius = `${borderRadius}px`;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  
  const octaves = 10;
  const lacunarity = 1.6;
  const gain = 0.7;
  const amplitude = chaos;
  const frequency = 10;
  const baseFlatness = 0;
  const displacement = 60;
  const borderOffset = 60;
  
  let animationRef = null;
  let time = 0;
  let lastFrameTime = 0;
  let width = 0;
  let height = 0;
  
  const updateSize = () => {
    const rect = container.getBoundingClientRect();
    width = rect.width + borderOffset * 2;
    height = rect.height + borderOffset * 2;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);
    return { width, height };
  };
  
  updateSize();
  
  const drawElectricBorder = (currentTime) => {
    const deltaTime = lastFrameTime === 0 ? 0 : (currentTime - lastFrameTime) / 1000;
    time += deltaTime * speed;
    lastFrameTime = currentTime;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr, dpr);

    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const scale = displacement;
    const left = borderOffset;
    const top = borderOffset;
    const borderWidth = width - 2 * borderOffset;
    const borderHeight = height - 2 * borderOffset;
    const maxRadius = Math.min(borderWidth, borderHeight) / 2;
    const radius = Math.min(borderRadius, maxRadius);

    const approximatePerimeter = 2 * (borderWidth + borderHeight) + 2 * Math.PI * radius;
    const sampleCount = Math.floor(approximatePerimeter / 2);

    ctx.beginPath();

    for (let i = 0; i <= sampleCount; i++) {
        const progress = i / sampleCount;

        const point = ElectricBorderUtils.getRoundedRectPoint(progress, left, top, borderWidth, borderHeight, radius);

        const xNoise = ElectricBorderUtils.octavedNoise(
          progress * 8, octaves, lacunarity, gain, amplitude, frequency, time, 0, baseFlatness
        );

        const yNoise = ElectricBorderUtils.octavedNoise(
          progress * 8, octaves, lacunarity, gain, amplitude, frequency, time, 1, baseFlatness
        );

        const displacedX = point.x + xNoise * scale;
        const displacedY = point.y + yNoise * scale;

        if (i === 0) {
          ctx.moveTo(displacedX, displacedY);
        } else {
          ctx.lineTo(displacedX, displacedY);
        }
    }

    ctx.closePath();
    ctx.stroke();

    animationRef = requestAnimationFrame(drawElectricBorder);
  };
  
  let resizeObserver = null;
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver(() => updateSize());
    resizeObserver.observe(container);
  }
  
  animationRef = requestAnimationFrame(drawElectricBorder);
  
  return function destroy() {
    if (animationRef) cancelAnimationFrame(animationRef);
    if (resizeObserver) resizeObserver.disconnect();
  };
}

'use strict';


// ─── UTILITIES ──────────────────────────────────────────────
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function debounce(fn, ms = 80) {
  let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

// ─── SCROLL PROGRESS BAR ────────────────────────────────────
const progressBar = document.createElement('div');
progressBar.id = 'scroll-progress';
document.body.prepend(progressBar);
window.addEventListener('scroll', () => {
  const h = document.documentElement.scrollHeight - window.innerHeight;
  progressBar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
}, { passive: true });

// ─── CUSTOM CURSOR ──────────────────────────────────────────
const cursor   = $('#cursor');
const follower = $('#cursorFollower');
let mx = -200, my = -200, fx = -200, fy = -200;

if (cursor && follower && window.matchMedia('(pointer:fine)').matches) {
  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    cursor.style.left = mx + 'px';
    cursor.style.top  = my + 'px';
  }, { passive: true });

  (function animFollower() {
    fx += (mx - fx) * 0.11;
    fy += (my - fy) * 0.11;
    follower.style.left = fx + 'px';
    follower.style.top  = fy + 'px';
    requestAnimationFrame(animFollower);
  })();

  $$('a,button,.project-card,.stat-card,.skill-pill,.filter-btn,.social-link').forEach(el => {
    el.addEventListener('mouseenter', () => { cursor.classList.add('hovering'); follower.classList.add('hovering'); });
    el.addEventListener('mouseleave', () => { cursor.classList.remove('hovering'); follower.classList.remove('hovering'); });
  });

  document.addEventListener('mouseleave', () => { cursor.style.opacity = '0'; follower.style.opacity = '0'; });
  document.addEventListener('mouseenter', () => { cursor.style.opacity = '1'; follower.style.opacity = '1'; });
}

// ─── NAVBAR ─────────────────────────────────────────────────
const navbar    = $('#navbar');
const hamburger = $('#hamburger');
const navLinks  = $('#navLinks');
let lastY = 0, navHidden = false;

window.addEventListener('scroll', debounce(() => {
  const y = window.scrollY;
  navbar.classList.toggle('scrolled', y > 20);
  if (y > lastY + 6 && y > 100 && !navHidden) {
    navbar.style.transform = 'translateY(-100%)';
    navHidden = true;
  } else if (y < lastY - 6 && navHidden) {
    navbar.style.transform = 'translateY(0)';
    navHidden = false;
  }
  lastY = y;
}, 10));

navbar.style.transition = 'transform 0.35s cubic-bezier(0.25,0.46,0.45,0.94), background 0.35s, border-color 0.35s, backdrop-filter 0.35s';

hamburger.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  hamburger.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', open);
});
$$('.nav-link').forEach(l => l.addEventListener('click', () => {
  navLinks.classList.remove('open');
  hamburger.classList.remove('open');
  hamburger.setAttribute('aria-expanded', 'false');
}));

// Active nav highlight
const sections = $$('section[id]');
function updateNav() {
  const mid = window.scrollY + window.innerHeight / 2.6;
  sections.forEach(s => {
    const link = $(`.nav-link[data-section="${s.id}"]`);
    if (link) link.classList.toggle('active', mid >= s.offsetTop && mid < s.offsetTop + s.offsetHeight);
  });
}
window.addEventListener('scroll', debounce(updateNav, 60), { passive: true });
updateNav();

// ─── SMOOTH SCROLL ──────────────────────────────────────────
$$('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 70;
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - navH, behavior: 'smooth' });
  });
});

// ─── TYPING ANIMATION ────────────────────────────────────────
const tagline  = 'Building practical, scalable, and impactful digital solutions.';
const typingEl = $('#typingText');
let typed = 0, typingStarted = false;

function startTyping() {
  if (typingStarted || !typingEl) return;
  typingStarted = true;
  setTimeout(function type() {
    if (typed < tagline.length) {
      typingEl.textContent = '"' + tagline.slice(0, ++typed);
      if (typed === tagline.length) typingEl.textContent += '"';
      setTimeout(type, 36 + Math.random() * 18);
    }
  }, 800);
}

// ─── TITLE ROTATOR ───────────────────────────────────────────
const titles = $$('.rotating-title');
let current = 0;
if (titles.length) {
  setInterval(() => {
    titles[current].classList.remove('active');
    titles[current].classList.add('exit');
    const prev = current;
    setTimeout(() => titles[prev].classList.remove('exit'), 500);
    current = (current + 1) % titles.length;
    titles[current].classList.add('active');
  }, 2800);
}

// ─── REVEAL ON SCROLL ────────────────────────────────────────
const revealEls = $$('.reveal-up,.reveal-left,.reveal-right');
const revealObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); revealObs.unobserve(e.target); } });
}, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
revealEls.forEach(el => revealObs.observe(el));

// ─── COUNTERS ────────────────────────────────────────────────
function animateCounter(el, target) {
  const dur = 1800, start = performance.now();
  (function step(now) {
    const p = clamp((now - start) / dur, 0, 1);
    const eased = 1 - Math.pow(2, -10 * p);
    el.textContent = Math.round(target * eased);
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = target;
  })(start);
}
const cObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target.querySelector('.counter');
    if (el && !e.target.dataset.done) {
      e.target.dataset.done = '1';
      animateCounter(el, parseInt(e.target.dataset.count, 10));
    }
    cObs.unobserve(e.target);
  });
}, { threshold: 0.3 });
$$('.stat-card').forEach(c => cObs.observe(c));

const hlObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    if (!el.dataset.done) { el.dataset.done = '1'; animateCounter(el, parseInt(el.dataset.count, 10)); }
    hlObs.unobserve(el);
  });
}, { threshold: 0.3 });
$$('.highlight-counter').forEach(el => hlObs.observe(el));

// ─── SKILL BARS ──────────────────────────────────────────────
const sbObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const f = e.target;
    if (!f.dataset.done) { f.dataset.done = '1'; setTimeout(() => { f.style.width = f.dataset.width + '%'; }, 180); }
    sbObs.unobserve(f);
  });
}, { threshold: 0.15 });
$$('.skill-bar-fill').forEach(f => sbObs.observe(f));

// ─── PROJECT FILTER ──────────────────────────────────────────
const filterBtns  = $$('.filter-btn');
const projectCards = $$('.project-card');
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    projectCards.forEach(card => {
      card.classList.toggle('hidden', filter !== 'all' && card.dataset.category !== filter);
    });
  });
});

// ─── EXPAND / COLLAPSE ───────────────────────────────────────
$$('.expand-btn').forEach(btn => {
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const panel = $(`#${btn.dataset.target}`);
    if (!panel) return;
    const open = panel.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.querySelector('.expand-text').textContent = open ? 'Show less' : 'Show more';
  });
});

// ─── PROJECT CARD TILT ───────────────────────────────────────
projectCards.forEach(card => {
  card.addEventListener('mousemove', e => {
    const r = card.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width  - 0.5) * 8;
    const y = ((e.clientY - r.top)  / r.height - 0.5) * -6;
    card.style.transform = `perspective(900px) rotateX(${y}deg) rotateY(${x}deg) translateY(-8px) scale(1.012)`;
  });
  card.addEventListener('mouseleave', () => card.style.transform = '');
});

// ─── STAT CARD GLOW FOLLOW ───────────────────────────────────
$$('.stat-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const r = card.getBoundingClientRect();
    card.style.background = `radial-gradient(circle at ${e.clientX - r.left}px ${e.clientY - r.top}px, rgba(255,255,255,0.07) 0%, var(--surface-3) 75%)`;
  });
  card.addEventListener('mouseleave', () => card.style.background = '');
});

// ─── CONTACT FORM REMOVED  ───────────────────────────────────
// Website is fully front-end. Contact info is displayed directly.

// ─── HERO ENTRANCE (typing + reveals) ────────────────────────
document.addEventListener('DOMContentLoaded', () => {

  // ── Init FallingText in About Section ──────────────────────
  initFallingText('fallingTextContainer', 'fallingTextTarget', 'fallingTextCanvas', {
    text: "Software Developer with hands-on experience in Full Stack Development, UI/UX Design, and Software Testing.",
    highlightWords: ["Full", "Stack", "UI/UX", "Testing"],
    highlightClass: "highlighted",
    trigger: "scroll",
    backgroundColor: "transparent",
    wireframes: false,
    gravity: 0.56,
    mouseConstraintStiffness: 0.9,
    fontSize: "1.2rem"
  });

  // ── Init ShapeGrid on hero canvas ─────────────────────────
  const sgCanvas = document.getElementById('shapeGridCanvas');
  if (sgCanvas) {
    initShapeGrid(sgCanvas, {
      direction:        'diagonal',
      speed:            0.75,
      squareSize:       40,
      borderColor:      '#ffffff',
      hoverFillColor:   '#222',
      hoverColor:       '#ffffff',
      shape:            'hexagon',
      hoverTrailAmount: 5
    });
  }

  // ── Init Lightning on hero canvas ─────────────────────────
  initLightning('lightningCanvas', {
    hue: 360,
    xOffset: -0.9,
    speed: 1.2,
    intensity: 2,
    size: 2.2
  });

  // ── Init TrueFocus on Achievements Title ──────────────────
  initTrueFocus('achievementsTitle', {
    sentence: 'Achievements & Certifications',
    separator: ' ',
    manualMode: false,
    blurAmount: 5,
    borderColor: '#ffffff',
    glowColor: 'rgba(255, 255, 255, 0.4)',
    animationDuration: 0.5,
    pauseBetweenAnimations: 1
  });

  // ── Init ElectricBorder on Project Cards ──────────────────
  $$('.project-card').forEach(card => {
    initElectricBorder(card, {
      color: '#ffffff',
      speed: 1.3,
      chaos: 0.13,
      borderRadius: 16
    });
  });

  // Hero reveals fire immediately
  $$('#hero .reveal-up, #hero .reveal-left, #hero .reveal-right').forEach(el => {
    const delay = parseFloat(el.style.getPropertyValue('--delay') || '0') * 1000;
    setTimeout(() => el.classList.add('visible'), delay + 150);
  });
  // Start typing
  startTyping();

  // ── Init TargetCursor ──────────────────────────────────────
  initTargetCursor({
    targetSelector: '.cursor-target',
    spinDuration: 2,
    hideDefaultCursor: true,
    hoverDuration: 0.2,
    parallaxOn: true
  });
});

// ═══════════════════════════════════════════════════════════════
//  TargetCursor — Vanilla JS port of the React Bits component
// ═══════════════════════════════════════════════════════════════
function initTargetCursor(options) {
  const {
    targetSelector = '.cursor-target',
    spinDuration = 2,
    hideDefaultCursor = true,
    hoverDuration = 0.2,
    parallaxOn = true
  } = options || {};

  const cursor = document.getElementById('targetCursor');
  const dot = document.getElementById('cursorDot');
  const corners = cursor.querySelectorAll('.target-cursor-corner');
  if (!cursor || !dot) return;

  let activeTarget = null;
  let activeStrength = { current: 0 };
  let targetCornerPositions = null;
  let spinTl = null;
  let resumeTimeout = null;

  const constants = { borderWidth: 2, cornerSize: 14 };

  const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 768;
  if (isMobile) {
    cursor.style.display = 'none';
    return;
  }

  // Initial positioning
  gsap.set(cursor, {
    xPercent: -50,
    yPercent: -50,
    x: window.innerWidth / 2,
    y: window.innerHeight / 2
  });

  // Spin animation
  const createSpinTimeline = () => {
    if (spinTl) spinTl.kill();
    spinTl = gsap.timeline({ repeat: -1 })
      .to(cursor, { rotation: '+=360', duration: spinDuration, ease: 'none' });
  };
  createSpinTimeline();

  // Ticker for corner positioning during lock-on
  const tickerFn = () => {
    if (!targetCornerPositions || activeStrength.current === 0) return;

    const strength = activeStrength.current;
    const cursorX = gsap.getProperty(cursor, 'x');
    const cursorY = gsap.getProperty(cursor, 'y');

    corners.forEach((corner, i) => {
      const currentX = gsap.getProperty(corner, 'x');
      const currentY = gsap.getProperty(corner, 'y');

      const targetX = targetCornerPositions[i].x - cursorX;
      const targetY = targetCornerPositions[i].y - cursorY;

      const finalX = currentX + (targetX - currentX) * strength;
      const finalY = currentY + (targetY - currentY) * strength;

      const duration = strength >= 0.99 ? (parallaxOn ? 0.2 : 0) : 0.05;

      gsap.to(corner, {
        x: finalX,
        y: finalY,
        duration: duration,
        ease: duration === 0 ? 'none' : 'power1.out',
        overwrite: 'auto'
      });
    });
  };

  // Movement
  window.addEventListener('mousemove', e => {
    gsap.to(cursor, {
      x: e.clientX,
      y: e.clientY,
      duration: 0.1,
      ease: 'power3.out'
    });
  });

  // Click animation
  window.addEventListener('mousedown', () => {
    gsap.to(dot, { scale: 0.7, duration: 0.3 });
    gsap.to(cursor, { scale: 0.9, duration: 0.2 });
  });
  window.addEventListener('mouseup', () => {
    gsap.to(dot, { scale: 1, duration: 0.3 });
    gsap.to(cursor, { scale: 1, duration: 0.2 });
  });

  // Hover detection
  window.addEventListener('mouseover', e => {
    const target = e.target.closest(targetSelector);
    if (!target || activeTarget === target) return;

    if (resumeTimeout) { clearTimeout(resumeTimeout); resumeTimeout = null; }

    activeTarget = target;
    corners.forEach(c => gsap.killTweensOf(c));
    gsap.killTweensOf(cursor, 'rotation');
    if (spinTl) spinTl.pause();
    gsap.set(cursor, { rotation: 0 });

    const updatePositions = () => {
      const rect = target.getBoundingClientRect();
      const { borderWidth, cornerSize } = constants;
      targetCornerPositions = [
        { x: rect.left - borderWidth, y: rect.top - borderWidth },
        { x: rect.right + borderWidth - cornerSize, y: rect.top - borderWidth },
        { x: rect.right + borderWidth - cornerSize, y: rect.bottom + borderWidth - cornerSize },
        { x: rect.left - borderWidth, y: rect.bottom + borderWidth - cornerSize }
      ];
    };

    updatePositions();
    gsap.ticker.add(tickerFn);

    gsap.to(activeStrength, {
      current: 1,
      duration: hoverDuration,
      ease: 'power2.out'
    });

    // Handle scroll while locked on
    const scrollHandler = () => {
        if (activeTarget) updatePositions();
    };
    window.addEventListener('scroll', scrollHandler, { passive: true });

    target.addEventListener('mouseleave', function leave() {
      gsap.ticker.remove(tickerFn);
      window.removeEventListener('scroll', scrollHandler);
      target.removeEventListener('mouseleave', leave);

      activeStrength.current = 0;
      targetCornerPositions = null;
      activeTarget = null;

      const { cornerSize } = constants;
      const originalPositions = [
        { x: -cornerSize * 1.5, y: -cornerSize * 1.5 },
        { x: cornerSize * 0.5, y: -cornerSize * 1.5 },
        { x: cornerSize * 0.5, y: cornerSize * 0.5 },
        { x: -cornerSize * 1.5, y: cornerSize * 0.5 }
      ];

      corners.forEach((corner, i) => {
        gsap.to(corner, {
          x: originalPositions[i].x,
          y: originalPositions[i].y,
          duration: 0.3,
          ease: 'power3.out',
          overwrite: true
        });
      });

      resumeTimeout = setTimeout(() => {
        if (!activeTarget && spinTl) {
          const currentRotation = gsap.getProperty(cursor, 'rotation');
          const normalized = currentRotation % 360;
          spinTl.kill();
          spinTl = gsap.timeline({ repeat: -1 })
            .to(cursor, { rotation: '+=360', duration: spinDuration, ease: 'none' });
          gsap.to(cursor, {
            rotation: normalized + 360,
            duration: spinDuration * (1 - normalized / 360),
            ease: 'none',
            onComplete: () => spinTl.restart()
          });
        }
      }, 50);
    }, { once: true });
  });
}

// ─── LAZY LOADING IMAGES ─────────────────────────────────────
if ('loading' in HTMLImageElement.prototype) {
  // Browser supports native lazy load — already in HTML
} else {
  // Fallback: IntersectionObserver
  const imgObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const img = e.target;
        if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
        imgObs.unobserve(img);
      }
    });
  }, { rootMargin: '200px' });
  $$('img[loading="lazy"]').forEach(img => imgObs.observe(img));
}

// ─── DOWNLOAD RESUME  ────────────────────────────────────────
// href + download attr on the <a> handles this natively.
// Add a brief visual feedback:
const dlBtn = $('#downloadResumeBtn');
if (dlBtn) {
  dlBtn.addEventListener('click', () => {
    const originalText = dlBtn.querySelector('span').textContent;
    dlBtn.querySelector('span').textContent = 'Downloading…';
    setTimeout(() => { dlBtn.querySelector('span').textContent = originalText; }, 2200);
  });
}
