/* A perspective view over the mid-Atlantic. The render is anchored at DC so
   the map label and the ground stay together as the camera changes altitude. */
(() => {
  const canvas = document.querySelector('#earth');
  const textureURLs = ['assets/lights.webp', 'assets/clouds.webp'];
  const vertex = `#version 300 es
    in vec2 position;
    out vec2 screen;
    void main() {
      screen = position;
      gl_Position = vec4(position, 0., 1.);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    in vec2 screen;
    out vec4 color;
    uniform sampler2D lights;
    uniform sampler2D clouds;
    uniform vec3 travel;
    const vec2 focus = vec2(-.485, .665);

    float grain(vec2 p) {
      vec3 v = fract(p.xyx * .1031);
      v += dot(v, v.yzx + 33.33);
      return fract((v.x + v.y) * v.z);
    }

    // Ray-sphere intersection. D is measured in Earth radii from the center.
    vec3 surface(vec2 q, float D) {
      float s = sqrt(D * D - 1.);
      float rr = dot(q,q);
      float t = s * (D - sqrt(max(0., 1. - rr))) / (rr + s*s);
      return vec3(q*t, D-s*t);
    }

    vec2 coordinates(vec3 point, float D) {
      vec3 axis = surface(focus,D);
      vec3 north = normalize(cross(axis, vec3(1., .08 + travel.x, 0.)));
      vec3 east = cross(north,axis);
      vec3 pole = north * cos(.679) + axis * sin(.679);
      vec3 meridian = cross(east,pole);
      float lat = degrees(asin(dot(point, pole)));
      float lon = degrees(atan(dot(point,east),dot(point,meridian))) - 77.036;
      // North America section of NASA's 2016 Black Marble at 3 km.
      return (vec2(lon,-lat) + vec2(142.,82.)) / vec2(108.,82.);
    }

    void main() {
      vec2 q = focus + .75 * screen;
      float radius = length(q);
      float alt = radius - 1.;
      vec2 sun = vec2(-.56,.82849);
      float arc = length(q - sun);
      float lit = .12 + .88 * exp(-3.1*arc*arc);
      float noise = grain(gl_FragCoord.xy);
      vec3 sky = vec3(.010,.016,.027);
      vec3 blue = vec3(.105,.37,.89);
      vec3 ice = vec3(.51,.81,1.);
      vec3 rgb = sky;

      if (alt <= 0.) {
        float D = 1.416 + travel.y;
        vec2 uv = coordinates(surface(q,D),D);
        float angle = sqrt(max(0.,1. - radius*radius));
        float haze = exp(alt * 7.);
        float sunlight = lit * haze;
        vec2 cloudUV = uv * vec2(1.17,1.) - vec2(.23,.07) + vec2(travel.z,0.);
        float cloud = texture(clouds,cloudUV).r;
        float detail = texture(clouds,cloudUV*3.17).r;
        cloud = max(0., cloud * .95 + detail*.37 - .08);
        float shadow = texture(clouds,cloudUV - vec2(.0015,-.001)).r;
        vec3 air = vec3(.20,.42,.77)*lit*exp(alt*12.);
        vec3 ground = mix(vec3(.014,.027,.055), vec3(.047,.106,.218),haze);
        vec3 vapor = vec3(.59,.75,.97)*(.13 + .66*sunlight + .06*lit)
                   * (cloud * 1.55 - shadow*.59);
        float lamp = texture(lights,uv,-.75).r;
        float diffuse = textureLod(lights,uv,3.3).r;
        float bloom = textureLod(lights,uv,5.9).r;
        vec3 fire = vec3(1.,.59,.24) * (1.3*pow(lamp,.88) + .84*diffuse + .52*bloom);
        fire += vec3(.68,.66,.60)*pow(lamp,2.6);
        fire *= (.75 + .56*noise)*(1.-cloud*.44)*smoothstep(.02,.26,angle);
        rgb = ground + air + vapor + fire;
        rgb += blue * exp(alt * 52.) * lit * 1.19;
        rgb += ice * exp(alt * 245.) * lit * .9;
      } else {
        rgb += blue * lit * (exp(-alt*74.) * .96 + .28*exp(-alt*16.));
        rgb += ice * exp(-alt*490.) * lit;
      }
      // The sun is just below the limb.
      rgb += vec3(.25,.51,.93) * exp(-arc*8.3)*.57;
      rgb += vec3(.91,.99,1.) * exp(-abs(alt)*64.-arc*10.5) * .81;
      rgb += (noise-.5) * .028;
      rgb = mix(sky,rgb,1.-smoothstep(.93,1.,max(abs(screen.x),abs(screen.y))));
      color = vec4(rgb,1.);
    }`;

  function renderer(gl, images) {
    const program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const position = gl.getAttribLocation(program, 'position');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    images.forEach((image, index) => {
      const target = gl.TEXTURE_2D;
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(target, gl.createTexture());
      gl.texImage2D(target, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(target);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.uniform1i(gl.getUniformLocation(program, index ? 'clouds' : 'lights'), index);
    });
    const travel = gl.getUniformLocation(program, 'travel');
    return (roll, distance, time) => {
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.uniform3f(travel,roll,distance,time);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }

  let draw, frame, previous = 0, elapsed = 0;
  let active = false, loading = false, progress = 0;
  let pan = 0, tilt = 0, target = 0;
  function paint(now) {
    if (!active || !draw) return;
    frame = requestAnimationFrame(paint);
    const dt = now - previous;
    if (dt < (Math.abs(pan-target) > .003 ? 15 : 33)) return;
    previous = now;
    elapsed += Math.min(dt,80) * .001;
    pan += (target-pan) * .09;
    tilt = .021*Math.sin(elapsed*.17) + pan * .043;
    draw(tilt - .56*progress, .019*Math.sin(elapsed*.23) - .32*progress, elapsed*.00035);
  }

  async function start() {
    loading = true;
    const gl = canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false});
    if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4050) return;
    const images = await Promise.all(textureURLs.map(async src => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    }));
    draw = renderer(gl,images);
    const pixels = Math.min(2048, Math.round(canvas.clientWidth * Math.min(1.45, devicePixelRatio)));
    canvas.width = canvas.height = pixels;
    paint(performance.now());
    canvas.classList.add('ready');
  }
  window.orbit = (inView, position) => {
    progress = position;
    if (active === inView) return;
    active = inView;
    cancelAnimationFrame(frame);
    if (!active) return;
    if (draw) paint(performance.now());
    else if (!loading) start().catch(() => canvas.classList.remove('ready'));
  };
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(frame);
    canvas.classList.remove('ready');
  });
  window.addEventListener('pointermove', e => {
    if (active) target = e.clientX / innerWidth - .5;
  }, {passive:true});
})();
