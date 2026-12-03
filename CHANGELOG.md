# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

### [2.0.1](https://github.com/mallikcheripally/colore-js/compare/v2.0.0...v2.0.1) (2026-12-03)


### Bug Fixes

* Dark mode chart colors keep the same hue as the light ones, so a series stays recognizable across modes. This applies to `generateSystem` and to `theme --apply --add` (`applyThemeToCss`), which now keeps a file's own light chart colors in dark mode and only lightens them as far as 3:1 against the dark background needs.
* `inspect` (`inspectCssTheme`) reports shadcn/ui's Slate and Gray default primaries as `neutral` instead of `custom`, so the skill and the CLI treat them as an app with no brand color yet. A chosen dark navy brand still reads as `custom`.

## [2.0.0](https://github.com/mallikcheripally/colore-js/compare/v1.4.4...v2.0.0) (2026-12-03)

A complete rebuild around OKLCH, readable contrast and themes. The [release notes](https://colorejs.dev/docs/release/v2-release-notes) show how 1.x code maps to 2.0.


### ⚠ BREAKING CHANGES

* New API: a chainable `colore()` color plus tree-shakable functions in `colore-js/fn`. The 1.x function names (`hexToRgb`, `lightenColor`, `getContrastRatio` and the rest) are replaced.
* Lighten, darken and saturate work in OKLCH, so the same amount gives a slightly different result than 1.x.
* Functions in `colore-js/fn` return CSS strings: hex when the color fits sRGB, otherwise `oklch()` or `color(display-p3 …)`.
* Invalid input and unknown options throw a `ColorError` that names the fix, instead of returning a guessed color.
* Removed `analogousColors`, `tetradicColors`, `enhanceColor`, `generateRandomColor`, the CSS-variable DOM helpers, `BlendingModes` and `ColorFormats`.
* Requires Node.js 20 or later.


### Features

* CSS Color 4: OKLCH, OKLab, Display P3 and more, `color-mix()`, gamut mapping with `toGamut()` and wide-gamut output with `css()`.
* `ensureContrast` finds a readable foreground for a WCAG 2 or APCA target.
* `audit`, `auditCssVariables` and `fixCssVariables` check and repair a palette or a `globals.css`.
* `generateSystem` builds a full light and dark theme from one brand color and exports it as CSS variables, Tailwind CSS v4, shadcn/ui or design tokens.
* `inspectCssTheme`, `applyThemeToCss` and `adjustCssVariables` read, rebrand and tune an existing theme file in its own format.
* `palette` builds shade ramps that contain the brand exactly; `categoricalColors` gives chart colors that stay distinct for color-blind readers.
* `colore-js` CLI: `inspect`, `theme`, `adjust`, `set`, `extract`, `check`, `audit`, `fix` and `preview`.
* A Colore skill for coding agents such as Claude Code, Cursor and Codex, installed with `npx colore-js init`.


### Documentation

* New documentation site with guides, a full API reference, a color playground and Markdown exports for AI tools (`llms.txt`).

### [1.4.4](https://github.com/mallikcheripally/colore-js/compare/v1.4.3...v1.4.4) (2026-11-28)


### Bug Fixes

* resolve path aliases in published type declarations ([b108bb0](https://github.com/mallikcheripally/colore-js/commit/b108bb04858c15f50f6b7524efb4de264b8f0b07))
* ship CommonJS build as `.cjs` and add `exports` map in package.json ([da5fa74](https://github.com/mallikcheripally/colore-js/commit/da5fa74c2a89edbb65f855ea250637709e4916f8))


### Chores

* run package smoke test in CI across Node.js 20, 22, 24 and 26 ([870c120](https://github.com/mallikcheripally/colore-js/commit/870c120f0879d1e390cdcffe68933e9f306b9d36))


### Tests

* add packed package smoke test for `import` and `require` ([4af31bb](https://github.com/mallikcheripally/colore-js/commit/4af31bbc106161bb655b6cfb635d508660c4cb87))
* type-check packed package from TypeScript consumers ([5b3e2ec](https://github.com/mallikcheripally/colore-js/commit/5b3e2ec332519eca0e44ea247613bc8592ef02cb))

### [1.4.3](https://github.com/mallikcheripally/colore-js/compare/v1.4.2...v1.4.3) (2025-12-05)


### Bug Fixes

* add support for XYZ color format in `setAlphaValue` ([89dbc0f](https://github.com/mallikcheripally/colore-js/commit/89dbc0f18ae3caf94fd6173835a089fe820ac4f7))
* added tslib to devDependencies in package.json so Rollup/@rollup/plugin-typescript can resolve the helper module it now enforces ([ca05541](https://github.com/mallikcheripally/colore-js/commit/ca05541aa425f61f487479725103483a981aab0a))
* **docs:** correct table format for supported color formats ([3371c3a](https://github.com/mallikcheripally/colore-js/commit/3371c3a1b49c3a7ec437156ef31d6d2facf01812))
* **docs:** remove extra indentation in README.md ([18e3b1a](https://github.com/mallikcheripally/colore-js/commit/18e3b1a390fc796e80dbf8f88e860ae792d7018f))
* enforce percentage units for saturation and lightness in `isValidHsl` ([a2686a2](https://github.com/mallikcheripally/colore-js/commit/a2686a2e17caa4281517c0b88bc3241a1bdfdb91))
* enforce percentage validation for saturation and lightness in `isValidHsla` ([924adf3](https://github.com/mallikcheripally/colore-js/commit/924adf355ab86d2bf5d117159ac37677ca5710b0))
* improve RGBA validation and regex consistency ([86f0e2a](https://github.com/mallikcheripally/colore-js/commit/86f0e2a09bfbdb2261a67eddfddd7989dfb93b90))
* update HSL parsing test to enforce percentage unit validation ([efacf8f](https://github.com/mallikcheripally/colore-js/commit/efacf8f920c09a026eba3bc72cf93a882d259ee4))
* validate `steps` parameter in `generateInterpolatedColors` ([8b3300b](https://github.com/mallikcheripally/colore-js/commit/8b3300b01c998a54328316e553172d07fd20e6a5))


### Documentation

* update documentation link style in README ([d7fe75b](https://github.com/mallikcheripally/colore-js/commit/d7fe75b7406d07c0e5fbdf743a90b76896b5e917))
* update README formatting and color formats section ([02859fb](https://github.com/mallikcheripally/colore-js/commit/02859fb631a40e8b30e40b7a6afe7e4c46c51ccf))


### Chores

* update `devDependencies` in package.json to latest versions ([cccbb4e](https://github.com/mallikcheripally/colore-js/commit/cccbb4e7e72e2440fad11d027791f19731c31566))

### [1.4.2](https://github.com/mallikcheripally/colore-js/compare/v1.4.1...v1.4.2) (2024-08-02)


### Features

* add enhanceColor function for color manipulation ([aedf1cb](https://github.com/mallikcheripally/colore-js/commit/aedf1cbfb53ef7e40eaa931593da90339652ecc5))


### Chores

* add .DS_Store to .npmignore ([8caef0a](https://github.com/mallikcheripally/colore-js/commit/8caef0ab47b6c8395c2431c0235f02d47366be0c))


### Documentation

* expand README with new API methods and examples ([8cf7df8](https://github.com/mallikcheripally/colore-js/commit/8cf7df84f844a62b55a13347b741535da7e244d9))
* update README for better clarity and organization ([fc330eb](https://github.com/mallikcheripally/colore-js/commit/fc330ebcc84ccea702edfb9e52192270a784fa7b))
* update README section headings to improve structure ([81b9e3a](https://github.com/mallikcheripally/colore-js/commit/81b9e3a813b37dc1d9bd13a87ecac3f2244f0c38))
* update README with detailed feature sections ([4f02b46](https://github.com/mallikcheripally/colore-js/commit/4f02b469c81d5fd7ee2730de30b523bb0b2ea2ea))

### [1.4.1](https://github.com/mallikcheripally/colore-js/compare/v1.4.0...v1.4.1) (2024-07-29)


### Features

* **docs:** update sidebar to include setAlphaValue API ([4c380a7](https://github.com/mallikcheripally/colore-js/commit/4c380a7f5e9c4714f478efa70ac19eb03070fb16))


### Bug Fixes

* support optional alpha value in RGBA parsing ([6935d36](https://github.com/mallikcheripally/colore-js/commit/6935d36a53db770007796e3b6c1c5b1452c6ee8f))

## [1.4.0](https://github.com/mallikcheripally/colore-js/compare/v1.3.1...v1.4.0) (2024-07-28)


### Features

* add color conversion functions and documentation ([992c627](https://github.com/mallikcheripally/colore-js/commit/992c6274edd61348fbf09b7c0c246e0d44e6cd8a))
* add default structured data for SEO ([d875462](https://github.com/mallikcheripally/colore-js/commit/d87546210150494b1e925f488d4676e363a7c0b0))
* Add description and keywords to hexToHsl doc page ([4b28476](https://github.com/mallikcheripally/colore-js/commit/4b28476fdf001934332de401461f064eefb0d0cc))
* Add description and keywords to hslToHex doc page ([425535d](https://github.com/mallikcheripally/colore-js/commit/425535d2eb4f95c6d50c2abc03e0efb5bcacdfa1))
* Add description and keywords to isValidHsla docs ([4ed2bfd](https://github.com/mallikcheripally/colore-js/commit/4ed2bfd3d354e6b5ce405aeac774728e5515661d))
* Add description and keywords to recomposeColor.md ([aaf470b](https://github.com/mallikcheripally/colore-js/commit/aaf470b58476ed621703eb92a0759b8cb5d5a840))
* Add description and keywords to saturateColor doc ([a852135](https://github.com/mallikcheripally/colore-js/commit/a85213573f7e9a97ee19b21aa47e1b40975e0951))
* Add descriptive metadata to parseNamedColor doc page ([de6ca6b](https://github.com/mallikcheripally/colore-js/commit/de6ca6b0ae4cdd78b719cc8c43bc6a41c2e3a70d))
* Add detailed description and keywords to labToLch doc ([580494f](https://github.com/mallikcheripally/colore-js/commit/580494f8f4ef105fb7c1a30955cc73edefa5df23))
* Add detailed description and keywords to rgbToHex doc page ([ba91dbe](https://github.com/mallikcheripally/colore-js/commit/ba91dbec9b5ae8ac92f82e557ef0444553b84cb9))
* Add documentation and structured data to parseHex.mdx ([7eb29e5](https://github.com/mallikcheripally/colore-js/commit/7eb29e5b4260d2455adf3ce274288b32b7453379))
* add getCssVariableValue and update tests and docs ([a52123e](https://github.com/mallikcheripally/colore-js/commit/a52123e90f590310bf95197a53d6ebf6056abaea))
* add setAlphaValue function and related tests ([93d8488](https://github.com/mallikcheripally/colore-js/commit/93d8488cf6d8d7d2d53e5273202c5b4802492b08))
* add setCssVariableValue function ([a474c8a](https://github.com/mallikcheripally/colore-js/commit/a474c8ae5504f8006fd91fde85586f9d5f05d97e))
* **analogousColors:** Add analogous color palette tag ([3d1e2f0](https://github.com/mallikcheripally/colore-js/commit/3d1e2f0da63cde9b9c424922f3ac03cef7927389))
* Convert API documentation files to .mdx ([9732acf](https://github.com/mallikcheripally/colore-js/commit/9732acfd8505bf73e447953fffad6e879c226248))
* **docs:** Add detailed metadata to getContrastRatio doc ([f3b28b4](https://github.com/mallikcheripally/colore-js/commit/f3b28b4032e08fd154d2fa3bbfed354147014ebd))
* **docs:** Update hslaToHexAlpha doc with description and keywords ([9729da8](https://github.com/mallikcheripally/colore-js/commit/9729da8bc6fdc1aad278b5a627db2f054836282f))
* **docs:** Update hsvToRgb documentation ([b8c16ae](https://github.com/mallikcheripally/colore-js/commit/b8c16aeca18e70c0bcab89476a965d870039a32c))
* **docs:** Update metadata in isValidRgb documentation ([c437fa1](https://github.com/mallikcheripally/colore-js/commit/c437fa114e71557ffc6f7e6c26e441110b43c064))
* **documentation:** Update `rebuildColorFromRgba` function guide ([63bee99](https://github.com/mallikcheripally/colore-js/commit/63bee992e016fd7bb2486da871761ccd315ecfd5))
* **docusaurus.config:** add trailingSlash configuration ([b31b3c9](https://github.com/mallikcheripally/colore-js/commit/b31b3c97cea88b6e68b8401d64fff43e63e32a4e))
* Enhance hexToHsv documentation ([7df595f](https://github.com/mallikcheripally/colore-js/commit/7df595fe4a4ab84a07efbab3964fb99a1a2776ad))
* Update decomposeColor documentation ([86801f8](https://github.com/mallikcheripally/colore-js/commit/86801f8a38198b8fede65f2ac0893a12dd655c29))
* Update keywords in StructuredData.tsx ([cdab2d4](https://github.com/mallikcheripally/colore-js/commit/cdab2d4565e44d0b20e45b934787d17fe4a05d2c))
* Update lchToRgb.mdx documentation with detailed info ([6ef2e6d](https://github.com/mallikcheripally/colore-js/commit/6ef2e6d7d679591c4c91a885fd450ffd0f87eef4))
* Update title and tagline in Docusaurus config and index ([71f187f](https://github.com/mallikcheripally/colore-js/commit/71f187f675d8552cb222a9c4f99d1a63a2007fb8))


### Code Refactoring

* Convert .md files to .mdx in generators directory ([0c423d0](https://github.com/mallikcheripally/colore-js/commit/0c423d080d024978bfc83acdd19494bcc77f09a4))
* Convert doc files to mdx format ([c166ee5](https://github.com/mallikcheripally/colore-js/commit/c166ee502a30fb3875fea609952a6214c5b10d92))
* Convert doc files to mdx format ([df88e43](https://github.com/mallikcheripally/colore-js/commit/df88e434c7b1a699fcf73853f7802b27e61da841))
* Convert validation doc files to .mdx format ([c9dfafe](https://github.com/mallikcheripally/colore-js/commit/c9dfafec5d1b61cfa239fd728a8f3b8acc9057c0))
* Rename .md files to .mdx in analysis API docs ([50a988e](https://github.com/mallikcheripally/colore-js/commit/50a988e726316cb92fe4d1e0b4f9d42d4fac8e53))
* Rename API documentation files to mdx format ([900ac14](https://github.com/mallikcheripally/colore-js/commit/900ac149905a6b538831b4a46769e419db61852e))


### Documentation

* Add description and keywords to analogousColors page ([50100e6](https://github.com/mallikcheripally/colore-js/commit/50100e651105377a8a23294c4ba852a23970f826))
* Add description and keywords to detectColorFormat doc ([8ab5b90](https://github.com/mallikcheripally/colore-js/commit/8ab5b90340f985b4400728a23dcab674d4816c0c))
* Add description and keywords to isValidLch.mdx ([5424f50](https://github.com/mallikcheripally/colore-js/commit/5424f50c00474de714d19707f998d65594f5de2d))
* Add description and keywords to isValidXyz doc ([d702f2e](https://github.com/mallikcheripally/colore-js/commit/d702f2e33f433a673790f829ccbbd486914d5500))
* Add description and keywords to parseHsla doc ([52000a4](https://github.com/mallikcheripally/colore-js/commit/52000a486343419c3ac264e7d3396b9fbfea81c7))
* Add description and keywords to rgbToLab API doc ([7d92866](https://github.com/mallikcheripally/colore-js/commit/7d928661bdbde1872e402d902c81ea61e60b4d57))
* Add description and keywords to triadicColors doc ([cfc5e25](https://github.com/mallikcheripally/colore-js/commit/cfc5e255f4be34b4d5ac9edf6ebca58674a883f1))
* Add description and keywords to xyzToRgb doc ([07f331c](https://github.com/mallikcheripally/colore-js/commit/07f331c8f2bb8d96b016cc4f8ef17a6e5a465b24))
* add detailed description and keywords to parseHsl.mdx ([f7f5542](https://github.com/mallikcheripally/colore-js/commit/f7f5542f5a25de9ce2eb62f67439d68a17568d82))
* Add detailed description and keywords to tetradicColors.mdx ([3c9ecdc](https://github.com/mallikcheripally/colore-js/commit/3c9ecdc3b426507936de5150d7798f38811c2a80))
* Add detailed description and keywords to xyzToLab ([85ed08a](https://github.com/mallikcheripally/colore-js/commit/85ed08a72b17a1e8b0d4f37300add90d0449caad))
* Add detailed description to rgbToXyz page ([e3f3294](https://github.com/mallikcheripally/colore-js/commit/e3f329409b6cd8a2d9906da3abcbe81b5963af07))
* Add metadata and structure to parseLab doc page ([037c620](https://github.com/mallikcheripally/colore-js/commit/037c620ac3a07492ca08dd0832269cd119014e0f))
* **blendColors:** Add description and keywords to documentation ([ca33b2f](https://github.com/mallikcheripally/colore-js/commit/ca33b2f3d3e8e0c7330073760a8f12d50e2a3072))
* Change file extensions from .md to .mdx ([3634d43](https://github.com/mallikcheripally/colore-js/commit/3634d43df5380fe19878b81d63d77fa65d23c3d9))
* Expand generateInterpolatedColors MDX file ([7d094f2](https://github.com/mallikcheripally/colore-js/commit/7d094f2038e926d3b5855bb573bc9421cf70d2f8))
* Expand isValidHex documentation ([a63d779](https://github.com/mallikcheripally/colore-js/commit/a63d779465318e90fe005d898bc5f744e41e63c1))
* Expand labToXyz API documentation ([f8043ba](https://github.com/mallikcheripally/colore-js/commit/f8043bab76d3d22b3a8bc71097692b950fd61d49))
* Expand rgbToHsv function documentation ([3afc238](https://github.com/mallikcheripally/colore-js/commit/3afc238760497c3f6a183f294b35b77690bdb256))
* **hslToRgb:** Add detailed description and keywords ([9efbae0](https://github.com/mallikcheripally/colore-js/commit/9efbae06be82203619c99d6c5b2bfbd6d01be92a))
* **parseHexAlpha:** add description and keywords ([12ea8bd](https://github.com/mallikcheripally/colore-js/commit/12ea8bdc798ee0966321cd3a86c2acff062ac18b))
* Rename .md files to .mdx in harmony API docs ([9660bc0](https://github.com/mallikcheripally/colore-js/commit/9660bc07a60e20a385223af2e09ad79a11445fae))
* Rename API utility documentation files ([37b2975](https://github.com/mallikcheripally/colore-js/commit/37b29757e02f0d2bcf7519899f80ccfdcb29809a))
* Simplify StructuredData component usage ([f2f6b45](https://github.com/mallikcheripally/colore-js/commit/f2f6b45a0cfc2e8f24360b01981fe96713c9f96d))
* Update cmykToRgb.mdx with detailed information ([18474b3](https://github.com/mallikcheripally/colore-js/commit/18474b306c8457ad9e6984e5578453e79f1a2205))
* Update complementaryColor documentation ([02883e0](https://github.com/mallikcheripally/colore-js/commit/02883e0362a1ed0cf4f63a7ad78804a6184af0bb))
* Update content in hexToRgb.mdx ([861d013](https://github.com/mallikcheripally/colore-js/commit/861d013bc35e185ff2dc2f7e82c3979eb84f169e))
* Update darkenColor documentation ([35382c4](https://github.com/mallikcheripally/colore-js/commit/35382c48ad73d887236dd352516e2c065af41de1))
* Update desaturateColor documentation ([6c2f645](https://github.com/mallikcheripally/colore-js/commit/6c2f64510dc6c35f7ee95d8188c0099c4c8d035b))
* Update generateRandomColor.mdx metadata ([4ff06f5](https://github.com/mallikcheripally/colore-js/commit/4ff06f5a337bc089b166e0a7d9e5446b2a2cab54))
* Update getLuminance.mdx with description and keywords ([9852740](https://github.com/mallikcheripally/colore-js/commit/9852740f1ef3660ed9029ba8b6a56acadc96ad29))
* Update hexAlphaToHsla API doc metadata ([19f4ed0](https://github.com/mallikcheripally/colore-js/commit/19f4ed0794544ea0067ea3dc3e287b32e9673a01))
* Update hexAlphaToHsva documentation details ([446cd6c](https://github.com/mallikcheripally/colore-js/commit/446cd6cdc3fc819bc6610b29e147d0e46cb87ccf))
* Update hexAlphaToRgba documentation ([763a87f](https://github.com/mallikcheripally/colore-js/commit/763a87fc66bfb618c88e4dfd86763fd5e7129f1e))
* Update hslaToRgba.mdx documentation ([a9ab010](https://github.com/mallikcheripally/colore-js/commit/a9ab010f7a444829f846d7eec564b80e3c31f2e3))
* Update hsvToHex documentation metadata ([729c723](https://github.com/mallikcheripally/colore-js/commit/729c723d836c001ca63ce9a9fc766f180248d7a9))
* Update invertColor documentation ([5ecfbf3](https://github.com/mallikcheripally/colore-js/commit/5ecfbf33467495ccc1bbac4ef68abda8de512281))
* Update isValidHexAlpha documentation page ([6b26f95](https://github.com/mallikcheripally/colore-js/commit/6b26f957f6462e07424e0fcc3394155334659aa0))
* Update isValidHsl documentation ([260f0b8](https://github.com/mallikcheripally/colore-js/commit/260f0b8e3df5dd15b9555efb58797169cf8bfed1))
* Update isValidLab.mdx documentation ([4580a0f](https://github.com/mallikcheripally/colore-js/commit/4580a0ffa0e1fe826aec02e013bbe5a9f3833852))
* Update isValidNamedColor documentation ([eeeb578](https://github.com/mallikcheripally/colore-js/commit/eeeb578f9d259d9cd241e1271f989720c981e236))
* Update isValidRgba metadata and import StructuredData ([32dcaaa](https://github.com/mallikcheripally/colore-js/commit/32dcaaa817aa10ab6d5378f67554544620fcc5e3))
* Update labToRgb documentation ([eef0520](https://github.com/mallikcheripally/colore-js/commit/eef0520693775c5a034bae5ab26328bbc54bbdf0))
* Update lchToLab.mdx documentation ([175ea3e](https://github.com/mallikcheripally/colore-js/commit/175ea3ef67be5ae801dfe61d11f4ead5e3a73f03))
* Update lightenColor function documentation ([cc71d67](https://github.com/mallikcheripally/colore-js/commit/cc71d676391deb5b988e72ee4f53bdf3b7241c44))
* Update metadata and import component in hsvaToRgba documentation ([74bb96f](https://github.com/mallikcheripally/colore-js/commit/74bb96fa87d4305945e7ba818b1932ab9bf94453))
* Update monochromaticColors API documentation ([3e604d5](https://github.com/mallikcheripally/colore-js/commit/3e604d551df91e70d508db5218470ca3e9dfe232))
* Update parseColorToRgba documentation ([a342179](https://github.com/mallikcheripally/colore-js/commit/a342179c7981a4fa8aa41ea3db5759bf00723c52))
* Update parseLch.mdx with description and keywords ([a10656c](https://github.com/mallikcheripally/colore-js/commit/a10656cf8eb2105306f8e44a39de5d104b95414b))
* Update parseRgb documentation ([1c10974](https://github.com/mallikcheripally/colore-js/commit/1c1097490f65202142c8e5bc26d0a55ea6e4579d))
* Update parseRgba documentation ([347fd8b](https://github.com/mallikcheripally/colore-js/commit/347fd8be8fc5c7adf7cd2145372470cbe6312b88))
* Update parseXyz documentation ([8bd26a5](https://github.com/mallikcheripally/colore-js/commit/8bd26a5273d50a20c92fad422bb82df0e7a5ebd0))
* Update rgbaToHexAlpha documentation ([3464961](https://github.com/mallikcheripally/colore-js/commit/346496107bb743a0d49a4dcf79aa5a607b2fec8b))
* Update rgbaToHsla documentation ([3c98b27](https://github.com/mallikcheripally/colore-js/commit/3c98b27f85ad3f88affc1d3484ecfc6caf907f34))
* Update rgbaToHsva documentation ([836b05b](https://github.com/mallikcheripally/colore-js/commit/836b05b467d641738f00e227fc348deceac289bd))
* Update rgbToCmyk doc metadata and import ([73eeafb](https://github.com/mallikcheripally/colore-js/commit/73eeafb7cdad8e1a8e1367cc719cd5347e0ea323))
* Update rgbToHsl documentation ([0afb94f](https://github.com/mallikcheripally/colore-js/commit/0afb94fc05b3ed83ac2cadf9df7fdfb5fd2730fe))
* Update rgbToLch documentation ([05dbf98](https://github.com/mallikcheripally/colore-js/commit/05dbf985e0f045687f429a601a10b1daa2abe976))

### [1.3.1](https://github.com/mallikcheripally/colore-js/compare/v1.3.0...v1.3.1) (2024-06-27)


### Features

* Add SOFT_LIGHT and HARD_LIGHT blending modes ([0a1fcd0](https://github.com/mallikcheripally/colore-js/commit/0a1fcd0aa6c274a046a2305bc395a2cd2665e5a2))
* Add structured data and breadcrumbs components ([217e7c4](https://github.com/mallikcheripally/colore-js/commit/217e7c4f99392c6f30b1d7f32a5c85e07211b70c))
* Convert installation doc to mdx and enhance SEO ([b7c0093](https://github.com/mallikcheripally/colore-js/commit/b7c0093ac387aa9b6e39a7e38d953982a407f76d))
* Convert Quick Start guide to MDX and add metadata ([c4e72a2](https://github.com/mallikcheripally/colore-js/commit/c4e72a2e90609e584c8be029785c2bdb5b94077c))
* **faq.mdx:** Add detailed metadata for SEO ([1db5b18](https://github.com/mallikcheripally/colore-js/commit/1db5b185d5e756dc75830e5df1f71f9fb96028f3))
* Update docusaurus config for more structured navigation ([a0de6c6](https://github.com/mallikcheripally/colore-js/commit/a0de6c67fe5c202d0245d93cfd46650645922aa7))
* Update Docusaurus config for theme and navbar ([5632dca](https://github.com/mallikcheripally/colore-js/commit/5632dcaa3246a98c4c156669b42e4bf53d1eb2e4))
* Update heroBanner and benefits styles in CSS ([e54db22](https://github.com/mallikcheripally/colore-js/commit/e54db22edd0645a0b5e71636255ba071811678dd))
* Update homepage content and layout ([19d1ca2](https://github.com/mallikcheripally/colore-js/commit/19d1ca2e0688f50a67721ffa8c81c82c540c7cfb))
* Update primary color palettes in CSS ([4dfece0](https://github.com/mallikcheripally/colore-js/commit/4dfece01f1b9d83a2a349fbdd0a4a2b7b4b4f159))
* Update published dates and add breadcrumb labels ([3f0878b](https://github.com/mallikcheripally/colore-js/commit/3f0878bb979d9774271a327f7c0710789686c2cb))


### Bug Fixes

* remove duplicate 'description' from installation docs ([277ca48](https://github.com/mallikcheripally/colore-js/commit/277ca48c65df6ac80eedb89109aeef1481307a44))


### Code Refactoring

* Rename FAQ file extension from .md to .mdx ([6976d87](https://github.com/mallikcheripally/colore-js/commit/6976d872813f52c087e5b197861f3a7239c87816))


### Documentation

* Remove advanced and basic usage examples ([84e1732](https://github.com/mallikcheripally/colore-js/commit/84e17327816c32a90797bb02b53b5db76538e45c))
* remove source code from xyzToLab documentation ([bf73c35](https://github.com/mallikcheripally/colore-js/commit/bf73c354d4eadbbcefd3d2fe512bc636e80f41b5))
* Update code snippets in faq.mdx ([5580625](https://github.com/mallikcheripally/colore-js/commit/55806251aadd2a67df8aa64c895f355bf87699ae))
* update FAQ link in quick-start guide ([7a5b109](https://github.com/mallikcheripally/colore-js/commit/7a5b1093b5bd770646089fb6db8324d94cb69da0))
* Update introduction text and keywords in documentation ([2908f3e](https://github.com/mallikcheripally/colore-js/commit/2908f3e98151c8eab35a8b677fca2f88e4d28ee7))
* update key features in introduction.md ([6458d2e](https://github.com/mallikcheripally/colore-js/commit/6458d2ec668685ac8d5a5965141445e119e57f7c))
* update key features in introduction.md ([529d526](https://github.com/mallikcheripally/colore-js/commit/529d5266cc39f48134bcc4891e651d63d402cf76))
* Update README.md ([db17be4](https://github.com/mallikcheripally/colore-js/commit/db17be40627cdd2adcea9102d2f5be3eda8547a4))
* Update the FAQ's structured data ([e8af149](https://github.com/mallikcheripally/colore-js/commit/e8af149507da5b25d6cebd8d18f76a75ddfc1d7c))

## [1.3.0](https://github.com/mallikcheripally/colore-js/compare/v1.2.0...v1.3.0) (2024-06-21)


### Features

* Add documentation badge to README ([f5b7bf2](https://github.com/mallikcheripally/colore-js/commit/f5b7bf2f9f944ece5eebdda439f6915fff6e77c6))
* Add documentation button to README ([2e9f6ad](https://github.com/mallikcheripally/colore-js/commit/2e9f6ad7de4bdaf774bf9bae706c1a046b9637e7))
* Add documentation for color generator functions ([3fd916a](https://github.com/mallikcheripally/colore-js/commit/3fd916aa421fcdd6d686055153b9ff9d70fcac74))
* add generateInterpolatedColors function ([a064b36](https://github.com/mallikcheripally/colore-js/commit/a064b361592cb239d809111bdd5bf05b279b0dff))
* Add generateRandomColor utility and tests ([fb9a6a9](https://github.com/mallikcheripally/colore-js/commit/fb9a6a9b7d53c2fc623867b6e1bff4d303455a4e))
* Add publish script and update doc ([4096372](https://github.com/mallikcheripally/colore-js/commit/4096372a6dff4d0b0ed91356dd4990e8490543cc))
* **generators:** enhance generateInterpolatedColors function ([8226e56](https://github.com/mallikcheripally/colore-js/commit/8226e56c5875243aa1aa49403420b46d5ab0c99e))
* Update badges and README details ([434ecae](https://github.com/mallikcheripally/colore-js/commit/434ecae6d738d3a2c94405bd39edfca64ac6541b))
* Update project title and descriptions in docusaurus config ([cfca828](https://github.com/mallikcheripally/colore-js/commit/cfca82812c09ac31c984332ecdc597b44743456c))
* update README.md with dark theme image support ([000c0da](https://github.com/mallikcheripally/colore-js/commit/000c0da869f15c3a97dd8e6edafd9ac2ba3b17ba))


### Bug Fixes

* correct alt text for license badge in README ([178ed9b](https://github.com/mallikcheripally/colore-js/commit/178ed9b1c8431dbe9202c54cd539f45d550db495))
* update build badge link in README ([cebfa2b](https://github.com/mallikcheripally/colore-js/commit/cebfa2be92fb274c7b044848beeeead92ef0c6e1))


### Chores

* **deps:** bump ws from 7.5.9 to 7.5.10 in /docs ([74ed307](https://github.com/mallikcheripally/colore-js/commit/74ed307aea679629d686c2f2e0ebbff290a7c891))


### Code Refactoring

* Move generateRandomColor to generators directory ([ae0ec45](https://github.com/mallikcheripally/colore-js/commit/ae0ec45f6f08639d4c422c407a139a9704ffc457))
* Move generateRandomColor to generators directory ([4d6a284](https://github.com/mallikcheripally/colore-js/commit/4d6a2847e0446cec03b0d4f99a59971587f76a99))

## [1.2.0](https://github.com/mallikcheripally/colore-js/compare/v1.1.6...v1.2.0) (2024-06-19)


### Features

* add color inversion functionality ([d425f33](https://github.com/mallikcheripally/colore-js/commit/d425f33d0136d50e347688374b057e80f06d96a5))
* Add HSLA to Hex Alpha conversion function ([84d497c](https://github.com/mallikcheripally/colore-js/commit/84d497cb0ff587892f936ca40316d2ec36bf8ab0))
* Add hslaToHexAlpha and invertColor in API documentation ([dd7b62e](https://github.com/mallikcheripally/colore-js/commit/dd7b62e9a14b4ed6124d08cfb6545c60200ced90))
* Handle H value of 360 in hslaToRgba conversion ([5d6c5c0](https://github.com/mallikcheripally/colore-js/commit/5d6c5c0f41c180e97a108381609fbffbbf33ac40))

### [1.1.6](https://github.com/mallikcheripally/colore-js/compare/v1.1.5...v1.1.6) (2024-06-16)


### Chores

* **package.json:** Remove assets/images from files array ([66e7645](https://github.com/mallikcheripally/colore-js/commit/66e76451ad75279a264169b7e2af5e20922c9b18))

### [1.1.5](https://github.com/mallikcheripally/colore-js/compare/v1.1.4...v1.1.5) (2024-06-16)


### Features

* Update repository URLs in multiple files ([41ceda9](https://github.com/mallikcheripally/colore-js/commit/41ceda902f364b9ae0de1091024d4488955e5206))

### [1.1.4](https://github.com/mallikcheripally/colore-js/compare/v1.1.3...v1.1.4) (2024-06-16)


### Features

* Add assets/images to package files ([730c65b](https://github.com/mallikcheripally/colore-js/commit/730c65b2c6e7130e53e708e65c894f00ae6b5d71))

### [1.1.3](https://github.com/mallikcheripally/colore-js/compare/v1.1.2...v1.1.3) (2024-06-16)

### [1.1.2](https://github.com/mallikcheripally/colore-js/compare/v1.1.1...v1.1.2) (2024-06-16)


### Features

* Update project repository URLs ([2ea4ae8](https://github.com/mallikcheripally/colore-js/commit/2ea4ae8cd07098042c97b6802f19937dd36f16de))


### Documentation

* Update NPM package links and badges in README ([6ecaf9f](https://github.com/mallikcheripally/colore-js/commit/6ecaf9f61db5cdc6c6911f2a5f50fcca29f472c2))

### [1.1.1](https://github.com/mallikcheripally/colore-js/compare/v1.1.0...v1.1.1) (2024-06-16)

## 1.1.0 (2024-06-16)


### Features

* Add blendingModes utility file ([5e22a2f](https://github.com/mallikcheripally/colore-js/commit/5e22a2fad284f4f3bed65328cbb21e281890f3fc))
* Add CMYK to RGB conversion function ([30b2acc](https://github.com/mallikcheripally/colore-js/commit/30b2acc6b889ca6782db295a1a553d18a476a96b))
* add color blending functionality ([fa94e95](https://github.com/mallikcheripally/colore-js/commit/fa94e95bd19a1e18941c554a93333052a64d50c3))
* Add color parser for RGB, RGBA and LAB formats ([cec5b83](https://github.com/mallikcheripally/colore-js/commit/cec5b83db60de79998fe16125c41e5168caa5cc9))
* Add color parsing utility functions ([a69b6c7](https://github.com/mallikcheripally/colore-js/commit/a69b6c7af0909477a37a4c876944a8eb283b2578))
* Add color reformatting feature and adjust color format syntax ([e4cd7aa](https://github.com/mallikcheripally/colore-js/commit/e4cd7aab20d2c937143a2721d629e1f660e986d1))
* Add complementary color calculation and tests ([5f38faf](https://github.com/mallikcheripally/colore-js/commit/5f38faf8caf69ad7b059ec721382103c0494d905))
* Add comprehensive documentation for the 'colore' library ([56a82a1](https://github.com/mallikcheripally/colore-js/commit/56a82a1d9b2ae2d81d7dfaba0f7b5f965561e552))
* Add CONTRIBUTING.md guide ([14af32f](https://github.com/mallikcheripally/colore-js/commit/14af32f0536efce28444a06b24bde26b36ab3012))
* add conversion function from HEX alpha to HSVA ([0060901](https://github.com/mallikcheripally/colore-js/commit/0060901fb58ac8cdde6d069ce7b18c5329fc9cb7))
* Add coverage badge to README.md ([af47eb6](https://github.com/mallikcheripally/colore-js/commit/af47eb651f5031c7cda1966930ec524014a9868b))
* Add darkenColor manipulation function ([23f6ef7](https://github.com/mallikcheripally/colore-js/commit/23f6ef760c7d9eee88eede21db4fb1a7b13d244e))
* add desaturateColor manipulation function ([759f057](https://github.com/mallikcheripally/colore-js/commit/759f057fd19fca9d24aea6b1cdfb6edca59e4a34))
* Add format option and detailed error in hslToRgb conversion ([ec51b50](https://github.com/mallikcheripally/colore-js/commit/ec51b502ac36172f0142e5f0b1df5d522a526d2b))
* Add function to calculate triadic colors ([4369ab6](https://github.com/mallikcheripally/colore-js/commit/4369ab68c873250500fcc8f2648d5d715ac5a84e))
* Add function to find analogous colors ([f9f8026](https://github.com/mallikcheripally/colore-js/commit/f9f80269639f72748245bd1d023ca28fab1abbc5))
* add getLuminance function ([0aacf10](https://github.com/mallikcheripally/colore-js/commit/0aacf1038a20d7d4a4271d4f395e6fb73f056004))
* Add HEX color parsing and tests ([90e351f](https://github.com/mallikcheripally/colore-js/commit/90e351fdc4c3e481c152aa44cf44581346987e9a))
* Add HEX to HSL color conversion function ([3516eb8](https://github.com/mallikcheripally/colore-js/commit/3516eb86f4c3de7924a29139342fb83af64d558a))
* Add hexAlphaToHsla conversion function and tests ([e1304d9](https://github.com/mallikcheripally/colore-js/commit/e1304d9e1125069db0ffe14b056010c50f6d5359))
* Add hexAlphaToRgba conversion function ([f019432](https://github.com/mallikcheripally/colore-js/commit/f019432114913acaedfa23028f497a54ee7e9b3c))
* add hexToHsv conversion functionality ([f209001](https://github.com/mallikcheripally/colore-js/commit/f209001b34e09e43d60adff2b11e78905d93300f))
* add hexToRgb conversion function and jest test framework ([48b6e4d](https://github.com/mallikcheripally/colore-js/commit/48b6e4d1d65d7b6b5170246f10e73621a0a4e5ff))
* Add hexToRgb conversion functionality ([f196e23](https://github.com/mallikcheripally/colore-js/commit/f196e2353f47eaeaaa769473c95544c71577b684))
* Add HSL color parsing and validation ([ef4ef52](https://github.com/mallikcheripally/colore-js/commit/ef4ef5258f23a18d6069b2fdd7ca630c1a831c95))
* Add HSL to HEX color conversion function ([b134531](https://github.com/mallikcheripally/colore-js/commit/b134531c885fbe53db9da13544b5167e5e25cedc))
* Add HSL to RGB conversion function and tests ([eb63994](https://github.com/mallikcheripally/colore-js/commit/eb6399425b07fbd3877045e9444528291d2a40ae))
* add hslaToRgba conversion function ([96bc3cc](https://github.com/mallikcheripally/colore-js/commit/96bc3cca4e93c190c6248d910959991ab592fb88))
* add HSV to RGB conversion enhancements ([5e4ecc9](https://github.com/mallikcheripally/colore-js/commit/5e4ecc968fb917b877baa05435dc760d0c90d19e))
* add HSV to RGB conversion functionality ([0bae9fd](https://github.com/mallikcheripally/colore-js/commit/0bae9fdfae31655e80bc1127e11ce082b2101927))
* Add HSVA to RGBA conversion functionality ([fc6571c](https://github.com/mallikcheripally/colore-js/commit/fc6571cf3d5a7349459d741b2405da2671fe3690))
* Add hsvToHex color conversion and tests ([03407a0](https://github.com/mallikcheripally/colore-js/commit/03407a09b2f6d95fefb2af1b554a65ce7600708a))
* Add hue adjustment in hslToHex function ([41b621b](https://github.com/mallikcheripally/colore-js/commit/41b621b7476147a97229ca5f38aeda82f91f94dd))
* Add isValidRgba validation to parseRgba ([2c6b7eb](https://github.com/mallikcheripally/colore-js/commit/2c6b7eb87072fd2ef39bf8c0ffc653baaec5a15e))
* Add LAB to RGB and LCH to RGB/LAB conversion functionality ([feff3f2](https://github.com/mallikcheripally/colore-js/commit/feff3f2d8cb99ccda98edbcbbc73e0b2498c7e91))
* Add LAB to XYZ color conversion function and tests ([2be5411](https://github.com/mallikcheripally/colore-js/commit/2be541145a21b4328875c901d18fbe6b25d1513d))
* Add monochromatic color calculation functionality ([b50a0c6](https://github.com/mallikcheripally/colore-js/commit/b50a0c62b7797905d9f5d59b3c2f66d70111edea))
* Add named color parsing functionality ([c5a706f](https://github.com/mallikcheripally/colore-js/commit/c5a706f4055f265a8634428fafa7e41900207741))
* Add netlify configuration file ([a8ef144](https://github.com/mallikcheripally/colore-js/commit/a8ef14432e3f5502a920e517213dbf81e9f0cefa))
* Add new colorFormats utility ([0362da7](https://github.com/mallikcheripally/colore-js/commit/0362da77f9bee72df31167974168a9cec743653c))
* Add object return option to hexToHsl conversion ([c21269a](https://github.com/mallikcheripally/colore-js/commit/c21269a84409b8e7836ab374236a03545c0a82c1))
* Add option for RGB output format in cmykToRgb function ([1d77163](https://github.com/mallikcheripally/colore-js/commit/1d77163f78889890b7defee5921535c6427f3fb7))
* add parseColorToRgba function and tests ([4d3f532](https://github.com/mallikcheripally/colore-js/commit/4d3f5329b110803ce118989017aa0caac12cba5a))
* Add parseXyz function and tests for it ([9144cb1](https://github.com/mallikcheripally/colore-js/commit/9144cb17fb9dc54c4bfbff7c68c95ec5d56dd4ba))
* add range error throw to hslToHex function ([5451d5f](https://github.com/mallikcheripally/colore-js/commit/5451d5ffae6910e227e1d37615b64714867ca03a))
* add recomposeColor function and corresponding tests ([7bbe6b9](https://github.com/mallikcheripally/colore-js/commit/7bbe6b992d61ac041c47356e68f8b2c6546a44c9))
* Add RGB to CMYK conversion function and tests ([df9b1f3](https://github.com/mallikcheripally/colore-js/commit/df9b1f37fc2da3b642ac73a078018b91b262769a))
* Add RGB to HEX and RGB to HSL conversions ([2d7d10a](https://github.com/mallikcheripally/colore-js/commit/2d7d10a7fa76550950d090cde77ab12857264309))
* Add RGB to HSV color conversion ([352e421](https://github.com/mallikcheripally/colore-js/commit/352e421af9a973ab1975d86638dceb1c743acae5))
* add RGB to LAB color conversion ([a587157](https://github.com/mallikcheripally/colore-js/commit/a58715725f95add4e9e791fd50f7efc6132549e9))
* add RGB to LCH conversion function ([3371a97](https://github.com/mallikcheripally/colore-js/commit/3371a97550974e5de4be4556c67d918d593039d2))
* Add RGB to XYZ conversion functionality ([130dd39](https://github.com/mallikcheripally/colore-js/commit/130dd3916c9ab3f38a4fe9b5bbe9a9ac128e9b33))
* Add RGBA to HEX Alpha conversion method ([a35e6d8](https://github.com/mallikcheripally/colore-js/commit/a35e6d80c7686dde532aa246537f226cdd18cd7e))
* add RGBA to HSVA conversion function and tests ([cd26438](https://github.com/mallikcheripally/colore-js/commit/cd26438d79a9eedba058e5c4941bbd8706f98a60))
* Add rgbaToHsla conversion function ([5410a9d](https://github.com/mallikcheripally/colore-js/commit/5410a9d6ded3d79cae0673e0386104ccc8654742))
* Add rounding for LAB to LCH conversion ([2216702](https://github.com/mallikcheripally/colore-js/commit/2216702bffc7a3651f0bef7e085990070634abda))
* Add saturation manipulation and Lab to Lch conversion ([f1cb618](https://github.com/mallikcheripally/colore-js/commit/f1cb6186a36ee8825526eed467ae865e49a0040b))
* Add test coverage reporting to CI workflow ([d716bf9](https://github.com/mallikcheripally/colore-js/commit/d716bf9c1e5d09263a96a3c46c2bfcde56d81095))
* Add tetradic color calculation function ([be87dd5](https://github.com/mallikcheripally/colore-js/commit/be87dd5aafbdde198bf725bffb41160f19c860b6))
* Add unit support to RGB parsing and validation ([3bd4394](https://github.com/mallikcheripally/colore-js/commit/3bd439428464ddaefb50e663b4bfaf75886d2e9f))
* Add XYZ color strings to README ([595466d](https://github.com/mallikcheripally/colore-js/commit/595466d57007b0451be106bf63ca44363e9c55ea))
* Add XYZ to LAB color conversion ([599cca3](https://github.com/mallikcheripally/colore-js/commit/599cca3d573204e1502cb524631cbad643173b78))
* add XYZ to RGB conversion function and tests ([e0ba23e](https://github.com/mallikcheripally/colore-js/commit/e0ba23e59a1e39581e785ed2e09eaa48cd5770a6))
* Added 'named' color format in colorFormats.ts ([72ad54c](https://github.com/mallikcheripally/colore-js/commit/72ad54c16f5ffb9f6521b0336025a295ef506eca))
* allow darkenColor function to return undefined ([3482423](https://github.com/mallikcheripally/colore-js/commit/348242387283c467149e6e7889cf45a400c7cc36))
* Allow undefined return in lightenColor function ([d5c0616](https://github.com/mallikcheripally/colore-js/commit/d5c06169474a33f00b2dc7d71fb67a9ba9a00e08))
* **analysis:** add getContrastRatio function and tests ([e7d4ce8](https://github.com/mallikcheripally/colore-js/commit/e7d4ce8498171fcd878839cda7144db3dbb40b0b))
* Append percentage sign to first argument in lab format ([0c18b5f](https://github.com/mallikcheripally/colore-js/commit/0c18b5f48262a398b0c8d9c64f5e30cb28bc2b97))
* Change parseXyz output to object format ([c45a610](https://github.com/mallikcheripally/colore-js/commit/c45a610bd3acfbd498b1ddbc6257973acf5eaeca))
* **conversions:** add error handler for invalid HEX in hexToHsl ([290f87c](https://github.com/mallikcheripally/colore-js/commit/290f87c4f5d506ab8efbd183925cca6cca728c6a))
* **conversions:** enhance RGB to CMYK conversion ([0564225](https://github.com/mallikcheripally/colore-js/commit/05642256c1d19883126dad02cd8f93c86c9338ea))
* **conversions:** handle hue value of 360 in hslToRgb conversion ([91ee03d](https://github.com/mallikcheripally/colore-js/commit/91ee03d53645ab6aaede9098950e38dd58e3eae3))
* **conversions:** Update rgbToHsv to improve tolerance and extend test coverage ([b0b9472](https://github.com/mallikcheripally/colore-js/commit/b0b94723c889433c3d827da83d63851a49532e09))
* Enhance build settings and add dev dependencies ([a5c06b4](https://github.com/mallikcheripally/colore-js/commit/a5c06b475d7221104c5232bc0e3e81088bfa33ab))
* Enhance HSL to HEX tests and handle invalid values ([1640e0b](https://github.com/mallikcheripally/colore-js/commit/1640e0b645095740a1ff6425480fcb4d0039cdb1))
* Enhance HSLA color parsing and validation ([7648724](https://github.com/mallikcheripally/colore-js/commit/7648724560ecb25536874adf54c2923b8f6a6e75))
* enhance hslToRgb function tests ([44f9031](https://github.com/mallikcheripally/colore-js/commit/44f9031abd5cbdf26ce2bb95520e593b8b2743d1))
* Enhance LAB to RGB conversion tests and functionality ([d0019fc](https://github.com/mallikcheripally/colore-js/commit/d0019fcb3fa303eb28019ad38304373a790b2e35))
* Enhance LCH color validation logic ([d145f60](https://github.com/mallikcheripally/colore-js/commit/d145f604ed72cc8dfe350e4d3a5963a689d77387))
* Enhance lchToRgb conversion with new tests and string output option ([4aa96bf](https://github.com/mallikcheripally/colore-js/commit/4aa96bf2579fe1cef617251f43ee74758007aeca))
* enhance README with badges and usage examples ([edbb113](https://github.com/mallikcheripally/colore-js/commit/edbb11367dfb6aade3e983de149567b7ad00a9bc))
* Enhance xyzToRgb conversion functionality and tests ([dd976f1](https://github.com/mallikcheripally/colore-js/commit/dd976f1a587044d326a29d6cdfe22e6ff4ac2fcd))
* Export darkenColor function ([a9e2b50](https://github.com/mallikcheripally/colore-js/commit/a9e2b507cc2f9b1233f36280a2b3d4a5bb3b29b2))
* Export lightenColor from manipulations ([2ab45fa](https://github.com/mallikcheripally/colore-js/commit/2ab45fa16ff741ff2d3132ff97ec14c2cc308426))
* extend isValidLab method to support wider range of LAB color formats ([3626aa4](https://github.com/mallikcheripally/colore-js/commit/3626aa41269dcbf67ff7c479e025884a71b664ce))
* Implement color format validation functions and tests ([761dff4](https://github.com/mallikcheripally/colore-js/commit/761dff4921c1167701931f18eb3608a9c4dabc1d))
* Implement ColorFormats in decomposeColor function ([0a3e39d](https://github.com/mallikcheripally/colore-js/commit/0a3e39d780cc37feefaacf504f4a2163258efe1c))
* Implement lightenColor function and update error messages ([bd766b5](https://github.com/mallikcheripally/colore-js/commit/bd766b59ac80b3d491f0b088d48d340aaf9738e1))
* Implement parseToRgb function and related tests ([45069f8](https://github.com/mallikcheripally/colore-js/commit/45069f892df301b156f7f545103737fd6e829b64))
* Improve error messaging in hexToHsv conversion ([9832bd6](https://github.com/mallikcheripally/colore-js/commit/9832bd64b0ff529ed681a28145a9756d5e975400))
* Improve error messaging in hexToRgb conversion ([91c9c08](https://github.com/mallikcheripally/colore-js/commit/91c9c08ecbbde4723c02b4d3867eb5c6c8ec6222))
* Improve HEX color validation and error messaging ([91a5b95](https://github.com/mallikcheripally/colore-js/commit/91a5b95eaf390a3a5cd1ded0a0fe694f8bcc6cfa))
* improve LCH color validation and parsing ([6e62bb2](https://github.com/mallikcheripally/colore-js/commit/6e62bb2f1b56963e08952f73e07807d200885b4d))
* Improve precision in lightenColor test ([55f93f4](https://github.com/mallikcheripally/colore-js/commit/55f93f41694447ce03d5072ceb183d2b58e4478d))
* Improve RGBA and RGB color validation ([fc82dd5](https://github.com/mallikcheripally/colore-js/commit/fc82dd5cecdc4b2df11e81cf976f415062a53951))
* Initial commit of kolors project ([371f8bd](https://github.com/mallikcheripally/colore-js/commit/371f8bd57a698c8202e5e5052c231d7d89262e5a))
* **parseHsl:** update return type and enhance test coverage ([b0339c6](https://github.com/mallikcheripally/colore-js/commit/b0339c69732dbb2ba2e002bd9ee6cc4114775997))
* **parser:** add alpha support for color decompose tests ([efb4c15](https://github.com/mallikcheripally/colore-js/commit/efb4c156774de2e5ce6d2eb9a726b3c1e5ab065b))
* **parser:** Add alphaNum attribute to parseLab function ([d4b8de3](https://github.com/mallikcheripally/colore-js/commit/d4b8de30cf9930862b49b30ec565b7bfbff20be3))
* **parser:** add alphaNum field to parseLab and parseLch ([23e5952](https://github.com/mallikcheripally/colore-js/commit/23e5952e43e7104c44a8be44dfb92c27f24c7728))
* **parser:** add alphaNum property to LCH parser ([bd5b02c](https://github.com/mallikcheripally/colore-js/commit/bd5b02cd8b5a4142c606a29ec19763ead129a338))
* **parser:** Add function to parse HSLA color strings ([e7d25e3](https://github.com/mallikcheripally/colore-js/commit/e7d25e365acb276b524f4363593f3f5cd6782822))
* **parser:** add LCH color string parsing functionality ([126ce2b](https://github.com/mallikcheripally/colore-js/commit/126ce2b17f9f8c292633fa9d82c51f8e78e42d19))
* **parser:** support named color format in rebuildColorFromRgba function ([8c3552a](https://github.com/mallikcheripally/colore-js/commit/8c3552a355e0f9b06cd5102034718dbfcd2ecd21))
* **parser:** use ColorFormat enum in detectColorFormat function ([73658e7](https://github.com/mallikcheripally/colore-js/commit/73658e7cb34cde5d3b7015d9a0686bb0a54548ea))
* **parser:** Utilize ColorFormat for parseColorToRgba case checks ([8adb84d](https://github.com/mallikcheripally/colore-js/commit/8adb84d0a437327df4d230e31caca4dcb543fca5))
* Remove detailed documentation from README.md ([42b6aa1](https://github.com/mallikcheripally/colore-js/commit/42b6aa14f8b74d4711652ec5994a8d70460bc66c))
* Remove error handling in analogousColors.ts ([9ec10a4](https://github.com/mallikcheripally/colore-js/commit/9ec10a4c12d5c65e4e5d7a6e3696dc19b1ab5d6c))
* Remove error handling in analogousColors.ts ([cf90a7d](https://github.com/mallikcheripally/colore-js/commit/cf90a7d2a0e0c017b47957184c8299ebb7f63cdc))
* Remove error handling in analogousColors.ts ([24401ad](https://github.com/mallikcheripally/colore-js/commit/24401ad482d87caf2cd74da1427a0ac25f787b2e))
* Remove error handling in analogousColors.ts ([cc72dbe](https://github.com/mallikcheripally/colore-js/commit/cc72dbe5ea14640a48802c7e21e4ddb299b0459a))
* Remove percentage handling in parseComponent function ([b8a0871](https://github.com/mallikcheripally/colore-js/commit/b8a087134d1b5d15bc64fe92bf8acf9c6f739d54))
* Rename package and update descriptions ([b80a9f4](https://github.com/mallikcheripally/colore-js/commit/b80a9f4100d51797431c350521864ac2065c62e9))
* Rename project from 'kolors' to 'colore' ([8affac9](https://github.com/mallikcheripally/colore-js/commit/8affac9f7999241d2640b7c9054f39c5acab1a42))
* Reorganize index exports and add new functions ([c7a710a](https://github.com/mallikcheripally/colore-js/commit/c7a710a8925f96602daf2ad177ddf767bf1cd813))
* Replace Google Analytics with Google gtag in Docusaurus ([a69e3b6](https://github.com/mallikcheripally/colore-js/commit/a69e3b6ea56f79dcbf99784d453ad4b90acd43f6))
* **tests:** update expected test result precision ([4d72dc6](https://github.com/mallikcheripally/colore-js/commit/4d72dc6c9b5d83169967e7714fcd81dc98ad354f))
* **tests:** update precision in rgbToXyz.test.ts ([7d47388](https://github.com/mallikcheripally/colore-js/commit/7d473883cd001d4cee30c7bcb743db00aab66eab))
* Update .gitignore, README.md, and src/Index.ts ([1473d8d](https://github.com/mallikcheripally/colore-js/commit/1473d8d0d332ddf6ec18c47ffd4c1ae01cd9f13c))
* update color format identification in recomposeColor function ([e630812](https://github.com/mallikcheripally/colore-js/commit/e6308120db1deca8dd4d892e2140b03b566b5f2f))
* Update decomposeColor function and related tests ([9916322](https://github.com/mallikcheripally/colore-js/commit/99163221e8cfb8d922512447fb670a48a54d5f9a))
* Update desaturateColor tests for error handling ([d2f8731](https://github.com/mallikcheripally/colore-js/commit/d2f8731ad27b85a48c84f497a224293191add825))
* Update documentation links and disable versioning ([0c702a5](https://github.com/mallikcheripally/colore-js/commit/0c702a541b903ccc1f011a8cebdecbc3ed3bead4))
* update docusaurus config ([79bea85](https://github.com/mallikcheripally/colore-js/commit/79bea853eecaeaae037df5e60891608b4c14d4af))
* Update error messages for invalid RGB values ([2119295](https://github.com/mallikcheripally/colore-js/commit/21192951f50498618a332c56a43a8ac6b862f002))
* Update expected result formatting in rgbToLab tests ([2cf78c1](https://github.com/mallikcheripally/colore-js/commit/2cf78c13de69a71eb2af0eb9b499d41ebca4a4a9))
* Update heroBanner background gradient in main CSS ([a90aeab](https://github.com/mallikcheripally/colore-js/commit/a90aeab8f2e911bba0b457c7ed735b356e153aac))
* update hexToHsv method to handle string and object output ([27abe2e](https://github.com/mallikcheripally/colore-js/commit/27abe2e2f9ee2c039087078128c5b4cb4f55ae70))
* Update HSLA color parsing functionality ([5944f17](https://github.com/mallikcheripally/colore-js/commit/5944f17471b572ddd8eabaf52477d4e03b92244a))
* Update import references from 'colore' to 'colore-js' ([45987f8](https://github.com/mallikcheripally/colore-js/commit/45987f80836936a425e55ee78fc97634175d6267))
* Update labToXyz conversion function and tests ([f3dd16a](https://github.com/mallikcheripally/colore-js/commit/f3dd16a006161c456b96c240e354455be27bb6c7))
* Update LCH to LAB conversion to include percentage sign ([0600a24](https://github.com/mallikcheripally/colore-js/commit/0600a2421cbbe762b58ecbd71486524a25c1d81e))
* update lchToLab function to throw errors for invalid values and return string or object ([0fcf3b4](https://github.com/mallikcheripally/colore-js/commit/0fcf3b4dcd70638eeab27ea1e6735d838b21da5c))
* Update package configuration and build process ([f4416a3](https://github.com/mallikcheripally/colore-js/commit/f4416a38039ccbb3ad7fee241017a83c4942041d))
* Update parseHex function to return object ([0a6f510](https://github.com/mallikcheripally/colore-js/commit/0a6f5101d34ffa1c43875135e828d85ad6284c25))
* Update precision in xyzToLab test checks ([3444c06](https://github.com/mallikcheripally/colore-js/commit/3444c062638c0f5ba6d25d03198b55bb34dfec31))
* update README.md with library details ([cc29000](https://github.com/mallikcheripally/colore-js/commit/cc29000ea809b3fc762e0278fe93a8cf482fdd22))
* Update return description for hexAlphaToRgba function ([9e20a13](https://github.com/mallikcheripally/colore-js/commit/9e20a13c56e0179db0ee21894baeae260b536cae))
* Update return type in hexAlphaToHsla function ([d77e0ed](https://github.com/mallikcheripally/colore-js/commit/d77e0edaa4b128e21805f2f1b441ea323311e092))
* update RGB to HSL conversion and test cases ([fbbb610](https://github.com/mallikcheripally/colore-js/commit/fbbb61022e94c95ce2ccc5796c6245c6b2c0e058))
* Update RGB to XYZ conversion with string and error handling ([9a57449](https://github.com/mallikcheripally/colore-js/commit/9a57449364cc2b101ad1da7015ae8759aeb434e6))
* Update xyzToLab to return string or object format ([18b0e3b](https://github.com/mallikcheripally/colore-js/commit/18b0e3bb05451a30f2a5ba021a3ccec17a30b79d))


### Bug Fixes

* adjust logo dimensions in README ([4f5d4b3](https://github.com/mallikcheripally/colore-js/commit/4f5d4b3a3a28c4dace94ee6626d24947c102bdb7))
* adjust validation criteria for LAB color values ([359f4e8](https://github.com/mallikcheripally/colore-js/commit/359f4e8c5b13f98cd7932a55543bb123a94e2ffc))
* change color validation functionality in isValidHsl.ts ([b517126](https://github.com/mallikcheripally/colore-js/commit/b517126e8afba937e53000f4926346369b3c4a0a))
* correct index position in isValidHsl checks ([9f6da28](https://github.com/mallikcheripally/colore-js/commit/9f6da283c432f9597d2fe4823ea2f1bedbebac97))
* correct return type description in lchToLab ([272d2ec](https://github.com/mallikcheripally/colore-js/commit/272d2ecd2b231a25bcda57a281e4451b3c43310d))
* modify returned format of recomposeColor test ([9b4379b](https://github.com/mallikcheripally/colore-js/commit/9b4379b9396e8c1838ec2368bf1cbf4c742d6d49))
* **parser:** update lch and lab color format detection tests ([3fc2764](https://github.com/mallikcheripally/colore-js/commit/3fc2764834fb55fdf2c8ed68fe360b1e4f5b0f58))
* **tests:** Correct LAB to RGB conversion tests ([5d2e85a](https://github.com/mallikcheripally/colore-js/commit/5d2e85a4634049ef97049c3c9d0732f56ef9fb04))
* update error message in rgbToCmyk conversion ([ab44062](https://github.com/mallikcheripally/colore-js/commit/ab44062cacffc3d3e823ef2f4882c90acea04906))
* update expected result in darkenColor test ([530ddcf](https://github.com/mallikcheripally/colore-js/commit/530ddcf763cbe74ab8bdd1a73bd9b067245493c1))
* update expected values in rgbToLch test ([909d985](https://github.com/mallikcheripally/colore-js/commit/909d985bfec967a7f92c4ae324041849e1c2d82e))
* update regex patterns for hex color validation ([6bd1d35](https://github.com/mallikcheripally/colore-js/commit/6bd1d35ad6c69802b80a8bc2532e0149f1ae523a))


### Tests

* **conversions:** update error messages in rgbToCmyk test ([fe6afa1](https://github.com/mallikcheripally/colore-js/commit/fe6afa14c597b4d410131abbdd707b9a1799edb3))
* Un-comment and update color format validation test ([9622d53](https://github.com/mallikcheripally/colore-js/commit/9622d5357a1ed38da7655444618f16326dd93a56))
* Update invalid HSL test cases in isValidHsl.test.ts ([2608b4e](https://github.com/mallikcheripally/colore-js/commit/2608b4e5fda6d8eeebf27d8f2e7081d4b8844861))


### Code Refactoring

* change div alignment in README.md ([de681da](https://github.com/mallikcheripally/colore-js/commit/de681daf079bfae45f3a7082710aa49bc76c65a8))
* change RGB representation from array to object in parseNamedColor ([0508ae1](https://github.com/mallikcheripally/colore-js/commit/0508ae1955ebcd4c02a7af89dc995a52aab98820))
* **conversions:** improve hsvToHex functionality and tests ([5f9d694](https://github.com/mallikcheripally/colore-js/commit/5f9d6940c72131be7544176ea89ee48d41cb09fa))
* extract parseComponent and parseAlpha functions in parseLab ([78e6411](https://github.com/mallikcheripally/colore-js/commit/78e64117e4d4888ea3d9c7a1c9ecf27fc22b216e))
* extract roundTo function to colorUtils ([149e98e](https://github.com/mallikcheripally/colore-js/commit/149e98e50902824d3d2a70373bc1cb6ba15520e6))
* **hslToRgb:** Adjusted return types in documentation comments ([98179ac](https://github.com/mallikcheripally/colore-js/commit/98179ac5814d7bfeb84eccbf8806cfacc7abaea8))
* import roundTo function and precision adjustment in rgbToXyz ([b1a814a](https://github.com/mallikcheripally/colore-js/commit/b1a814a4387b5c01ad50e1f6475192bc0d59a6b4))
* improve LAB color parsing and validation ([5814afc](https://github.com/mallikcheripally/colore-js/commit/5814afc0b737b8e313f700f9716a51b0d4feaec0))
* improve parsing of color formats in parseColorToRgba ([f3b7049](https://github.com/mallikcheripally/colore-js/commit/f3b704928d79dcbecc636d5e4b68d0f304819cc3))
* Improved RGB|RGBA color processing ([d8c6f98](https://github.com/mallikcheripally/colore-js/commit/d8c6f98517e6b4fb1315b5923c57ff4592f58504))
* Move regex to separate utility file ([a086115](https://github.com/mallikcheripally/colore-js/commit/a0861152eec23c557557945fac8268218d27b734))
* **parseHexAlpha:** change return type to object, update tests ([57c9531](https://github.com/mallikcheripally/colore-js/commit/57c9531c20cee4aa45cee9685f87a20dcf4f5508))
* **parser:** simplify decomposeColor by importing parsing functions ([426d50d](https://github.com/mallikcheripally/colore-js/commit/426d50d6f7a2a52225f212fe1130fc205a8d7fce))
* rename parseToRgb to decomposeColor ([bfd0eef](https://github.com/mallikcheripally/colore-js/commit/bfd0eeff60a90c959fb9bf8f98cecdd9e3dfa770))
* replace string color format identifiers with enum ([0dc3682](https://github.com/mallikcheripally/colore-js/commit/0dc3682d5543c04eac7ee2318a5b0949e9ee2652))
* Simplify triadic color calculation ([4fef72b](https://github.com/mallikcheripally/colore-js/commit/4fef72bdae7b95dfeda99180fadb8d2c383da016))
* use ColorFormats enum in lightenColor function ([055ce28](https://github.com/mallikcheripally/colore-js/commit/055ce28167f6356bbac8a5b1ac299b8202ea58ea))
* Use enum for color formats in saturateColor function ([57a64d6](https://github.com/mallikcheripally/colore-js/commit/57a64d6d6cf372d45253209219c056c8167621b0))


### Documentation

* Remove redundant description from README ([a2a3cfa](https://github.com/mallikcheripally/colore-js/commit/a2a3cfa7c865359bf74928759dadde666e237c96))
* Update package installation instructions in README ([f22a0a8](https://github.com/mallikcheripally/colore-js/commit/f22a0a861790c4ccfd760be3d12625052a146f50))


### Chores

* **ci.yml:** Remove Node.js version 18 from testing matrix ([520fcae](https://github.com/mallikcheripally/colore-js/commit/520fcae73286e7d558a4a8541a3ca9ea603a8079))
* Update .npmignore to exclude more files ([7bc1b3f](https://github.com/mallikcheripally/colore-js/commit/7bc1b3f4a47d48de27cf4ee72f4c4e29819c5415))
