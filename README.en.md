# glass-melt

[한국어](README.md) · English

**Click a card and the glass melts into one panel like a water drop. Close it and it splits apart again.** One JavaScript file, no libraries to install. Give Claude Code this address and it fits the effect to the page you already have.

![Four glass cards melt into one panel, then split apart again](docs/demo.webp)

[**Try it**](https://forexms78.github.io/glass-melt/) · [Use it](#use-it) · [Change it](#change-it-in-words) · [How it works](#how-it-works) · [Measurements](#measurements) · [Limits](#limits)

## Use it

In your project, say this to Claude Code. You don't need to read the code.

```text
Use https://github.com/forexms78/glass-melt
to turn my cards into glass that melts open when clicked.
```

Claude reads [SKILL.md](SKILL.md), downloads what it needs, fits the effect to your page and checks that the text is still readable.

If you'll use it often, install it once. After that, "make these glass cards" is enough, without the address. In Claude Code you can also call it with `/glass-melt`.

Claude Code

```bash
git clone https://github.com/forexms78/glass-melt.git ~/.claude/skills/glass-melt
```

Codex

```bash
git clone https://github.com/forexms78/glass-melt.git ~/.agents/skills/glass-melt
```

Other agents. Pick yours on screen (Node 22.20 or later).

```bash
npx skills add forexms78/glass-melt
```

If you installed with git clone, run `git pull` in that folder to update. For agents other than Claude Code, we have only checked that the files install.

To wire it up by hand, follow [SKILL.md](SKILL.md) for the HTML, the CSS and the call. It is written in Korean, but the code blocks work as they are.

## Change it in words

Ask for changes in plain words, or name the option.

| Say this | Option |
|---|---|
| "Use this picture as the background" | `background` (required). Image address, same origin as the page |
| "Make the text easier to read" | `tintOpacity` (default `0.7`). Higher shows less of the background |
| "Tint the glass blue" | `tint` (default `'#0b0f19'`). Color mixed into the glass, as six-digit `#rrggbb` |
| "Brighten the background" | `shade` (default `[0.62, 0.86]`). Background brightness at the top, then from the middle down |
| "Drop the shadow" | `shadow` (default `0.38`). 0 turns it off |
| "Melt more slowly" | `duration` (default `780`). Melt time in ms |
| "Make it stickier" | `melt` (default `90`). Strength in px. Cards join when the gap is under half of this |

For a light page, start with `tint: '#ffffff', tintOpacity: 0.6, shade: [1, 1], shadow: 0.12` and dark text.

## Why

CSS blur (`backdrop-filter`) applies to each card on its own. Push two cards together and you get two translucent boxes side by side, with nothing joining them. Scaling one card up only makes them overlap.

So glass-melt draws the background and every card on a single canvas, where the space between cards can be filled in. The text stays as normal HTML on top. You can select it, and the cards open and close from the keyboard.

## How it works

![The start, 0.12 s later, 0.2 s later, and fully open](docs/melt.webp)

1. **Measure.** On click, the text hides for a moment and the current cards are paired with the next ones.
2. **Find the distance.** For every pixel, a shader computes the distance to the nearest card.
3. **Fill the gap.** Pixels midway between two cards get a slightly smaller distance. They flip from outside to inside, and a rounded bridge appears.
4. **Paint the glass.** The outer 26 px bends the background. The inside blurs it.
5. **Show the text.** The melt takes 0.78 s. At about 0.43 s the HTML of the open card fades in.

[The full explanation](docs/how-it-works.md) is in Korean.

## Measurements

| What | Result | Compare with |
|---|---|---|
| Time to draw one frame, 2 cards | 2.5 to 2.7 ms | 16.7 ms at 60 frames per second |
| Time to draw one frame, 8 cards | 6.4 to 6.7 ms | same |
| Slowest single frame | 24.2 ms | same |
| Lowest text contrast in the demo | 9.2:1 | 4.5:1 for body text (WCAG AA) |

Times are medians of two runs of 60 frames at 2880×1620, in Chromium 160 on an Apple M5 Mac. It draws only while something moves. Contrast depends on your background image, so measure it again on your page.

## Limits

The background shows through the text, so keep it away from tables, numbers, long text and forms. It works best once per site, where the text is short.

- Only one background image shows through the glass. Video and other HTML elements do not.
- Up to 8 cards at a time. Beyond that, the cards turn opaque.
- Without WebGL2 or a readable background image, the cards are opaque. They still open and close.
- Losing the graphics device also turns the cards opaque. In that case, reloading the page brings the glass back.
- With reduced motion turned on, cards switch without the melt.
- An animated `transform` on a card pulls the glass and the text apart.
- There is no cleanup function. Call it once per element.

Tested only in Chromium 160 on a Mac. **Not yet opened in Safari, Firefox or on a real phone.** The shape math is covered by `node --test` (Node 24).

## License

[MIT](LICENSE). The demo shows a made-up exhibition, and `bg.py` generates its background. Change the colors at the top of that file for a different mood. Version history is in the [Korean README](README.md#버전-히스토리).
