# superdream.app

The landing page is independent of the iOS build. Edit the HTML, CSS and JavaScript in
`public/`. To preview it with Node.js 22 and npm, run the following from `website/`.

```sh
npm ci --ignore-scripts
npm run build
python3 -m http.server 4783 --bind 127.0.0.1 --directory dist
```

Open [the local preview](http://127.0.0.1:4783/). The build copies the two Three.js
modules and their MIT license from the locked npm package. The official icon remains
subject to [the project trademark policy](../TRADEMARKS.md).

## Media and recovery

The production Worker serves the page, icon, poster and video together. The build
fetches `icon.png`, `forest.jpg` and `overworld.mp4` from the current deployment's
workers.dev address and checks their SHA-256 hashes before rebuilding `dist/`.
The poster is the first frame of the gameplay recording. Keep both out of Git
because they include third-party game artwork.

Keep a separate backup of these three files before replacing or retiring the Worker.
For recovery or a media update, put all three in a directory outside Git, update
the hashes in `build.mjs` for any changed files, and build with
`MEDIA_DIR=/absolute/path/to/media npm run build`. Deploy that build manually
before enabling builds that expect the new hashes. Never upload raw captures or
game data.

## Deployment

The [Website workflow](../.github/workflows/website.yml) deploys changes under
`website/` on `main` and supports manual runs from that branch. It uses the
`SUPERDREAM_SITE_TOKEN` Actions secret only for the Wrangler deploy step.
The token needs Individual Workers Editor for `superdream-site` only.
Keep the `superdream.app/*` route in the Cloudflare dashboard so deployments
do not need zone permissions. Keep workers.dev enabled for media retrieval.

For a manual recovery deployment, run `npx wrangler deploy` from this directory
after a successful build with the correct Cloudflare account selected.

Update the changed source entries in [the license inventory](../FILE_LICENSES.json)
and run `python3 -B tools/check_source.py` from the repository root before pushing.

## Install guide

The home page links to `/install`. Share `/install#windows`, `/install#mac` or
`/install#xcode` to select a method. The guide checks public GitHub releases
without credentials. It links the highest version with a matching uploaded IPA, including betas. A stable
release wins over its own beta. The build tests this ordering and excludes
graphics, drafts, mismatched filenames and incomplete uploads. If no IPA is public it offers the Xcode
route. If GitHub is unavailable, it links to Releases for manual selection.

Screenshots illustrate the installation steps. The Windows prerequisites and
example signing windows show [Sideloadly](https://sideloadly.io/) and the Code
menu shows [GitHub](https://github.com/achimala/superdream). Third-party
interfaces and marks belong to their respective owners. The library capture
comes from a clean iPhone simulator with no games, accounts or saves. These
screenshots are excluded from the website code's MIT grant.
