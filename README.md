# CORE Search


## Installation & Preview

The project requires [__Node.js__][node-download] and
[__NPM__][npm-install] package manager.


The header, footer and cookie bar come from `@oacore/core-ui`, which is
published to the GitHub npm registry only. Generate a GitHub token with the
`read:packages` permission [here][github-token], then copy `.npmrc.dist` to
`.npmrc` and put the token in place of `{GITHUB_TOKEN}` (`.npmrc` is ignored by
git; never commit the token).

```sh
cp .npmrc.dist .npmrc   # then replace {GITHUB_TOKEN} with your token
export API_KEY=<apikey_from_core>
npm install      # to install all dependencies
npm run dev      # to start simple development server
```

Open [localhost:3000](http://localhost:3000) to preview.

## Production deployment

For using on production you need to run these commands:

```sh
npm install        # to install all dependencies
npm run build      # to build all files for next server (stored in .next folder)
npm run start      # to start simple development server
```

Server starts listen on `0.0.0.0:3000`

[github-token]: https://github.com/settings/tokens
[node-download]: https://nodejs.org/en/download/
[npm-install]: https://www.npmjs.com/get-npm
