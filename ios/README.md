# Aurrera! iPhone app

https://github.com/MRUgalde/family-sxs-game/archive/refs/heads/main.zip

That link downloads the whole project. The iPhone app is in the `ios` folder.

## Put it on your own iPhone (free, no Apple Developer account)

1. Unzip the download, open the `ios` folder, and double-click `Aurrera.xcodeproj`. Xcode opens it.
2. Plug your iPhone into the Mac with a cable. On the phone, tap **Trust** if it asks.
3. In Xcode, click **Aurrera** at the top of the left sidebar, then the **Signing & Capabilities** tab.
4. Next to **Team**, pick your name (Add an Account… signs in with your Apple ID if it's not listed).
5. If Xcode says the bundle identifier is taken, change `net.mrugalde.aurrera` to anything unique, like `net.mrugalde.aurrera2`.
6. At the top of the Xcode window, pick your iPhone as the device, then press the ▶ Run button.
7. The first time, the iPhone will say the developer isn't trusted: open **Settings > General > VPN & Device Management**, tap your Apple ID, then **Trust**. Run again.

A free Apple ID install works for 7 days on your own phone, then you run it again from Xcode.

## Send it to the family with TestFlight (needs the Apple Developer Program, $99 a year)

https://developer.apple.com/programs/enroll/

1. Enroll at the link above with your Apple ID. Apple can take a day or two to approve it.
2. In Xcode, set **Team** to the paid team instead of your personal one.
3. Pick **Any iOS Device (arm64)** as the device, then **Product > Archive**.
4. When the Organizer window opens, click **Distribute App > TestFlight & App Store** and follow the prompts. Xcode makes the App Store Connect record for you the first time.
5. In App Store Connect, open the app, then **TestFlight**, and add Irene, Payton and Landon by email. They install the free TestFlight app and tap the invite.

## What the app adds over the web game

- Full screen with no browser bars, and the home bar fades away while you drive.
- Haptics: a bump on hits, a tap on checkpoints and the horn, a buzz for badges, and a warning when Barrett hops out.
- Plays with no signal: the game, three.js and the fonts are all inside the app. Times save on the phone and reach the family board once there's signal.
- Same family board as the web game (the same Firebase database), so web and app players race the same ghosts.
- Engine sounds mix with your Music app and follow the silent switch.
- The screen stays awake while the game is open.
- Two app icons: Sundown, and Hex badge as a choice in **About > App icon**.

## For whoever updates it

The `ios/Aurrera/Web` folder is a copy of the web game. `sh tools/bump.sh` refreshes it with every web release.
`tools/ios-project.py` wrote the Xcode project once. After that, Xcode owns `project.pbxproj`.
