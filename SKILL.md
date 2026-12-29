---
name: glass-melt
description: 웹 화면에 유리 카드, 리퀴드 글래스, 또는 카드가 녹아 붙고 갈라지는 전환을 넣어 달라고 할 때 쓴다. 의존성 없는 WebGL2 모듈 하나(glass.js)를 복사해 붙인다.
---

# glass-melt

배경 그림과 유리 카드를 캔버스 한 장에 함께 그린다. 글자는 그 위의 보통 HTML이다. 카드를 누르면 여러 장이 녹아 한 장으로 붙고, 닫으면 다시 갈라진다.

## 쓸 곳과 쓰지 않을 곳

- 쓴다: 첫 화면, 메뉴 고르기처럼 글이 짧고 배경 그림이 있는 자리. 한 사이트에 한 군데.
- 쓰지 않는다: 표, 숫자, 긴 글, 입력 양식 위. 카드가 8장을 넘는 목록. 영상이나 스크롤되는 내용이 유리 뒤로 비쳐야 하는 화면(배경은 그림 한 장만 된다).
- 흐림만 필요하면 CSS `backdrop-filter: blur()`로 끝낸다. 이 스킬은 녹아 붙는 움직임이나 가장자리 굴절이 필요할 때만 쓴다.

## 붙이는 순서

### 1. 파일 복사

이 폴더의 `glass.js`를 프로젝트의 스크립트 자리에 복사한다. 설치하지 않고 주소만 받아 이 글을 읽고 있다면 아래로 받는다. 내용을 보고 다시 쓰지 말고 파일을 그대로 받는다.

```bash
curl -fsSLO https://raw.githubusercontent.com/forexms78/glass-melt/main/glass.js
curl -fsSLO https://raw.githubusercontent.com/forexms78/glass-melt/main/bg.webp   # 쓸 배경 그림이 없을 때만
```

배경은 프로젝트에 이미 있는 그림을 먼저 쓴다. 단색 배경뿐인 화면이면 그림을 넣는 것부터 디자인이 바뀌는 일이니, 어떤 그림을 넣었는지 사용자에게 꼭 알린다. 쓸 그림이 없으면 `bg.webp`를 쓰거나, 같은 주소의 `bg.py`를 받아 맨 위 색을 바꿔 새로 만든다(`pip install numpy pillow`, 모양은 늘 모래 언덕과 해다). 배경은 페이지와 같은 출처에 둔다.

### 2. HTML

이미 있는 화면에 붙일 때는 아래 셋만 바꾸고 나머지 디자인은 그대로 둔다.

- 배경이 놓일 구역에 `glass`를 붙이고 `canvas`를 첫 자식으로 넣는다. 제목처럼 카드가 아닌 글도 모두 `.layout` 안에 둔다. 밖에 있으면 캔버스에 덮인다.
- 누를 카드가 링크(`<a href>`)면 `<button>`으로 바꾼다. 다른 페이지로 가던 링크라면 그 링크를 펼친 카드 안으로 옮긴다. `.menu a`처럼 링크에 걸려 있던 CSS는 `button`으로 옮기고, 아래 배치 예시에서 `button`, `[data-glass-close]`, `.panel` 줄은 꼭 함께 복사한다.
- 카드에 있던 바탕색과 그림자는 지운다. 유리 위에 그대로 남는다.

```html
<section class="glass">
  <canvas aria-hidden="true"></canvas>
  <div class="layout">
    <div class="glass-card">자리를 지키는 카드(없어도 된다)</div>
    <div class="stage">
      <div class="cards">
        <button class="glass-card" aria-controls="one" aria-expanded="false">첫째</button>
        <button class="glass-card" aria-controls="two" aria-expanded="false">둘째</button>
      </div>
      <article class="glass-card panel" id="one" aria-labelledby="one-title" hidden>
        <h2 id="one-title">첫째</h2><button data-glass-close>닫기</button>
        <p>펼친 내용</p>
      </article>
      <article class="glass-card panel" id="two" aria-labelledby="two-title" hidden>
        <h2 id="two-title">둘째</h2><button data-glass-close>닫기</button>
        <p>펼친 내용</p>
      </article>
    </div>
  </div>
</section>
```

