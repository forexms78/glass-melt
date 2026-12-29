// 녹아 붙는 유리 카드. 의존성 없음, WebGL2 캔버스 한 장.
// 유리를 못 그리면 부모에 glass-on 이 붙지 않아 CSS 의 불투명 카드가 그대로 남는다.

const MAX = 8 // 한 번에 그리는 유리 수의 상한(셰이더 배열 크기)
const DURATION = 780

const mix = (a, b, t) => a + (b - a) * t
const ease = t => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3.2)
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// ── 순수 계산 (glass.test.mjs 가 확인한다) ──

// 앞서가는 변은 빠르고 따라오는 변은 느리다. 방울이 늘어났다 붙는 느낌이 여기서 난다
export function side(a0, a1, b0, b1, t) {
    const fast = ease(t * 1.45), slow = ease((t - 0.16) * 1.25), forward = b0 + b1 > a0 + a1
    return [mix(a0, b0, forward ? slow : fast), mix(a1, b1, forward ? fast : slow)]
}

export function rectAt(a, b, t) {
    const [x0, x1] = side(a.x, a.x + a.w, b.x, b.x + b.w, t)
    const [y0, y1] = side(a.y, a.y + a.h, b.y, b.y + b.h, t)
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, r: mix(a.r, b.r, ease(t)) }
}

// 가장 가까운 카드의 속(가운데 40%). 새 카드는 여기서 태어나고 없어질 카드는 이 속으로 사라진다
function inside(r, list) {
    const away = c => Math.hypot(c.x + c.w / 2 - r.x - r.w / 2, c.y + c.h / 2 - r.y - r.h / 2)
    const c = list.length ? list.reduce((m, v) => (away(v) < away(m) ? v : m)) : r
    return { x: c.x + c.w * 0.3, y: c.y + c.h * 0.3, w: c.w * 0.4, h: c.h * 0.4, r: c.r }
}

// 카드 수가 달라도 하나씩 짝이 맞게 채운다. 앞쪽 fixed 개는 자리를 지키는 카드라 태어나는 곳으로 쓰지 않는다
export function pairRects(now, next, fixed = 0) {
    const from = [...now], to = [...next]
    while (from.length < to.length) from.push(inside(to[from.length], now.slice(fixed)))
    while (to.length < from.length) to.push(inside(from[to.length], next.slice(fixed)))
    return [from, to]
}

// ── 유리 그리기 ──

const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size, imageSize, shade;
uniform float dpr, melt, tintOpacity, shadow;
uniform vec3 tint;
uniform vec4 box[${MAX}];
uniform float radius[${MAX}];
uniform sampler2D image;
out vec4 color;

// 둥근 네모까지의 거리. 안쪽은 음수, 바깥쪽은 양수
float roundRect(vec2 p, vec4 b, float r) {
    vec2 h = b.zw * .5;
    r = min(r, min(h.x, h.y));
    vec2 q = abs(p - b.xy - h) - h + r;
    return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}
