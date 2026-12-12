[![Gitscout: a gold developer card counting up from 0 to 80 beside the radar chart, scouting report panels and the leaderboard](.github/assets/gitscout-preview.webp)](https://gitscout.io)

# Gitscout

**Turn any GitHub profile into a collectible card and see where it ranks.**

[![CI](https://github.com/omergulcicek/gitscout/actions/workflows/ci.yml/badge.svg)](https://github.com/omergulcicek/gitscout/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![GitHub stars](https://img.shields.io/github/stars/omergulcicek/gitscout?style=social)](https://github.com/omergulcicek/gitscout/stargazers)

[Website](https://gitscout.io) · [Leaderboard](https://gitscout.io/leaderboard) · [Risers](https://gitscout.io/risers) · [2026 recap](https://gitscout.io/recap) · [How ratings work](https://gitscout.io/rating)

<a href="https://www.producthunt.com/products/gitscout-3?launch=gitscout-4&utm_source=badge-featured&utm_medium=badge&utm_campaign=github-readme"><picture><source media="(prefers-color-scheme: dark)" srcset="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1341908&theme=dark" /><img src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1341908&theme=light" alt="Gitscout on Product Hunt" width="200" height="43" /></picture></a>

Type a GitHub username and Gitscout reads the public profile: contributions, repos, stars, followers, pull requests and reviews. A few seconds later you get a card with an overall rating, six stats, a role and a spot on the leaderboard.

## Add your card to your profile README

Your card updates itself whenever your rating refreshes. Replace `USERNAME` with your GitHub username:

<!-- prettier-ignore -->
```html
<a href="https://gitscout.io/u/USERNAME"><img src="https://gitscout.io/badge/USERNAME.png" alt="Gitscout card" width="220" /></a>
```

For example:

<a href="https://gitscout.io/u/omergulcicek"><img src="https://gitscout.io/badge/omergulcicek.png" alt="Gitscout card of omergulcicek" width="220" /></a>

Add `?size=full` for the full card or `?lang=tr` for Turkish. Your profile page also has a ready-made prompt for coding agents.

## What you get

- **A card with six stats:** Activity, Impact, Community, Reputation, Consistency and Experience, each from 0 to 100, plus an overall rating.
- **Card tiers:** Icon (90+), Gold (75–89), Silver (65–74) and Bronze (0–64).
- **Role, title and badges:** your role comes from the languages you use, your title from your strongest stat.
- **A scouting report:** activity over the last year, teamwork, consistency and impact, compared with developers in the same role, and a note on what would raise your rating.
- **A leaderboard:** filter by role, country, language and tier; follow weekly rank changes and six-month trends.
- **Duels and friend leagues:** put two developers side by side, or rank your team in a friend league.
- **A yearly recap:** your year on GitHub as a short story with shareable pictures.

Ratings come from simple, published formulas, not AI. They measure visible GitHub activity, not how good a developer is. See [how ratings work](https://gitscout.io/rating).

[![Hundreds of GitHub avatars around the words "Thank you, scouts."](.github/assets/gitscout-scouts.webp)](https://gitscout.io)

Every face above turned their GitHub into a card. [Make yours](https://gitscout.io) and see where you rank. If you like Gitscout, [star the repo](https://github.com/omergulcicek/gitscout).

## Contributing

The site runs on sample data out of the box: no database, token or account needed.

```bash
pnpm install
pnpm dev
```

Built with TanStack Start, React 19, Tailwind CSS 4 and Supabase. See [CONTRIBUTING.md](CONTRIBUTING.md) for sample pages and checks.

If Gitscout is useful to you, a star on this repo helps other developers find it.

## Privacy

Everything comes from GitHub's public API. Private repos are never read and no contact details are stored. Anyone can add any username; if you'd rather not be listed, [open an issue](https://github.com/omergulcicek/gitscout/issues/new) and your card will be removed.

## Top 100

The 100 highest-rated developers on Gitscout, refreshed every day from [the leaderboard](https://gitscout.io/leaderboard). ACT: Activity, IMP: Impact, COM: Community, REP: Reputation, CON: Consistency, EXP: Experience.

<!-- LEADERBOARD:START -->

<!-- prettier-ignore-start -->

| # | Developer | | OVR | Tier | Role | ACT | IMP | COM | REP | CON | EXP |
|--:|:--|:-:|--:|:--|:--|--:|--:|--:|--:|--:|--:|
| 1 | <img src="https://avatars.githubusercontent.com/u/170270?u=34acd557a042ac478d273a4621570cadb6b0bd89&v=4&s=40" width="20" height="20" alt="" /> [sindresorhus](https://gitscout.io/u/sindresorhus) | 🇳🇴 | **95** | Icon | Frontend | 92 | 99 | 93 | 95 | 93 | 97 |
| 2 | <img src="https://avatars.githubusercontent.com/u/1500684?u=2da020a41a4146447b4d101d566fbbdb4ad1c1c4&v=4&s=40" width="20" height="20" alt="" /> [kentcdodds](https://gitscout.io/u/kentcdodds) | 🇺🇸 | **95** | Icon | Frontend | 99 | 90 | 89 | 98 | 96 | 96 |
| 3 | <img src="https://avatars.githubusercontent.com/u/66577?v=4&s=40" width="20" height="20" alt="" /> [JakeWharton](https://gitscout.io/u/JakeWharton) | 🇺🇸 | **95** | Icon | Mobile | 93 | 94 | 92 | 98 | 92 | 97 |
| 4 | <img src="https://avatars.githubusercontent.com/u/1299?u=a7c8c7406e5805a546027066d5a5e2aa45ad431d&v=4&s=40" width="20" height="20" alt="" /> [mitchellh](https://gitscout.io/u/mitchellh) | 🇺🇸 | **95** | Icon | Backend | 98 | 91 | 88 | 95 | 99 | 98 |
| 5 | <img src="https://avatars.githubusercontent.com/u/47313?u=7ba05204271a726f8642ac15864e2f361b5c0198&v=4&s=40" width="20" height="20" alt="" /> [fabpot](https://gitscout.io/u/fabpot) | 🇫🇷 | **94** | Icon | Backend | 99 | 88 | 86 | 99 | 99 | 99 |
| 6 | <img src="https://avatars.githubusercontent.com/u/45416?u=37d9e6e1ec50898b8c0b4005613538db1f7a4167&v=4&s=40" width="20" height="20" alt="" /> [obra](https://gitscout.io/u/obra) | 🇺🇸 | **94** | Icon | Frontend | 99 | 97 | 85 | 92 | 98 | 96 |
| 7 | <img src="https://avatars.githubusercontent.com/u/52195?v=4&s=40" width="20" height="20" alt="" /> [mcollina](https://gitscout.io/u/mcollina) | 🇮🇹 | **94** | Icon | Frontend | 96 | 90 | 85 | 99 | 99 | 97 |
| 8 | <img src="https://avatars.githubusercontent.com/u/7396?v=4&s=40" width="20" height="20" alt="" /> [mitsuhiko](https://gitscout.io/u/mitsuhiko) | 🇦🇹 | **94** | Icon | Systems | 98 | 89 | 88 | 94 | 99 | 96 |
| 9 | <img src="https://avatars.githubusercontent.com/u/58493?u=95a4fccef3d341039661c427695691a664e333ba&v=4&s=40" width="20" height="20" alt="" /> [steipete](https://gitscout.io/u/steipete) | 🇺🇸 | **93** | Icon | Mobile | 99 | 92 | 91 | 93 | 90 | 92 |
| 10 | <img src="https://avatars.githubusercontent.com/u/463230?u=a7c580187c1225b8fa90ee610dd921d1397e1c97&v=4&s=40" width="20" height="20" alt="" /> [taylorotwell](https://gitscout.io/u/taylorotwell) | 🇺🇸 | **93** | Icon | Backend | 98 | 93 | 89 | 89 | 93 | 99 |
| 11 | <img src="https://avatars.githubusercontent.com/u/2621?u=6deb06d9916328265486504f364c80ec2d969f2c&v=4&s=40" width="20" height="20" alt="" /> [bradfitz](https://gitscout.io/u/bradfitz) | 🇺🇸 | **93** | Icon | Backend | 96 | 89 | 86 | 96 | 96 | 98 |
| 12 | <img src="https://avatars.githubusercontent.com/u/45469?u=6ab74b3b934f9659a90b588062c2c4328e40c6be&v=4&s=40" width="20" height="20" alt="" /> [ljharb](https://gitscout.io/u/ljharb) | 🇺🇸 | **93** | Icon | Frontend | 93 | 92 | 84 | 96 | 98 | 98 |
| 13 | <img src="https://avatars.githubusercontent.com/u/9582?u=c00cf4c84840538f31a3a8a46fec9dcc7b0ff132&v=4&s=40" width="20" height="20" alt="" /> [josevalim](https://gitscout.io/u/josevalim) | 🇧🇷 | **93** | Icon | Backend | 94 | 88 | 87 | 98 | 96 | 97 |
| 14 | <img src="https://avatars.githubusercontent.com/u/3797675?u=994ad74f368b53597fc3039c358c67fc140834ef&v=4&s=40" width="20" height="20" alt="" /> [stefanprodan](https://gitscout.io/u/stefanprodan) | 🇷🇴 | **93** | Icon | Backend | 97 | 89 | 84 | 99 | 94 | 95 |
| 15 | <img src="https://avatars.githubusercontent.com/u/1951866?v=4&s=40" width="20" height="20" alt="" /> [crazy-max](https://gitscout.io/u/crazy-max) | 🇫🇷 | **93** | Icon | DevOps | 99 | 89 | 80 | 99 | 94 | 97 |
| 16 | <img src="https://avatars.githubusercontent.com/u/245435?u=016c628e1a5b95034b2b1af297827b7f545809bc&v=4&s=40" width="20" height="20" alt="" /> [caarlos0](https://gitscout.io/u/caarlos0) | 🇧🇷 | **93** | Icon | Backend | 97 | 88 | 82 | 97 | 99 | 98 |
| 17 | <img src="https://avatars.githubusercontent.com/u/1315101?u=0072fd0322e6b282bba91092eb379f985377a1f0&v=4&s=40" width="20" height="20" alt="" /> [yangshun](https://gitscout.io/u/yangshun) | 🇸🇬 | **93** | Icon | Frontend | 95 | 95 | 86 | 91 | 96 | 94 |
| 18 | <img src="https://avatars.githubusercontent.com/u/526301?u=0e496f56d7e1c7798e77a1f59a6f54b94cc38d69&v=4&s=40" width="20" height="20" alt="" /> [yegor256](https://gitscout.io/u/yegor256) | 🇨🇳 | **93** | Icon | Backend | 99 | 86 | 83 | 97 | 99 | 98 |
| 19 | <img src="https://avatars.githubusercontent.com/u/82342?v=4&s=40" width="20" height="20" alt="" /> [ripienaar](https://gitscout.io/u/ripienaar) | 🇲🇹 | **92** | Icon | Backend | 94 | 94 | 82 | 96 | 95 | 97 |
| 20 | <img src="https://avatars.githubusercontent.com/u/4921183?u=93c523908528108bd544b43ab2c50509725c7b87&v=4&s=40" width="20" height="20" alt="" /> [nilbuild](https://gitscout.io/u/nilbuild) | 🇬🇧 | **92** | Icon | Frontend | 99 | 98 | 90 | 82 | 96 | 94 |
| 21 | <img src="https://avatars.githubusercontent.com/u/1206493?u=14e88bb74a6088c623eb014da9dabb36d6723584&v=4&s=40" width="20" height="20" alt="" /> [yetone](https://gitscout.io/u/yetone) | 🇨🇳 | **92** | Icon | Frontend | 98 | 91 | 85 | 92 | 97 | 93 |
| 22 | <img src="https://avatars.githubusercontent.com/u/31996?u=867314ee32416a56c62d7b0715d31d7b0ccd8e62&v=4&s=40" width="20" height="20" alt="" /> [avelino](https://gitscout.io/u/avelino) | 🇧🇷 | **92** | Icon | Backend | 94 | 94 | 83 | 91 | 98 | 95 |
| 23 | <img src="https://avatars.githubusercontent.com/u/1472352?u=72f261973db954faf4a64987ee3f7e7baf423ded&v=4&s=40" width="20" height="20" alt="" /> [overtrue](https://gitscout.io/u/overtrue) | 🇨🇳 | **92** | Icon | Backend | 98 | 90 | 84 | 95 | 97 | 92 |
| 24 | <img src="https://avatars.githubusercontent.com/u/26833433?u=2a8c000f3da029c8060ede914129ff95e4990cda&v=4&s=40" width="20" height="20" alt="" /> [glenn-jocher](https://gitscout.io/u/glenn-jocher) | 🇺🇸 | **92** | Icon | Backend | 99 | 92 | 82 | 95 | 98 | 89 |
| 25 | <img src="https://avatars.githubusercontent.com/u/2946214?u=89c7aab4244b6f10f1962d96cc4abaadb822471d&v=4&s=40" width="20" height="20" alt="" /> [unknwon](https://gitscout.io/u/unknwon) |  | **92** | Icon | Backend | 90 | 93 | 86 | 98 | 90 | 95 |

<details><summary>Show #26–100</summary>

| # | Developer | | OVR | Tier | Role | ACT | IMP | COM | REP | CON | EXP |
|--:|:--|:-:|--:|:--|:--|--:|--:|--:|--:|--:|--:|
| 26 | <img src="https://avatars.githubusercontent.com/u/1927579?u=b6d238d794dfb5ad32ec207f08bc72fb62de8258&v=4&s=40" width="20" height="20" alt="" /> [zkochan](https://gitscout.io/u/zkochan) | 🇭🇺 | **92** | Icon | Frontend | 99 | 88 | 79 | 97 | 97 | 95 |
| 27 | <img src="https://avatars.githubusercontent.com/u/39191?u=6371e7d88f56f9fc4cf519a7ff4b1eb91dca2f17&v=4&s=40" width="20" height="20" alt="" /> [paulirish](https://gitscout.io/u/paulirish) | 🇺🇸 | **92** | Icon | Frontend | 92 | 90 | 89 | 94 | 91 | 94 |
| 28 | <img src="https://avatars.githubusercontent.com/u/11247099?u=5c092d3773a443e480a294f2b67aa39395982f46&v=4&s=40" width="20" height="20" alt="" /> [antfu](https://gitscout.io/u/antfu) | 🇨🇳 | **92** | Icon | Frontend | 91 | 92 | 90 | 96 | 88 | 91 |
| 29 | <img src="https://avatars.githubusercontent.com/u/64996?v=4&s=40" width="20" height="20" alt="" /> [alexcrichton](https://gitscout.io/u/alexcrichton) | 🇺🇸 | **92** | Icon | Systems | 97 | 87 | 83 | 98 | 89 | 99 |
| 30 | <img src="https://avatars.githubusercontent.com/u/1162160?v=4&s=40" width="20" height="20" alt="" /> [Rich-Harris](https://gitscout.io/u/Rich-Harris) | 🇬🇧 | **92** | Icon | Frontend | 90 | 91 | 87 | 97 | 88 | 97 |
| 31 | <img src="https://avatars.githubusercontent.com/u/5158436?u=3609b2822870b982f2b93c432569ee017e970148&v=4&s=40" width="20" height="20" alt="" /> [pi0](https://gitscout.io/u/pi0) | 🇳🇱 | **92** | Icon | Frontend | 97 | 88 | 83 | 97 | 92 | 95 |
| 32 | <img src="https://avatars.githubusercontent.com/u/1365881?v=4&s=40" width="20" height="20" alt="" /> [sokra](https://gitscout.io/u/sokra) | 🇩🇪 | **92** | Icon | Frontend | 95 | 87 | 85 | 97 | 90 | 97 |
| 33 | <img src="https://avatars.githubusercontent.com/u/24237865?u=fe63f4b9aa756a59c12de9e44245995f3ac25dad&v=4&s=40" width="20" height="20" alt="" /> [skydoves](https://gitscout.io/u/skydoves) | 🇰🇷 | **92** | Icon | Mobile | 97 | 90 | 86 | 92 | 96 | 90 |
| 34 | <img src="https://avatars.githubusercontent.com/u/11153873?u=568c08de254b942a8ec466fcba17f2a02cb68802&v=4&s=40" width="20" height="20" alt="" /> [code-yeongyu](https://gitscout.io/u/code-yeongyu) | 🇰🇷 | **91** | Icon | Frontend | 99 | 94 | 82 | 91 | 98 | 88 |
| 35 | <img src="https://avatars.githubusercontent.com/u/49038?u=ffa55aa2577e724ad5bc088b8663a7e886f986a0&v=4&s=40" width="20" height="20" alt="" /> [orta](https://gitscout.io/u/orta) | 🇮🇪 | **91** | Icon | Frontend | 96 | 86 | 83 | 96 | 96 | 98 |
| 36 | <img src="https://avatars.githubusercontent.com/u/2741?u=cf26c70bb0d6aa9c644f40d257e8757b7fe00a50&v=4&s=40" width="20" height="20" alt="" /> [dhh](https://gitscout.io/u/dhh) | 🇩🇰 | **91** | Icon | Systems | 98 | 89 | 89 | 90 | 93 | 92 |
| 37 | <img src="https://avatars.githubusercontent.com/u/709451?u=c72c2dd8b0368dc63bf2278e0f4f2ff290449cfb&v=4&s=40" width="20" height="20" alt="" /> [Jarred-Sumner](https://gitscout.io/u/Jarred-Sumner) | 🇺🇸 | **91** | Icon | Frontend | 94 | 89 | 84 | 94 | 94 | 97 |
| 38 | <img src="https://avatars.githubusercontent.com/u/1445228?u=29296df39da3212024069f9c12655eb112ccdacc&v=4&s=40" width="20" height="20" alt="" /> [jessfraz](https://gitscout.io/u/jessfraz) | 🇺🇸 | **91** | Icon | Backend | 96 | 88 | 86 | 94 | 90 | 96 |
| 39 | <img src="https://avatars.githubusercontent.com/u/28293365?u=0d66fa0a2c0a4ec5201818081308c14a43b72fe5&v=4&s=40" width="20" height="20" alt="" /> [mattpocock](https://gitscout.io/u/mattpocock) | 🇬🇧 | **91** | Icon | Frontend | 96 | 97 | 91 | 86 | 90 | 89 |
| 40 | <img src="https://avatars.githubusercontent.com/u/483853?u=275b688424e090a2da0787d8ef08b6ac3e85747f&v=4&s=40" width="20" height="20" alt="" /> [freekmurze](https://gitscout.io/u/freekmurze) | 🇧🇪 | **91** | Icon | Backend | 97 | 89 | 83 | 94 | 93 | 96 |
| 41 | <img src="https://avatars.githubusercontent.com/u/1326112?u=cb5d06e73a9e1998141b1641aa88e443c6717651&v=4&s=40" width="20" height="20" alt="" /> [tiangolo](https://gitscout.io/u/tiangolo) | 🇨🇴 | **91** | Icon | Backend | 93 | 91 | 89 | 93 | 89 | 93 |
| 42 | <img src="https://avatars.githubusercontent.com/u/105127?u=9dbda1907e83e069f6f1ee68b77111f784fae663&v=4&s=40" width="20" height="20" alt="" /> [developit](https://gitscout.io/u/developit) | 🇨🇦 | **91** | Icon | Frontend | 95 | 90 | 86 | 92 | 93 | 93 |
| 43 | <img src="https://avatars.githubusercontent.com/u/9599?u=b14820695cc6ae03f8a831990697bc040596c0f4&v=4&s=40" width="20" height="20" alt="" /> [simonw](https://gitscout.io/u/simonw) | 🇬🇧 | **91** | Icon | Backend | 97 | 90 | 87 | 86 | 95 | 98 |
| 44 | <img src="https://avatars.githubusercontent.com/u/29931815?u=2d5d37e8b4bc2794d3c75b9a5b95249a9e9b9c4f&v=4&s=40" width="20" height="20" alt="" /> [kdy1](https://gitscout.io/u/kdy1) | 🇰🇷 | **91** | Icon | Systems | 99 | 86 | 82 | 98 | 98 | 89 |
| 45 | <img src="https://avatars.githubusercontent.com/u/1561955?u=477b20a15a2e2361e07e5e414a560e6bff35e811&v=4&s=40" width="20" height="20" alt="" /> [midudev](https://gitscout.io/u/midudev) | 🇪🇸 | **91** | Icon | Frontend | 94 | 91 | 90 | 90 | 93 | 90 |
| 46 | <img src="https://avatars.githubusercontent.com/u/6634592?u=f7a1038535fa196b4d85d0ba324f3e379738d45c&v=4&s=40" width="20" height="20" alt="" /> [MarshallOfSound](https://gitscout.io/u/MarshallOfSound) | 🇨🇦 | **91** | Icon | Frontend | 98 | 89 | 78 | 98 | 95 | 92 |
| 47 | <img src="https://avatars.githubusercontent.com/u/58962?u=f74770068bec23da4300f016f283208040dabfaa&v=4&s=40" width="20" height="20" alt="" /> [mxcl](https://gitscout.io/u/mxcl) | 🇺🇸 | **91** | Icon | Mobile | 99 | 87 | 84 | 90 | 96 | 96 |
| 48 | <img src="https://avatars.githubusercontent.com/u/19343?u=8bd2a73e1912dbfac2a3f3968839fc6a473906c4&v=4&s=40" width="20" height="20" alt="" /> [ai](https://gitscout.io/u/ai) | 🇪🇸 | **91** | Icon | Frontend | 93 | 92 | 85 | 89 | 94 | 98 |
| 49 | <img src="https://avatars.githubusercontent.com/u/216080?v=4&s=40" width="20" height="20" alt="" /> [nikic](https://gitscout.io/u/nikic) | 🇩🇪 | **91** | Icon | Backend | 91 | 88 | 83 | 98 | 94 | 96 |
| 50 | <img src="https://avatars.githubusercontent.com/u/1024025?v=4&s=40" width="20" height="20" alt="" /> [torvalds](https://gitscout.io/u/torvalds) | 🇫🇮 | **91** | Icon | Systems | 91 | 97 | 99 | 76 | 96 | 96 |
| 51 | <img src="https://avatars.githubusercontent.com/u/8855632?u=4a3d7c7d18ec5ead905d12f9ba8401f1de495d8b&v=4&s=40" width="20" height="20" alt="" /> [felangel](https://gitscout.io/u/felangel) | 🇺🇸 | **91** | Icon | Mobile | 95 | 88 | 85 | 97 | 93 | 92 |
| 52 | <img src="https://avatars.githubusercontent.com/u/472311?u=3d7d46bf34e32449b1439178ae7652cf06d130f1&v=4&s=40" width="20" height="20" alt="" /> [phodal](https://gitscout.io/u/phodal) | 🇨🇳 | **91** | Icon | Frontend | 99 | 92 | 87 | 80 | 99 | 97 |
| 53 | <img src="https://avatars.githubusercontent.com/u/924196?u=be337afc6dbd171ad87c51aa87cf0cbe3ea3a0d1&v=4&s=40" width="20" height="20" alt="" /> [TomasVotruba](https://gitscout.io/u/TomasVotruba) | 🇨🇿 | **91** | Icon | Backend | 96 | 87 | 77 | 96 | 99 | 98 |
| 54 | <img src="https://avatars.githubusercontent.com/u/13212227?u=e4ca40c1aa41990f72475bebee84c860b631a30c&v=4&s=40" width="20" height="20" alt="" /> [hahwul](https://gitscout.io/u/hahwul) | 🇰🇷 | **91** | Icon | Backend | 99 | 88 | 80 | 94 | 99 | 91 |
| 55 | <img src="https://avatars.githubusercontent.com/u/110953?u=c2d209162150834a5e95b533eded1c4fcad72c88&v=4&s=40" width="20" height="20" alt="" /> [addyosmani](https://gitscout.io/u/addyosmani) | 🇮🇪 | **91** | Icon | Frontend | 89 | 94 | 91 | 89 | 89 | 94 |
| 56 | <img src="https://avatars.githubusercontent.com/u/652070?u=25dca0371a54b997c61ed58fcdd2398d4958d1f3&v=4&s=40" width="20" height="20" alt="" /> [vinta](https://gitscout.io/u/vinta) | 🇹🇼 | **91** | Icon | Backend | 97 | 97 | 85 | 83 | 92 | 96 |
| 57 | <img src="https://avatars.githubusercontent.com/u/1148717?u=1ad444882def5ad4bd70cdb8f5da252bb6d03e39&v=4&s=40" width="20" height="20" alt="" /> [emilk](https://gitscout.io/u/emilk) | 🇸🇪 | **91** | Icon | Systems | 95 | 89 | 84 | 95 | 89 | 94 |
| 58 | <img src="https://avatars.githubusercontent.com/u/1991296?u=28314d364d7c28f8ec232fadb767970d3ad74e7b&v=4&s=40" width="20" height="20" alt="" /> [ggerganov](https://gitscout.io/u/ggerganov) | 🇧🇬 | **91** | Icon | Systems | 93 | 91 | 87 | 95 | 93 | 87 |
| 59 | <img src="https://avatars.githubusercontent.com/u/57224?u=2ab77030d95d614776e39106fbd6e5285793f082&v=4&s=40" width="20" height="20" alt="" /> [dunglas](https://gitscout.io/u/dunglas) | 🇫🇷 | **91** | Icon | Backend | 94 | 88 | 82 | 97 | 89 | 97 |
| 60 | <img src="https://avatars.githubusercontent.com/u/3335181?u=79e7093da4924234f9ed48e1924694397909f73d&v=4&s=40" width="20" height="20" alt="" /> [JoshuaKGoldberg](https://gitscout.io/u/JoshuaKGoldberg) | 🇺🇸 | **91** | Icon | Frontend | 95 | 87 | 80 | 98 | 94 | 96 |
| 61 | <img src="https://avatars.githubusercontent.com/u/13602871?u=15d2d07e2a911cec20bfebca987349a61d3861ec&v=4&s=40" width="20" height="20" alt="" /> [bartlomieju](https://gitscout.io/u/bartlomieju) | 🇵🇱 | **91** | Icon | Frontend | 97 | 90 | 76 | 99 | 94 | 89 |
| 62 | <img src="https://avatars.githubusercontent.com/u/439929?u=88483145a53c3d594ab68146c1a8bdecc3bcd1d3&v=4&s=40" width="20" height="20" alt="" /> [jasnell](https://gitscout.io/u/jasnell) | 🇺🇸 | **91** | Icon | Frontend | 94 | 87 | 78 | 98 | 95 | 96 |
| 63 | <img src="https://avatars.githubusercontent.com/u/1019875?u=34477b070af505986e26066dfa6a5d2d64f319b6&v=4&s=40" width="20" height="20" alt="" /> [onevcat](https://gitscout.io/u/onevcat) | 🇨🇳 | **91** | Icon | Mobile | 98 | 90 | 87 | 84 | 99 | 95 |
| 64 | <img src="https://avatars.githubusercontent.com/u/1680273?u=4471b74deb9973096418a93960c664c5ea3bd159&v=4&s=40" width="20" height="20" alt="" /> [jaywcjlove](https://gitscout.io/u/jaywcjlove) | 🇨🇳 | **90** | Icon | Mobile | 97 | 95 | 85 | 81 | 99 | 95 |
| 65 | <img src="https://avatars.githubusercontent.com/u/195327?u=c0f88e376380f7a811559aa54d5096a66f6d3488&v=4&s=40" width="20" height="20" alt="" /> [frenck](https://gitscout.io/u/frenck) | 🇳🇱 | **90** | Icon | Backend | 97 | 86 | 82 | 99 | 90 | 91 |
| 66 | <img src="https://avatars.githubusercontent.com/u/14009?v=4&s=40" width="20" height="20" alt="" /> [buger](https://gitscout.io/u/buger) | 🇷🇺 | **90** | Icon | Full Stack | 99 | 85 | 81 | 93 | 96 | 96 |
| 67 | <img src="https://avatars.githubusercontent.com/u/7171?u=5616ab442b740916bb53748d0cfeb1345d2ffa99&v=4&s=40" width="20" height="20" alt="" /> [davecheney](https://gitscout.io/u/davecheney) | 🇦🇺 | **90** | Icon | Backend | 96 | 87 | 84 | 93 | 91 | 96 |
| 68 | <img src="https://avatars.githubusercontent.com/u/19658?u=f4b4e7ec8ee32f3043d4d57aca50514113ed2328&v=4&s=40" width="20" height="20" alt="" /> [seratch](https://gitscout.io/u/seratch) | 🇯🇵 | **90** | Icon | Full Stack | 95 | 88 | 77 | 96 | 92 | 96 |
| 69 | <img src="https://avatars.githubusercontent.com/u/80?u=4ff4682090dc9fcf1d87db3d7c2ac640e651a7b0&v=4&s=40" width="20" height="20" alt="" /> [ry](https://gitscout.io/u/ry) | 🇺🇸 | **90** | Icon | Frontend | 91 | 85 | 89 | 95 | 90 | 95 |
| 70 | <img src="https://avatars.githubusercontent.com/u/507615?u=63a8ef8e8876c4c1fad07a7737684f5281fedaaa&v=4&s=40" width="20" height="20" alt="" /> [afc163](https://gitscout.io/u/afc163) | 🇨🇳 | **90** | Icon | Frontend | 87 | 92 | 84 | 98 | 86 | 96 |
| 71 | <img src="https://avatars.githubusercontent.com/u/266302?u=7b1d8d84bfbaf6cf8b340896f3cea02da2669c46&v=4&s=40" width="20" height="20" alt="" /> [gregberge](https://gitscout.io/u/gregberge) | 🇫🇷 | **90** | Icon | Frontend | 95 | 88 | 78 | 94 | 92 | 97 |
| 72 | <img src="https://avatars.githubusercontent.com/u/1439229?u=70a86f7c14e757bb30f76604ac01c1811bb7b655&v=4&s=40" width="20" height="20" alt="" /> [d4rken](https://gitscout.io/u/d4rken) | 🇩🇪 | **90** | Icon | Mobile | 99 | 86 | 79 | 93 | 93 | 96 |
| 73 | <img src="https://avatars.githubusercontent.com/u/177011?u=3993f58d9d45601d48a85a755c1c89548bf44c16&v=4&s=40" width="20" height="20" alt="" /> [bagder](https://gitscout.io/u/bagder) | 🇸🇪 | **90** | Icon | Systems | 93 | 89 | 84 | 90 | 92 | 98 |
| 74 | <img src="https://avatars.githubusercontent.com/u/1940490?u=42777c8876d7b6591798df666a82057394b8b0c8&v=4&s=40" width="20" height="20" alt="" /> [dtolnay](https://gitscout.io/u/dtolnay) | 🇺🇸 | **90** | Icon | Systems | 89 | 91 | 85 | 96 | 88 | 93 |
| 75 | <img src="https://avatars.githubusercontent.com/u/21979?u=9353278078a17753c2e33ffd4d03f063fb705e25&v=4&s=40" width="20" height="20" alt="" /> [appleboy](https://gitscout.io/u/appleboy) | 🇹🇼 | **90** | Icon | Backend | 89 | 90 | 84 | 96 | 87 | 96 |
| 76 | <img src="https://avatars.githubusercontent.com/u/1430279?u=5b16e197d8c49292aa04bae727e688dccce9674e&v=4&s=40" width="20" height="20" alt="" /> [Boshen](https://gitscout.io/u/Boshen) | 🇸🇬 | **90** | Icon | Systems | 97 | 85 | 79 | 95 | 98 | 94 |
| 77 | <img src="https://avatars.githubusercontent.com/u/98681?u=06189d8e78eb46bb608df3f705c229c5d43d797c&v=4&s=40" width="20" height="20" alt="" /> [mdo](https://gitscout.io/u/mdo) | 🇺🇸 | **90** | Icon | Frontend | 86 | 94 | 88 | 92 | 87 | 97 |
| 78 | <img src="https://avatars.githubusercontent.com/u/782127?u=3d3044306ffcbf98dbe5f9c1faaf589b8bb56b1a&v=4&s=40" width="20" height="20" alt="" /> [ardalis](https://gitscout.io/u/ardalis) |  | **90** | Icon | Backend | 96 | 89 | 85 | 89 | 89 | 94 |
| 79 | <img src="https://avatars.githubusercontent.com/u/24392180?u=a03c0e87143d1858ca987adb07e72a521634395c&v=4&s=40" width="20" height="20" alt="" /> [orhun](https://gitscout.io/u/orhun) | 🇹🇷 | **90** | Icon | Systems | 92 | 88 | 83 | 95 | 99 | 89 |
| 80 | <img src="https://avatars.githubusercontent.com/u/74385?u=3ff62084d6407dcd8ad75af2a73d9f0b60bfc368&v=4&s=40" width="20" height="20" alt="" /> [rstacruz](https://gitscout.io/u/rstacruz) | 🇦🇺 | **90** | Icon | Frontend | 93 | 91 | 83 | 86 | 95 | 98 |
| 81 | <img src="https://avatars.githubusercontent.com/u/14026360?u=bb1800434d606af42ffc638e662b14ff21b92c99&v=4&s=40" width="20" height="20" alt="" /> [himself65](https://gitscout.io/u/himself65) | 🇨🇦 | **90** | Icon | Frontend | 98 | 85 | 83 | 97 | 94 | 88 |
| 82 | <img src="https://avatars.githubusercontent.com/u/124599?u=af69b5608ec2a165471a2fd310d94c1bea60aebe&v=4&s=40" width="20" height="20" alt="" /> [shadcn](https://gitscout.io/u/shadcn) |  | **90** | Icon | Frontend | 89 | 92 | 87 | 91 | 88 | 92 |
| 83 | <img src="https://avatars.githubusercontent.com/u/7336481?u=14dbdb843fd21723a06ceabab344b11807cd66d3&v=4&s=40" width="20" height="20" alt="" /> [jxom](https://gitscout.io/u/jxom) | 🇦🇺 | **90** | Icon | Frontend | 99 | 86 | 75 | 95 | 96 | 93 |
| 84 | <img src="https://avatars.githubusercontent.com/u/28986134?u=c4b63cf70281d6e148cd852319627f5dfab632b9&v=4&s=40" width="20" height="20" alt="" /> [steven-tey](https://gitscout.io/u/steven-tey) | 🇲🇾 | **90** | Icon | Frontend | 96 | 89 | 83 | 92 | 96 | 87 |
| 85 | <img src="https://avatars.githubusercontent.com/u/1935246?u=440932d4aed022e31a2140e1825c0167b7a12357&v=4&s=40" width="20" height="20" alt="" /> [anonrig](https://gitscout.io/u/anonrig) | 🇹🇷 | **90** | Icon | Frontend | 97 | 83 | 79 | 96 | 97 | 93 |
| 86 | <img src="https://avatars.githubusercontent.com/u/1567498?u=a875e85833029c2f41f65235676aa39358e876d7&v=4&s=40" width="20" height="20" alt="" /> [schickling](https://gitscout.io/u/schickling) | 🇩🇪 | **90** | Icon | Frontend | 98 | 87 | 79 | 90 | 97 | 94 |
| 87 | <img src="https://avatars.githubusercontent.com/u/499550?u=dd9a9ba40daf29be7c310f7075e74251609b03f3&v=4&s=40" width="20" height="20" alt="" /> [yyx990803](https://gitscout.io/u/yyx990803) | 🇨🇳 | **90** | Icon | Frontend | 88 | 86 | 94 | 86 | 97 | 97 |
| 88 | <img src="https://avatars.githubusercontent.com/u/1094080?u=4bc169bcb7755f1df0b216af3f1f26911b1e4bfc&v=4&s=40" width="20" height="20" alt="" /> [rtfeldman](https://gitscout.io/u/rtfeldman) | 🇺🇸 | **90** | Icon | Frontend | 92 | 87 | 80 | 96 | 96 | 92 |
| 89 | <img src="https://avatars.githubusercontent.com/u/4303?u=40f895568f8d01c8df41a7cc2cbf1975cded1df4&v=4&s=40" width="20" height="20" alt="" /> [jdalton](https://gitscout.io/u/jdalton) | 🇺🇸 | **90** | Icon | Frontend | 99 | 78 | 83 | 93 | 98 | 98 |
| 90 | <img src="https://avatars.githubusercontent.com/u/857609?v=4&s=40" width="20" height="20" alt="" /> [adamchainz](https://gitscout.io/u/adamchainz) | 🇵🇹 | **90** | Icon | Backend | 92 | 87 | 81 | 94 | 94 | 95 |
| 91 | <img src="https://avatars.githubusercontent.com/u/108653?u=6d8a8e8d28f8512933d729d7503ae3e622d59c64&v=4&s=40" width="20" height="20" alt="" /> [lucidrains](https://gitscout.io/u/lucidrains) | 🇺🇸 | **90** | Icon | Data | 92 | 94 | 91 | 81 | 97 | 90 |
| 92 | <img src="https://avatars.githubusercontent.com/u/1909539?u=92b43968b7ba8d33483aaee60f5d9356d90f4690&v=4&s=40" width="20" height="20" alt="" /> [chenglou](https://gitscout.io/u/chenglou) | 🇺🇸 | **90** | Icon | Frontend | 93 | 91 | 85 | 88 | 91 | 93 |
| 93 | <img src="https://avatars.githubusercontent.com/u/51714798?u=8fcd957c9117bc5841de71b0de4fa87c151fb55a&v=4&s=40" width="20" height="20" alt="" /> [juliusmarminge](https://gitscout.io/u/juliusmarminge) | 🇸🇪 | **90** | Icon | Frontend | 96 | 89 | 82 | 96 | 93 | 85 |
| 94 | <img src="https://avatars.githubusercontent.com/u/554369?u=1c943ad52c5b7eb8b04a217c69c1f43eeb7c915c&v=4&s=40" width="20" height="20" alt="" /> [willmcgugan](https://gitscout.io/u/willmcgugan) | 🇬🇧 | **90** | Icon | Backend | 91 | 91 | 82 | 91 | 93 | 92 |
| 95 | <img src="https://avatars.githubusercontent.com/u/438920?v=4&s=40" width="20" height="20" alt="" /> [fatih](https://gitscout.io/u/fatih) | 🇹🇷 | **90** | Icon | Backend | 93 | 89 | 85 | 89 | 90 | 95 |
| 96 | <img src="https://avatars.githubusercontent.com/u/8784712?u=c9a8fee657b629ea1b9a09df4c958f0ed8fac9b1&v=4&s=40" width="20" height="20" alt="" /> [egoist](https://gitscout.io/u/egoist) | 🇨🇳 | **90** | Icon | Frontend | 94 | 91 | 86 | 86 | 91 | 92 |
| 97 | <img src="https://avatars.githubusercontent.com/u/9664363?u=46ba6d5fbd29729df2950b845c9ca2cd085a1c2b&v=4&s=40" width="20" height="20" alt="" /> [EvanBacon](https://gitscout.io/u/EvanBacon) | 🇺🇸 | **90** | Icon | Frontend | 93 | 87 | 83 | 95 | 92 | 90 |
| 98 | <img src="https://avatars.githubusercontent.com/u/810438?u=9a342ce34340637775698b6391d1c77f1a911f5b&v=4&s=40" width="20" height="20" alt="" /> [gaearon](https://gitscout.io/u/gaearon) | 🇷🇺 | **90** | Icon | Frontend | 82 | 91 | 93 | 97 | 79 | 98 |
| 99 | <img src="https://avatars.githubusercontent.com/u/16256802?u=9622ad4c25aa0a0bfc6dfac3db6bd0d7732c0f1e&v=4&s=40" width="20" height="20" alt="" /> [hiyouga](https://gitscout.io/u/hiyouga) | 🇨🇳 | **90** | Icon | Backend | 93 | 92 | 84 | 92 | 89 | 88 |
| 100 | <img src="https://avatars.githubusercontent.com/u/108380?u=767dd811588feea1f93f65fb1fad44a754f70315&v=4&s=40" width="20" height="20" alt="" /> [rakyll](https://gitscout.io/u/rakyll) | 🇹🇷 | **90** | Icon | Backend | 92 | 89 | 86 | 90 | 88 | 94 |

</details>

<!-- prettier-ignore-end -->

<!-- LEADERBOARD:END -->

## License

MIT. See [LICENSE](LICENSE).

---

Made by [Ömer Gülçiçek](https://github.com/omergulcicek). Built with [ViraStack](https://virastack.com/start).
