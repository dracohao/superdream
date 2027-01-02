# Ship an iPhone build

Use **Actions → iPhone release → Run workflow** for a rehearsal after the
workflow lands on the default branch. Select the branch to test. Download
the seven-day `iphone-release` artifact. Manual runs never create a release.
The workflow needs the same Xcode 27.2 runner as Source and no signing keys.

## Cut a release

1. Set `APP_VERSION` in `ios/Console/build.py` to the next three-part version.
   Refresh the inventory with `python3 -B tools/check_source.py --refresh`.
   Review and merge the change. Protect `app-v*` tags for maintainers.
2. Fetch main and tag the reviewed commit. For example, with version 0.1.0:

   ```sh
   git fetch origin main
   git tag -a app-v0.1.0 origin/main -m 'superdream 0.1.0'
   git push origin refs/tags/app-v0.1.0
   ```

   A tag like `app-v0.1.0-beta.1` creates a draft prerelease. Graphics tags
   never trigger this workflow. Betas share the stable marketing version.
   Install the final version manually if moving from a same-version beta.
3. Inspect the draft and add player-facing changes below the first line.
   Keep the exact minimum iOS comment and stay below 16 KiB for the updater.
   Verify the IPA and matching source against `SHA256SUMS`. Review redistribution
   terms, notices and rebuild materials before publishing.
4. On a test phone, sideload the previous version, import the Sunseed sample,
   save in game and export a backup. Install the candidate over it using the
   same signing identity. Verify the library, save and graphics after relaunch.
   Check Settings for the expected version and test a signature refresh.
5. Publish the draft manually. Keep betas marked as prereleases. Never move
   a published tag or overwrite its assets. For a failed upload inspect the
   existing draft before retrying. Ship fixes under a new version.

## Rehearse locally

In a clean worktree with the [build prerequisites](README.md#mac-with-xcode),
use a fresh output directory for each run.

```sh
./setup phone
work=$(mktemp -d)
xcodebuild -project ios/superdream.xcodeproj -scheme superdream -configuration Release \
  -destination 'generic/platform=iOS' -derivedDataPath "$work/DD" \
  COMPILER_INDEX_STORE_ENABLE=NO CODE_SIGNING_ALLOWED=NO LD_GENERATE_MAP_FILE=YES build
python3 -B tools/release_ipa.py --out "$work/release" \
  --app "$work/DD/Build/Products/Release-iphoneos/superdream.app"
(cd "$work/release" && shasum -a 256 -c SHA256SUMS)
```