// 카드 전체까지의 거리. 두 카드까지의 거리가 비슷한 자리는 melt 의 1/4 까지 줄여 틈을 메운다
float field(vec2 p) {
    float d = 1e4;
    for (int i = 0; i < ${MAX}; i++) {
        if (box[i].z < 1.) continue;
        float e = roundRect(p, box[i], radius[i]);
        float h = max(melt - abs(d - e), 0.) / melt;
        d = min(d, e) - h * h * melt * .25;
    }
    return d;
}
// CSS 의 background: center / cover 와 같은 자리
vec3 picture(vec2 p, float lod) {
    vec2 s = imageSize * max(size.x / imageSize.x, size.y / imageSize.y);
    return textureLod(image, (p - (size - s) * .5) / s, lod).rgb;
}
void main() {
    vec2 p = vec2(gl_FragCoord.x / dpr, size.y - gl_FragCoord.y / dpr);
    float d = field(p);
    vec3 c = picture(p, 0.) * mix(shade.x, shade.y, smoothstep(0., .55, p.y / size.y));
    c *= 1. - shadow * exp(-max(field(p - vec2(0., 10.)), 0.) / 16.); // 카드 아래 그림자
    if (d < 1.) {
        vec2 n = normalize(vec2(field(p + vec2(1., 0.)) - field(p - vec2(1., 0.)),
                                field(p + vec2(0., 1.)) - field(p - vec2(0., 1.))) + 1e-5);
        float z = 1. - clamp(-d / 26., 0., 1.), edge = z * z * z; // 가장자리 26px 가 렌즈
        vec2 q = p - n * edge * 58., split = n * edge * 5.;       // 굴절, 색 갈라짐
        float blur = mix(15., 1.5, edge), lod = mix(3.4, .6, edge);
        vec3 g = vec3(0.);
        for (int i = 0; i < 14; i++) {
            float a = float(i) * 2.39996, r = sqrt((float(i) + .5) / 14.) * blur;
            vec2 u = q + vec2(cos(a), sin(a)) * r;
            g += vec3(picture(u + split, lod).r, picture(u, lod).g, picture(u - split, lod).b);
        }
        g = mix(g / 14., tint, tintOpacity * mix(1., .37, edge));
        float light = abs(dot(n, normalize(vec2(-.55, -.83))));
        g += vec3(.82, .9, 1.) * (smoothstep(-2.2, -.4, d) * (.12 + .55 * light * light * light) + edge * .05);
        c = mix(c, g, smoothstep(.7, -.7, d));
    }
    color = vec4(c, 1.);
}`

// 캔버스에 배경과 유리를 그린다. 돌려주는 to(rects) 가 지금 모양에서 rects 모양으로 녹여 옮긴다
export function createGlass(canvas, {
    background, // 배경 그림 주소(같은 출처)
    tint = '#0b0f19', // 유리에 섞는 색 #rrggbb
    tintOpacity = 0.7, // 클수록 글자가 잘 읽히고 덜 비친다
    shade = [0.62, 0.86], // 배경 밝기: 맨 위, 가운데부터 아래
    shadow = 0.38, // 카드 아래 그림자. 0이면 없다
    duration = DURATION,
    melt = 90, // 녹는 정도(px). 카드 틈이 이 값의 절반보다 좁아지면 붙는다
}) {
    const root = canvas.parentElement
    const none = { to() {} }
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
    if (!gl) return none
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const shader = gl.createShader(type)
        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return none
    gl.useProgram(program)
    gl.bindVertexArray(gl.createVertexArray())
    const at = name => gl.getUniformLocation(program, name)
    const uBox = at('box'), uRadius = at('radius'), uMelt = at('melt'), uSize = at('size'), uDpr = at('dpr')
    gl.uniform3fv(at('tint'), tint.match(/\w\w/g).map(h => parseInt(h, 16) / 255))
    gl.uniform1f(at('tintOpacity'), tintOpacity)
    gl.uniform2fv(at('shade'), shade)
    gl.uniform1f(at('shadow'), shadow)

    let ready = false, now = null, raf = 0, W = 0, H = 0, dpr = 0
    const image = new Image()
    image.onload = () => {
        if (gl.isContextLost()) return
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.MIRRORED_REPEAT)
        gl.uniform2f(at('imageSize'), image.width, image.height)
        ready = true
        draw(0)
    }
    image.src = background
    // ponytail: 잃은 컨텍스트는 되살리지 않고 불투명 카드로 둔다. 다시 열면 유리로 돌아온다
    canvas.addEventListener('webglcontextlost', () => {
        ready = false
        root.classList.remove('glass-on')
    })

    function resize() {
        const ratio = Math.min(devicePixelRatio || 1, 1.5)
        if (W === canvas.clientWidth && H === canvas.clientHeight && dpr === ratio) return
        W = canvas.clientWidth
        H = canvas.clientHeight
        dpr = ratio
        canvas.width = W * dpr
        canvas.height = H * dpr
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.uniform2f(uSize, W, H)
        gl.uniform1f(uDpr, dpr)
    }
    function draw(reach) {
        if (!ready || !now || !W) return
        const box = new Float32Array(MAX * 4), radius = new Float32Array(MAX)
        now.forEach((r, i) => {
            box.set([r.x, r.y, r.w, r.h], i * 4)
            radius[i] = r.r
        })
        gl.uniform4fv(uBox, box)
        gl.uniform1fv(uRadius, radius)
        gl.uniform1f(uMelt, Math.max(reach, 0.01))
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        root.classList.add('glass-on') // 첫 장을 그린 뒤에야 CSS 가 카드 바탕을 비운다
    }
    return {
        to(rects, { jump = false, fixed = 0 } = {}) {
            cancelAnimationFrame(raf)
            resize()
            if (rects.length > MAX) {
                console.warn(`glass-melt: 유리는 한 번에 ${MAX}장까지 그린다(${rects.length}장). 불투명 카드로 둔다`)
                now = null
                root.classList.remove('glass-on')
                return
            }
            if (jump || !now || !duration || reduced()) {
                now = rects
                return draw(0)
            }
            const [from, target] = pairRects(now, rects, fixed)
            let start = 0
            const tick = ts => {
                start ||= ts
                const t = Math.min((ts - start) / duration, 1)
                now = t < 1 ? from.map((a, i) => rectAt(a, target[i], t)) : rects
                draw(melt * Math.sin(Math.PI * Math.min(t * 1.12, 1)))
                if (t < 1) raf = requestAnimationFrame(tick)
            }
            raf = requestAnimationFrame(tick)
        },
    }
}

// 요소의 자리를 캔버스 기준으로 잰다
export function rectOf(el, canvas) {
    const r = el.getBoundingClientRect(), base = canvas.getBoundingClientRect()
    return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) }
}

// ── 카드를 눌러 한 장으로 펼치기 ──
// root 안의 .glass-card 를 셋으로 나눈다: aria-controls 가 있으면 누르는 카드, 그것이 가리키면 펼친 카드, 나머지는 자리를 지키는 카드
export function glassCards(root, options) {
    const { duration = DURATION } = options
    const canvas = root.querySelector('canvas')
    const glass = createGlass(canvas, options)
    const all = [...root.querySelectorAll('.glass-card')]
    const cards = all.filter(el => el.hasAttribute('aria-controls'))
    const panels = cards.map(c => document.getElementById(c.getAttribute('aria-controls')))
    const keeps = all.filter(el => !cards.includes(el) && !panels.includes(el))
    const closer = panel => panel.querySelector('[data-glass-close]')

    let open = -1, timer = 0, covered = []
    const shown = () => (open < 0 ? cards : [panels[open]])
    const free = () => keeps.filter(k => !covered.includes(k))
    const rects = () => [...free(), ...shown()].map(el => rectOf(el, canvas))
    // 좁은 화면에서 펼친 카드가 자리를 지키는 카드를 덮으면 그 카드도 함께 녹인다
    function cover() {
        const p = open < 0 ? null : rectOf(panels[open], canvas)
        covered = keeps.filter(k => {
            const r = rectOf(k, canvas)
            return p && p.x < r.x + r.w && r.x < p.x + p.w && p.y < r.y + r.h && r.y < p.y + p.h
        })
        for (const k of keeps) k.inert = covered.includes(k)
    }
    function go(i) {
        const last = open, before = covered, leaving = shown()
        open = i
        if (i >= 0) {
            panels[i].classList.add('glass-off') // 보이기 전에 감춘다. 나중에 붙이면 글자가 한 번 비쳤다 사라진다
            panels[i].hidden = false
        }
        const entering = shown()
        cards.forEach((c, k) => {
            c.setAttribute('aria-expanded', k === i)
            c.inert = i >= 0
        })
        panels.forEach((p, k) => (p.inert = k !== i))
        cover()
        // 덮이는 카드가 생기거나 풀리면 유리의 짝이 바뀐다. 자리를 지키는 카드도 모두 글자를 감췄다가 다시 띄운다
        const melting = before.length || covered.length ? keeps : []
        // 지금 유리가 없거나 다음 모양이 상한을 넘으면 움직임 없이 바꾼다
        const jump = reduced() || !root.classList.contains('glass-on') || rects().length > MAX
        for (const el of [...leaving, ...entering, ...melting]) el.classList.add('glass-off')
        glass.to(rects(), { jump, fixed: melting.length ? 0 : keeps.length })
        ;(i < 0 ? cards[last] : closer(panels[i])).focus({ preventScroll: true })
        // 모양이 거의 자리를 잡은 뒤에 글자를 띄운다
        const settle = () => {
            panels.forEach((p, k) => (p.hidden = k !== i))
            for (const el of [...entering, ...free()]) el.classList.remove('glass-off')
        }
        clearTimeout(timer)
        if (jump) settle()
        else timer = setTimeout(settle, duration * 0.55)
    }
    cards.forEach((c, i) => c.addEventListener('click', () => go(i)))
    for (const p of panels) closer(p).addEventListener('click', () => go(-1))
    // 글을 누르거나 Tab 으로 빠져나가 초점이 아무 데도 없을 때(body)도 Esc 로 닫는다
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && open >= 0 && (root.contains(e.target) || e.target === document.body)) go(-1)
    })
    // 카드 크기가 바뀌었을 때 유리를 다시 맞춘다
    function refresh() {
        cover()
        for (const k of keeps) k.classList.toggle('glass-off', covered.includes(k))
        glass.to(rects(), { jump: true })
    }
    new ResizeObserver(refresh).observe(root)
    document.fonts.ready.then(refresh)
    return { refresh }
}
