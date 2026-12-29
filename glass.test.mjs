// node --test
import test from 'node:test'
import assert from 'node:assert/strict'
import { side, rectAt, pairRects } from './glass.js'

const card = (x, y = 0, w = 100, h = 60) => ({ x, y, w, h, r: 20 })
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`)

test('처음과 끝은 정확히 두 카드의 자리다', () => {
    const a = card(0), b = { x: 300, y: 40, w: 500, h: 200, r: 26 }
    for (const k of ['x', 'y', 'w', 'h', 'r']) {
        close(rectAt(a, b, 0)[k], a[k])
        close(rectAt(a, b, 1)[k], b[k])
    }
})

test('움직이는 쪽 변이 앞서간다', () => {
    const [left, right] = side(0, 100, 300, 400, 0.3)
    assert.ok(right - 100 > left, '오른쪽으로 갈 때는 오른쪽 변이 먼저')
    const [l, r] = side(300, 400, 0, 100, 0.3)
    assert.ok(300 - l > 400 - r, '왼쪽으로 갈 때는 왼쪽 변이 먼저')
})

test('움직이는 동안 카드가 뒤집히지 않는다', () => {
    const spans = [[0, 100], [40, 50], [200, 210], [-80, 300]]
    for (const [a0, a1] of spans) for (const [b0, b1] of spans)
        for (let t = 0; t <= 1; t += 0.02) {
            const [s0, s1] = side(a0, a1, b0, b1, t)
            assert.ok(s1 > s0, `${a0},${a1} -> ${b0},${b1} t=${t}`)
        }
})

test('없어질 카드는 가까운 카드 속으로 사라진다', () => {
    const now = [card(0), card(200), card(400)], next = [card(0), card(400)]
    const [from, to] = pairRects(now, next)
    assert.equal(from.length, 3)
    assert.equal(to.length, 3)
    assert.deepEqual(to.slice(0, 2), next)
    assert.ok(to[2].x > 400 && to[2].x + to[2].w < 500)
})

test('새 카드는 가까운 카드에서 태어나되 자리를 지키는 카드는 건너뛴다', () => {
    const keep = card(0), panel = card(600, 0, 400)
    const [from] = pairRects([keep, panel], [keep, card(600), card(150)], 1)
    assert.ok(from[2].x > 600, '가까운 것은 keep 이지만 panel 속에서 태어난다')
})

test('카드가 없던 곳에서도, 모두 없어질 때도 짝이 맞는다', () => {
    for (const [now, next] of [[[], [card(0)]], [[card(0)], []]]) {
        const [from, to] = pairRects(now, next)
        assert.equal(from.length, to.length)
        assert.ok([...from, ...to].every(r => r.w > 0))
    }
})
