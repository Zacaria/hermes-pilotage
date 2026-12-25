# Factory scenes: change their version

For contributors. Queue, Forge, Trattoria, Bistrot and Workshop come from [`havesome-factories`](https://github.com/Zacaria/havesome-factories). Its file sits in `desktop/plugin.js` between two `havesome-factories` marker comments; `scripts/factories.json` holds its version and fingerprint. Line is Pilotage's own view, described [below](#line).

1. Run `python scripts/embed_factories.py <version>`. It checks the fingerprint, then updates the block, the pin and the choices in `plugin.yaml`.
2. Read that version's release notes and the « Contract » section of its README. If the contract changed, adapt `Scene` in `desktop/plugin.js`.
3. Run the tests, look at each view at 1280 and 390 px, bump Pilotage's version and commit the result.

- Never edit the block by hand: `tests/test_factories.py` compares it with the pin. Fix a scene in its own repository.
- The bubble shows the card's title, then its thinking level on a second line. `Scene` passes both as `about.name`, with empty `thinking…` labels so that the level is read once, and leaves `title` out: the module adds the bubble's name to the button's label, so a screen reader would read a title given twice.
- The component injects its own CSS. Pilotage overrides need greater specificity, since the injected styles appear after the plugin's stylesheet. `Scene` uses `capabilities` and sends turns, not aura.
- Never add a `package.json` at the root: Hermes would offer every user a Node installation.
- A test that slices `desktop/plugin.js` by text starts after `// <<< havesome-factories`: the module has its own `Queue` function.

## Line

`Line` in `desktop/plugin.js`, after the block. It is the default and the fallback (`SceneOrLine`), so it uses no canvas and no image of its own.

- In the page it is the rail, in **Enlarge** the register (`big`). Both read the queue through `houseOf`, like `Scene`, and share the bubble (`LineTip`): the title, the thinking level, then project, state, model, turns and tokens. It is hidden from screen readers, because the card's button already says the same.
- Models and turns come from `modelLook` and `useModelLooks`, sentences from `itemLabel` and `houseState`. Change them there: the scenes use them too.
- The thinking level comes with the models, from `/card-models` (`thinking: {level, effort}`), so it follows the same refresh. `thinking_level` in `dashboard/pilotage_models.py` holds the thresholds, next to their constants; `modelLook` gives the level, `thinkingWords` the sentence.
- Its dots are stacked: side by side they would look like the « thinking » pictogram or the bar of turns, and would cut the model's name at 1280 px.
- Colours come from the Hermes theme only. A new activity needs its `act-…` icon and its `houseDo_…` text in both languages.
- The pictograms keep their slow pulse under « Reduce motion ». `tests/queue_line_browser.cjs` checks it, with the 1280 and 390 px layouts.