정해진 이름은 다섯뿐이다. `layout`, `stage`, `cards`, `panel`은 마음대로 바꾼다.

| 이름 | 뜻 |
|---|---|
| `.glass` 바로 아래 `canvas` | 유리를 그리는 자리. 반드시 바로 아래에 둔다 |
| `.glass-card` | 유리 한 장. 모서리는 CSS `border-radius`(px)를 읽는다 |
| `aria-controls` | 누르는 카드. 값은 펼친 카드의 `id` |
| `hidden` | 펼친 카드의 처음 상태 |
| `data-glass-close` | 펼친 카드 안의 닫는 단추. 펼친 카드마다 하나씩 꼭 둔다 |

### 3. CSS

앞의 한 덩어리는 그대로 복사하고, 색 세 군데(불투명 카드 바탕, 글자, 페이지 바탕)만 화면에 맞춘다.

```css
.glass { position: relative; background: #141a2a; color: #f3f5fa; }
.glass > canvas { position: absolute; inset: 0; width: 100%; height: 100%; visibility: hidden; }
.glass-card { border-radius: 26px; background: #1e2740; transition: opacity .22s; }
.glass-card[hidden] { display: none; }
.glass-on > canvas { visibility: visible; }
.glass-on .glass-card { background: none; }
.glass-off { opacity: 0; pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .glass-card { transition: none; } }

/* 배치 예시 */
.glass { min-height: 100svh; display: grid; }
.layout { position: relative; padding: 24px; display: flex; flex-direction: column; gap: 18px; }
.stage { position: relative; flex: 1; display: flex; align-items: flex-end; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 18px; width: 100%; }
.glass-card { padding: 22px; }
button { font: inherit; color: inherit; border: 0; text-align: left; cursor: pointer; }
[data-glass-close] { background: none; }
.panel { position: absolute; inset: auto 0 0; max-height: 78svh; overflow: auto; }
```

지킬 것 셋:

- 캔버스가 카드보다 먼저 나오고, 카드를 감싼 요소에 `position: relative`를 준다. 아니면 캔버스가 글자를 덮는다.
- 펼친 카드는 `position: absolute`로 누르는 카드 위에 겹친다. 흐름 안에 두면 펼칠 때 `.glass` 높이가 바뀌고, 그 순간 유리가 움직임 없이 새 자리로 건너뛴다.
- 카드 사이는 12~28px로 둔다. 45px(`melt`의 절반)보다 멀면 틈이 메워지지 않아 떨어진 채로 움직인다.

### 4. 호출

```html
<script type="module">
import { glassCards } from './glass.js'
glassCards(document.querySelector('.glass'), { background: 'bg.webp' })
</script>
```

React 같은 곳에서는 요소가 화면에 붙은 뒤에 한 번만 부른다. 정리 함수가 없어 같은 요소에 두 번 부르면 누르는 동작도 두 번 걸린다.

## 옵션

| 옵션 | 기본값 | 뜻 |
|---|---|---|
| `background` | 없음(꼭 준다) | 배경 그림 주소. CSS `cover`처럼 가운데를 맞춰 채운다 |
| `tint` | `'#0b0f19'` | 유리에 섞는 색. `#rrggbb` 여섯 자리만 된다 |
| `tintOpacity` | `0.7` | 클수록 글자가 잘 읽히고 덜 비친다 |
| `shade` | `[0.62, 0.86]` | 배경 밝기. 맨 위, 가운데부터 아래. 밝은 화면은 `[1, 1]` |
| `shadow` | `0.38` | 카드 아래 그림자. 0이면 없다. 밝은 화면은 `0.12`쯤 |
| `duration` | `780` | 녹는 시간(ms) |
| `melt` | `90` | 녹는 정도(px). 카드 틈이 이 값의 절반보다 좁아지면 붙는다 |

