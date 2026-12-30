# Climbing coach (phone app)

Finger rehab, leg and push strength, a weekly plan and a climbing log. Free, works offline, and keeps your log on your phone only.

**It supports recovery. It does not diagnose.** See a hand specialist or physio for a pop, new swelling, bowing, numbness, or a finger that keeps getting worse.

## Put it online (once, free)
1. Sign in at [github.com](https://github.com) and create a **new public repository**, for example `climbing-coach`.
2. Choose **uploading an existing file**, drag in everything inside this folder (not the folder itself), and select **Commit changes**.
3. Go to **Settings > Pages**. Under Branch choose **main** and **/ (root)**, then **Save**.
4. After a minute or two the page shows your address: `https://YOUR-NAME.github.io/climbing-coach/`

Only the code is public. Never upload a backup file: it contains your training log.

## Put it on your iPhone
1. Open the address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it from the new icon **before** you set it up. Safari and the Home Screen app keep separate logs.
4. Open it once with internet. After that it works offline.

## Good to know
- **Back up:** Settings > Save a backup. Deleting the app deletes your log.
- **Timer:** it pauses if you leave the app or lock the phone. Beeps follow the silent switch unless you change that in Settings.
- **Laptop version:** `climbing-finger-coach` uses the same training rules, but the two do not share data.

## Daily routine
- After your check-in, Today suggests a short routine that changes daily and fits the plan: warm-up moves before climbing or training, easy mobility and core on rest days.
- Sore fingers remove moves that load your hands. A warning sign, or pain of 5 or more, removes finger moves too.
- On climbing days you also get one technique drill, aimed at your weakest style once you have logged 5 climbs in it.
- **Evidence:** a [review of climbing injuries](https://www.frontiersin.org/articles/10.3389/fspor.2024.1390338/pdf) links strength training to fewer shoulder and elbow injuries, but did not find that warm-ups lower injury risk (read via search summary only). The routine is a light habit, not a replacement for your strength days. Moves are in `js/daily.js`.

## Changing it
- Training numbers are in `js/config.js`. They are cautious defaults, not proven thresholds. The evidence and its limits are in the laptop version's README.
- After any change, raise `VERSION` in `sw.js` (for example `climb-3`) and upload again. The app then offers an update.
- `python tests/run_parity.py` checks the training rules against the laptop version. It needs both folders, Edge and `pip install selenium`.

## Made with
[three.js](https://threejs.org) r160 (MIT) and the Archivo typeface (Open Font License). Licences are beside the files.
