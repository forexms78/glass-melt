# glass-melt

> **English**: glass-melt is a small, dependency-free WebGL2 effect. Glass cards melt into one panel when you click them and split apart again when you close it. Text stays as normal HTML, and cards fall back to opaque boxes when WebGL2 is unavailable. It also works as a Claude Code skill.

카드를 누르면 유리가 물방울처럼 녹아 한 장으로 붙고, 닫으면 다시 여러 장으로 갈라지는 웹 효과입니다. 자바스크립트 파일 하나(`glass.js`)와 배경 그림 한 장이면 됩니다.

![카드 네 장이 녹아 한 장으로 펼쳐졌다가 다시 갈라지는 모습](docs/demo.webp)

직접 눌러 보기: **https://forexms78.github.io/glass-melt/**

## 왜 만들었나

유리 카드를 누르면 옆 카드들과 물방울처럼 녹아 붙어 한 장으로 펼쳐지는 화면을 만들고 싶었습니다. 그런데 웹에서 흔히 쓰는 흐림 효과와 크기 애니메이션만으로는 녹는 느낌이 나지 않았습니다.

먼저 흐림 효과입니다. CSS의 `backdrop-filter: blur()`를 걸면 카드 뒤가 흐려져 유리처럼 보입니다. 그런데 이 흐림은 카드마다 따로 걸립니다. 두 카드를 가까이 붙여도 반투명한 네모 두 개가 나란히 있을 뿐, 그 사이가 이어지지 않습니다.

크기와 위치를 움직이는 애니메이션도 마찬가지입니다. 카드가 커지면서 옆 카드 위로 겹치거나, 하나가 옅어지는 동안 다른 하나가 짙어집니다. 겹치는 것과 녹아 붙는 것은 다르게 보입니다. 물방울 두 개가 가까워지면 사이가 불룩하게 이어지는데, 네모를 아무리 잘 움직여도 그 모양은 나오지 않습니다.

