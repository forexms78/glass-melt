# 데모 배경(해 질 녘 모래 언덕)을 계산으로 만든다. pip install numpy pillow 뒤 python3 bg.py
import numpy as np
from PIL import Image

W, H = 1920, 1200
SKY = [(0, (38, 24, 52)), (.28, (92, 42, 74)), (.45, (196, 88, 66)), (.56, (246, 170, 96))]  # 높이, 색
SUN, LIT, FAR, NEAR = (255, 226, 170), (255, 186, 112), (150, 70, 66), (34, 16, 30)

y, x = np.mgrid[0:H, 0:W] / H
img = np.stack([np.interp(y, [p for p, _ in SKY], [c[i] for _, c in SKY]) for i in range(3)], -1)

def paint(color, amount):
    global img
    img = img * (1 - amount[..., None]) + np.array(color) * amount[..., None]

away = np.hypot(x - 1.12, y - .40)
paint(SUN, .45 * np.exp(-(away / .22) ** 2))       # 해 둘레의 빛
paint(SUN, np.clip((.085 - away) * H / 2, 0, 1))   # 해

N = 7
for i in range(N):  # 먼 언덕부터 앞으로 덮어 그린다
    k = i / (N - 1)
    top = .50 + .40 * k ** 1.15 + (.025 + .05 * k) * np.sin(x * (3.4 - 1.5 * k) + i * 2.1) + .018 * np.sin(x * 6.1 + i * 4.3)
    depth = y - top
    on = np.clip(depth * H, 0, 1)
    paint(np.array(FAR) * (1 - k) + np.array(NEAR) * k, on)
    side = .55 + .45 * np.sin(x * (3.4 - 1.5 * k) + i * 2.1 + 1.2)  # 해를 보는 비탈만 밝다
    paint(LIT, on * side * .85 * np.exp(-np.maximum(depth, 0) / (.018 + .035 * k)))

img += np.random.default_rng(1).normal(0, 1.2, (H, W, 1))  # 색 띠가 보이지 않게 섞는 잡음
Image.fromarray(np.clip(img, 0, 255).astype('uint8')).save('bg.webp', quality=82)