밝은 화면은 `tint: '#ffffff', tintOpacity: 0.6, shade: [1, 1], shadow: 0.12`에 어두운 글자로 시작한다.

`glassCards`는 `{ refresh }`를 돌려준다. 글이 바뀌어 카드 크기가 달라졌을 때만 부른다. 창 크기와 글꼴은 알아서 맞춘다.

탭 전환처럼 "누르면 한 장으로 펼치기"가 아닌 움직임은 `createGlass(canvas, 옵션)`를 바로 쓴다. `to(rects, { jump, fixed })`에 다음 모양을 넘기면 지금 모양에서 녹아 옮겨 간다. `rects`는 `rectOf(요소, canvas)`로 재고, 앞쪽 `fixed`개는 자리를 지키는 카드다. 이때 글자를 숨기고 띄우는 일은 직접 한다. 창 크기가 바뀌었을 때도 직접 `rectOf`로 다시 재서 `to(rects, { jump: true })`를 부른다. 부르지 않으면 그림이 늘어나고 유리와 글자가 어긋난다.

## 끝내기 전에 꼭 확인할 것

1. **글자 대비**: 글자를 투명하게 한 화면을 찍어 글자 자리마다 가장 나쁜 점을 잰다. 4.5 대 1보다 낮으면 `tintOpacity`를 올린다. 처음, 펼침, 휴대폰 폭에서 모두 잰다.
2. **유리를 못 그릴 때**: `getContext('webgl2')`가 `null`을 돌려주게 막고 연다. 불투명 카드로 나오고, 글자가 읽히고, 누르고 닫히면 된다.
3. **움직임 줄이기**: `prefers-reduced-motion: reduce`에서 녹는 움직임 없이 바로 바뀌는지 본다.
4. **휴대폰 폭(390px)**: 가로로 넘치지 않는지, 펼친 카드가 화면 안에 들어오고 안에서 스크롤되는지 본다. 펼친 카드가 자리를 지키는 카드를 덮으면 그 카드도 함께 녹아 사라지는 것이 맞는 동작이다.
5. **키보드**: Tab으로 고르고 Enter로 열면 초점이 닫기로, Esc로 닫으면 눌렀던 카드로 돌아온다.
6. 콘솔 오류가 없는지 본다.

## 겪은 함정

- `file://`로 열면 모듈도 배경 그림도 막힌다. 로컬 서버로 연다(`python3 -m http.server`).
- 다른 출처의 배경 그림은 WebGL이 읽지 못한다. 오류가 나고 불투명 카드로 남는다.
- `.glass-card`에 `display: flex`를 주면 `hidden`이 듣지 않는다. 위 CSS의 `[hidden]` 규칙을 지우지 않는다.
- 카드에 움직이는 `transform`(올리면 커지는 효과 따위)을 걸면 유리와 글자가 어긋난다. 유리는 `to`를 부른 순간의 자리만 안다.
- 펼친 카드가 안에서 스크롤되면 밝은 스크롤 막대가 유리 위에 뜬다. `scrollbar-width: thin; scrollbar-color: #ffffff4d transparent`를 준다.
- 뒤에 있는 창이나 자동화 브라우저는 장면을 드문드문 그린다. 부드러움은 앞에 띄운 진짜 화면에서 본다. 중간 장면을 찍으려면 `requestAnimationFrame`을 바꿔 끼워 시각을 직접 넘긴다.
- 로컬에서 `glass.js`를 고쳤는데 그대로면 브라우저 캐시를 끄고 다시 연다.
- 그래픽 컨텍스트를 잃으면 불투명 카드로 남고, 페이지를 다시 열어야 유리로 돌아온다.
