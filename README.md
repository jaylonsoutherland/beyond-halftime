# Beyond Halftime

Beyond Halftime is an independent HBCU marching band media and evaluation platform by Jaylon Southerland and Kyle Rogers II.

## About the project

Beyond Halftime gives HBCU marching band fans a place to compare performances and explain what they heard. The Film Room brings together footage from the stands and the field. Scorecards and analyst rankings give people a way to record their own evaluations and see how they arrived at a ranking.

## About the creators

**Jaylon Southerland** has a background in information technology at North Carolina A&T and builds projects around sports analytics and HBCU band culture. **Kyle Rogers II** co-created Beyond Halftime. Both contribute as analysts, with individual rankings alongside the shared consensus.


## Open the app

Run this from the project folder in Windows PowerShell:

```powershell
.\scripts\start.ps1
```

The command opens Beyond Halftime in your default browser at [http://127.0.0.1:5173](http://127.0.0.1:5173). No username or password is needed. Leave the terminal open while using the app. Press Ctrl+C there to stop it. Run `.\scripts\setup.ps1` first on a fresh checkout.

## Local access

The startup command opens the browser with a one-use code that expires after two minutes. Your browser then keeps a private session for up to eight hours. To reopen an expired or locked workspace, stop the running server and run the startup command again. The server listens on this laptop only, and other browsers need their own authorized launch.

The local launcher opens the workspace as Jaylon. The app stores its data in `data/beyond-halftime.sqlite`. Windows file permissions govern direct access to that file.

## Members only

1. Open **Members only** and choose **Jaylon** or **Kyle**. Use the password for that profile. If Jaylon needs a new password, unlock the laptop app and use **Jaylon → Generate my passcode**. Set and confirm a password with at least 12 characters, then sign in. **Remember me** keeps your sign-in for up to 30 days. To end your session, choose **Sign out**.
2. In the clubhouse, use **My evaluations** for performance scorecards or **Edit my scores** for your own ranking lists. Each member edits their own data. Publishing a list shares a saved copy with the other member. **BH Consensus** averages the shared bands from comparable lists. BEAT uses actual drafts, rankings and Film Room footage for its suggestions.
3. Jaylon can generate a one-use setup or reset passcode for Kyle under **My account**. Do this from the private HTTPS site to make the link work on Kyle's device. The code expires in 15 minutes. Kyle chooses his own password. Using a new code ends his old sessions.
4. After both profiles are set up, a link ending in `/members/jaylon` opens Jaylon's published rankings after sign-in. Change your tile initials under **My account**.

## Connect from two devices

1. Install [Tailscale](https://tailscale.com/download/windows) on the laptop that hosts Beyond Halftime and sign in. For first-time setup, run the command below and follow Tailscale's HTTPS prompt. The terminal prints your private `.ts.net` address.

```powershell
.\scripts\start-shared.ps1 -Configure
```

2. In [Tailscale Machines](https://login.tailscale.com/admin/machines), open the laptop's **Share** menu and invite Kyle. Kyle installs Tailscale on his own device, signs in with his own account, and accepts the invite. Then send him the Beyond Halftime setup link. [Tailscale machine sharing](https://tailscale.com/docs/features/sharing#share-a-machine-with-another-user)
3. Keep the laptop awake and connected while both of you use the site. After a restart, run `.\scripts\start-shared.ps1` to start the shared app again. Both URLs use the same SQLite database on the laptop. Only the password-protected member service is reachable through the Tailscale link.

The main rankings archive and ESPN Band of the Year rankings remain separate from member lists. See [implementation status](DEVELOPMENT.md).
