# Contributing to Gitscout

Thanks for helping! You don't need a database, a token or an account to run the project.

## Run it locally

You need Node.js 22 and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/omergulcicek/gitscout.git
cd gitscout
pnpm install
pnpm dev
```

Open <http://localhost:3000>. Without a `DATABASE_URL` the site shows five made-up players:

| Page             | Address                       |
| :--------------- | :---------------------------- |
| Icon card        | `/u/sample-icon`              |
| Gold card        | `/u/sample-gold`              |
| Silver card      | `/u/sample-silver`            |
| Bronze card      | `/u/sample-bronze`            |
| Verified account | `/u/sample-verified`          |
| Duel             | `/vs/sample-icon/sample-gold` |
| Friend league    | `/league/testteam22`          |

Sample data is read-only: adding cards, signing in, settings and creating leagues are off. Country and language pages stay locked because they need more players. To change the samples, edit `src/constants/sample-players.constants.ts`.

## Before you open a pull request

- For anything bigger than a small fix, open an issue or comment on one first.
- Keep the change small and follow the rules in [AGENTS.md](AGENTS.md).
- Write code, comments and commit messages in English. Commits follow [Conventional Commits](https://www.conventionalcommits.org), for example `fix: keep the header still`.
- Add every new text to both `src/messages/en.json` and `src/messages/tr.json`.
- Add screenshots when the change is visible.
- Run the checks:

```bash
pnpm lint:ci && pnpm typecheck && pnpm knip && pnpm test
```
