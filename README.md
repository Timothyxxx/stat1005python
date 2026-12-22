# timothyxxx.github.io

Tianbao Xie's homepage. An agent lives in the cabin and can operate the page; five papers are playable; eight tasks have real checkers.

## Change something

| To change | Edit |
| --- | --- |
| Papers, news, star counts | `content.json` |
| Bio, background, section text | `src/index.html` |
| Colours, type, layout | `assets/site.css` |
| What the agent understands | the `plans` list in `assets/js/agent.js` |
| The eight tasks | the `tasks` list in `assets/js/bench.js` |
| The cabin and the hills | `cabin()` and `land()` in `build.py` |

Then run `python3 build.py`, which writes `index.html` and `llms.txt`. It needs nothing but Python. Preview with `python3 -m http.server`.

## Publish

Pushing to `master` runs `.github/workflows/pages.yml`. In the repository's Settings, under Pages, set the source to "GitHub Actions" once. "Deploy from a branch" with `master` and `/` works too, because the built files are committed.

## Let an agent in

Open the console: `env.tasks`, `env.reset("ring")`, `env.observe()`, `env.step("pyautogui.click(400, 300)")`, `env.evaluate()`.

Fonts: Ubuntu Sans and Ubuntu Sans Mono, see `assets/fonts/LICENSE.txt`.