유리다운 휘어짐도 문제입니다. CSS만으로 가장자리의 배경을 휘게 하려면 `backdrop-filter`에 SVG 필터를 연결해야 하는데, 사파리에서 듣지 않는다는 [기록](https://bugs.webkit.org/show_bug.cgi?id=245510)이 2026년 12월에도 열려 있었습니다.

그래서 카드를 따로따로 꾸미는 대신, **배경과 모든 카드를 캔버스 한 장에 함께 그리기로** 했습니다. 카드들이 한 그림 안에 있으니 경계를 마음대로 이을 수 있습니다. 글자는 캔버스에 그리지 않고 그 위에 보통 HTML로 올려 두었습니다. 그래서 글자를 긁어 복사할 수 있고, 키보드로도 누르고 닫을 수 있습니다.

```mermaid
flowchart TD
    A[카드를 누른다] --> B[글자를 숨기고<br>카드와 펼친 카드의 자리를 잰다]
    B --> C[지금 카드와 다음 카드를<br>하나씩 짝짓는다]
    C --> D[캔버스가 0.78초 동안<br>배경과 유리를 함께 그린다]
    D --> E[모양이 자리를 잡을 즈음<br>펼친 글자를 띄운다]
    B -. 유리를 못 그리거나<br>움직임 줄이기를 켰으면 .-> F[움직임 없이 바로 바꾼다]
```

## 어떻게 녹아 붙나

그림을 그리는 프로그램(셰이더)은 화면의 점마다 같은 질문을 합니다. **"여기서 가장 가까운 카드까지 얼마나 떨어졌지?"** 답이 0보다 크면 유리 바깥이니 배경을 그대로 그리고, 0보다 작으면 안쪽이니 유리를 그립니다. 이렇게 거리를 돌려주는 계산을 거리 함수라고 합니다. 카드 그림을 들고 있는 것이 아니라 거리만 알고 있으니, 거리를 조금 고치면 모양이 바뀝니다.

녹아 붙는 모양은 여기서 나옵니다. 두 카드의 가운데쯤에 있는 점은 양쪽까지의 거리가 비슷합니다. 이런 점에서는 답을 조금 줄여 줍니다. "10픽셀 바깥"이던 점이 "안쪽"으로 바뀌면서 카드 사이의 틈이 메워지고, 불룩한 다리가 생깁니다. 줄이는 양을 움직임 한가운데서 가장 크게, 끝에서 0으로 두면 붙었다가 떨어지는 움직임이 됩니다.

![처음, 0.12초 뒤, 0.2초 뒤, 다 펼친 뒤의 네 장면](docs/melt.webp)

왼쪽 위부터 처음, 0.12초 뒤, 0.2초 뒤, 다 펼친 모습입니다.

방울처럼 느껴지게 하는 요소가 하나 더 있습니다. 카드의 네 변이 같은 속도로 움직이면 딱딱한 상자로 보입니다. 그래서 가는 쪽 변은 먼저 달려가고 뒤쪽 변은 늦게 따라오게 했습니다. 카드가 잠깐 늘어났다가 줄어듭니다. 카드 수가 달라질 때는 새 카드가 가장 가까운 카드 속에서 태어나고, 없어질 카드는 가장 가까운 카드 속으로 사라집니다.

모양이 생겼으니 유리로 보이게 할 차례입니다. 가장자리 26픽셀은 두꺼운 렌즈로 봅니다. 가장자리에 가까울수록 바로 뒤가 아니라 더 안쪽의 배경을 가져와 그립니다(굴절). 유리잔 모서리에서 뒤가 휘어 보이는 것과 같습니다. 이때 빨강은 이쪽, 파랑은 저쪽으로 조금 밀어 읽으면 프리즘처럼 옅은 색 띠가 생깁니다(색 갈라짐). 안쪽은 주변 14곳을 섞어 흐리게 하고 어두운 색을 섞습니다(기본 70%, 데모는 50%). 그 위의 글자가 읽히는 것은 이 색 덕분입니다.

```mermaid
flowchart LR
    P[화면의 점 하나] --> Q{카드까지의 거리}
    Q -- 바깥 --> R[배경과 카드 그림자]
    Q -- 가장자리 --> S[안쪽 배경을 끌어와 휘게<br>빨강과 파랑을 갈라서]
    Q -- 안쪽 --> T[흐린 배경에 어두운 색]
```

## 무겁지 않나, 글자는 읽히나

흐림을 카드마다 거는 것이 아니라 화면 한 장을 한 번 그립니다. 움직일 때만 그리고, 멈추면 그리지 않습니다.

한 장면을 그리는 데 걸린 시간은 카드 2장일 때 2.5~2.7ms, 8장일 때 6.4~6.7ms였습니다. 1초에 60장면을 그리려면 한 장면이 16.7ms 안에 끝나면 됩니다. Apple M5 맥의 크로미움 160에서 1920×1080 화면을 1.5배(2880×1620)로 60번씩 두 차례 그려 잰 중앙값입니다. 가장 느린 한 장면은 24.2ms였습니다. 휴대폰의 성능은 재지 못했습니다.

글자가 읽히는지도 쟀습니다. 글자를 투명하게 만든 화면을 찍어, 글자가 놓이는 자리마다 가장 불리한 점과 견주었습니다. 데모의 처음 화면과 펼친 화면 넷을 1440×900과 390×844에서 모두 재니 가장 낮은 곳이 9.2 대 1이었습니다. 웹 접근성 지침(WCAG AA)이 본문에 요구하는 값은 4.5 대 1입니다. 배경 그림이 달라지면 이 값도 달라지니 붙인 뒤에 다시 재야 합니다.

## 내 프로젝트에 붙이기

`glass.js`와 배경 그림(`bg.webp`이나 가진 그림)을 복사하고, 아래를 같은 폴더에 `index.html`로 저장하면 그대로 돕니다.

```html
<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>유리 카드</title>
<style>
body { margin: 0; font: 16px/1.6 sans-serif; }
button { font: inherit; color: inherit; border: 0; text-align: left; cursor: pointer; }

/* 유리에 꼭 필요한 규칙 */
.glass { position: relative; background: #141a2a; color: #f3f5fa; }
.glass > canvas { position: absolute; inset: 0; width: 100%; height: 100%; visibility: hidden; }
.glass-card { border-radius: 26px; background: #1e2740; transition: opacity .22s; }
.glass-card[hidden] { display: none; }
.glass-on > canvas { visibility: visible; }
.glass-on .glass-card { background: none; }
.glass-off { opacity: 0; pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .glass-card { transition: none; } }

/* 배치: 펼친 카드를 누르는 카드 위에 겹친다 */
.glass { min-height: 100svh; display: grid; }
.stage { position: relative; margin: 24px; display: flex; align-items: flex-end; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 18px; width: 100%; }
.glass-card { padding: 22px; }
.panel { position: absolute; inset: auto 0 0; max-height: 78svh; overflow: auto; }
[data-glass-close] { background: none; }
</style>

<section class="glass">
  <canvas aria-hidden="true"></canvas>
  <div class="stage">
    <div class="cards">
      <button class="glass-card" aria-controls="one" aria-expanded="false">첫째 카드</button>
      <button class="glass-card" aria-controls="two" aria-expanded="false">둘째 카드</button>
    </div>
    <article class="glass-card panel" id="one" aria-label="첫째 카드" hidden>
      <button data-glass-close>닫기</button>
      <p>첫째 카드를 펼친 내용</p>
    </article>
    <article class="glass-card panel" id="two" aria-label="둘째 카드" hidden>
      <button data-glass-close>닫기</button>
      <p>둘째 카드를 펼친 내용</p>
    </article>
  </div>
</section>

<script type="module">
import { glassCards } from './glass.js'
glassCards(document.querySelector('.glass'), { background: 'bg.webp' })
</script>
</html>
```

파일을 더블클릭해서 열면(`file://`) 브라우저가 모듈과 그림을 막습니다. 그 폴더에서 `python3 -m http.server`를 켜고 `http://localhost:8000`으로 엽니다.

누르는 카드의 `aria-controls`에 펼친 카드의 `id`를 적으면 둘이 이어집니다. 둘 중 어느 쪽도 아닌 `.glass-card`는 자리를 지킵니다. 초점 이동과 Esc로 닫기는 `glass.js`가 맡습니다.

바꿀 수 있는 것은 여섯 가지입니다.

| 옵션 | 기본값 | 뜻 |
|---|---|---|
| `background` | 꼭 준다 | 배경 그림 주소. 페이지와 같은 출처여야 한다 |
| `tint` | `'#0b0f19'` | 유리에 섞는 색(`#rrggbb`) |
| `tintOpacity` | `0.7` | 클수록 글자가 잘 읽히고 덜 비친다 |
| `shade` | `[0.62, 0.86]` | 배경 밝기. 맨 위, 가운데부터 아래 |
| `duration` | `780` | 녹는 시간(ms) |
| `melt` | `90` | 녹는 정도(px). 카드 틈이 이 값의 절반보다 좁아지면 붙는다 |

밝은 화면이라면 `tint: '#ffffff', shade: [1, 1]`에 어두운 글자로 시작하면 됩니다.

카드 펼치기 말고 탭 전환 같은 다른 움직임에 쓰려면 `createGlass(canvas, 옵션)`를 직접 부릅니다. 돌려받은 `to(rects)`에 다음 모양을 넘기면 지금 모양에서 녹아 옮겨 갑니다. 자리는 `rectOf(요소, canvas)`로 잽니다. 이때는 창 크기가 바뀔 때마다 자리를 다시 재서 `to(rects, { jump: true })`로 맞춰 주어야 합니다.

데모는 지어낸 전시를 소개하는 예시 화면이고, 배경의 모래 언덕은 `bg.py`가 계산으로 만든 그림입니다. 맨 위에 모아 둔 색을 바꾸면 다른 분위기의 배경이 나옵니다.

## Claude Code 스킬로 쓰기

이 레포는 그대로 [Claude Code 스킬](https://code.claude.com/docs/en/skills)이기도 합니다. 받아서 스킬 폴더에 이어 두면 됩니다.

```bash
git clone https://github.com/forexms78/glass-melt.git
mkdir -p ~/.claude/skills
ln -s "$(pwd)/glass-melt" ~/.claude/skills/glass-melt
```

그다음 아무 프로젝트에서나 "첫 화면 카드를 유리로 만들고, 누르면 녹아서 펼쳐지게 해 줘"라고 하면 됩니다. Claude가 `SKILL.md`를 읽고 파일 복사, HTML과 CSS, 글자 대비 확인까지 순서대로 진행합니다. `/glass-melt`로 직접 불러도 됩니다.

## 안 되는 것

이 효과는 눈길을 끄는 대신 글자 뒤가 비칩니다. 표, 숫자, 긴 글, 입력 양식 위에는 쓰지 않는 편이 낫습니다. 첫 화면처럼 글이 짧은 자리에 한 번 쓰는 것을 권합니다.

- 유리 뒤로 비치는 것은 배경 그림 한 장뿐입니다. 영상이나 다른 HTML 요소는 비치지 않습니다.
- 카드는 한 번에 8장까지입니다. 넘으면 유리를 끄고 불투명한 카드로 보여 줍니다.
- WebGL2가 없거나, 배경 그림을 못 읽거나, 쓰는 도중 그래픽 장치를 잃으면 불투명한 카드로 나옵니다. 누르고 닫는 동작은 그대로지만, 페이지를 다시 열어야 유리로 돌아옵니다.
- 움직임 줄이기 설정을 켠 사람에게는 녹는 움직임 없이 바로 바뀝니다.
- 카드에 움직이는 `transform`을 따로 걸면 유리와 글자가 어긋납니다.
- 정리 함수가 없습니다. 같은 요소에는 한 번만 부릅니다.

확인한 브라우저는 맥의 크로미움 160 하나입니다. 휴대폰 화면은 이 브라우저에서 크기만 390×844로 바꿔 보았습니다. **사파리, 파이어폭스, 실제 휴대폰에서는 아직 열어 보지 않았습니다.**

모양 계산은 `node --test`로 확인합니다. 설치할 것은 없습니다(Node 24에서 돌렸습니다).

## 버전 히스토리

| 버전 | 날짜 | 내용 |
|---|---|---|
| v0.1.0 | 2026-12-29 | 첫 공개. 녹아 붙는 유리 카드, 데모, Claude Code 스킬 |

## 라이선스

[MIT](LICENSE)
