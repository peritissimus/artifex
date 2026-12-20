---
title: 'I Gave My Coding Agent Its Own Screen on My Phone'
seoTitle: 'Android Virtual Displays for AI Agents With adb and MCP'
date: 2026-12-20
author: Kushal Patankar
category: Personal Software
tags: [Personal Software, Android, MCP, adb, Go, scrcpy]
description: 'X was open on my phone. My agent saw Calculator. Android virtual displays made both answers correct.'
readTime: 5 min read
---

I was scrolling through X on my phone. The agent on my Mac kept seeing Calculator.

I’d been trying to find out whether an agent could use an Android app while I carried on using the phone. Now I had a more immediate question. If the agent tapped the 7 key, which app would get the tap?

I’d already built [Cord](/work/cord) to [use my spare Android phone as a 5G modem for my Mac](/blog/android-usb-tethering-mac-adb). The USB cable also gave me access to Android Debug Bridge (`adb`), so I added a Model Context Protocol (MCP) server. From Claude Code or Codex I could ask the phone what was on screen, tap a button by name and read what changed.

That worked until there were two perfectly good answers to “what’s on screen?”

## Calculator was in the foreground on display 3

I’d been using scrcpy to mirror my phone on the Mac. It also has a [`--new-display` option](https://github.com/Genymobile/scrcpy/blob/master/doc/virtual-display.md). Android gives that display its own ID, and I can launch an app there. The app gets a surface to draw on even if I never open a window on the Mac to watch it.

For the first test I left X open and launched Calculator on the new display. Android reported both apps as active.

```text
Realme RMX3241 · Android 13
├── display 0   X            phone screen
└── display 3   Calculator   virtual display
```

I sent the taps for `7 × 6 =` to display 3. All four registered. I’d forgotten to check what was already in Calculator, so I’d appended a 7 to the end of an old calculation. I put it back.

That old calculation was a useful reminder. Both displays use the same installed apps, accounts and data. If an agent sends a message from a second display, it’s still my account sending it.

## A screenshot needs a different display ID

My original code asked `uiautomator dump` for the UI tree without specifying a display. That left me guessing whether the buttons it listed belonged to the screen that would receive the tap. I thought I could add a display number to each command and get on with it. On my phone, launching an activity and sending a tap both take the logical display ID. Reading the accessibility tree means finding the right window in [Android’s list of windows by display](<https://developer.android.com/reference/android/app/UiAutomation#getWindowsOnAllDisplays()>).

Then I tried taking a screenshot.

On this Android 13 phone, `screencap` wanted the ID used by SurfaceFlinger, Android’s display compositor. Here’s an example from [Cord’s test fixture](https://github.com/peritissimus/cord/blob/47f9afa709f28f5a5f2b457a9152750f7891b9c6/daemon/display_test.go).

```text
Display 11529215048043624844 (virtual, "scrcpy")
   layerFilter={layerStack=13 toInternalDisplay=false }
```

The agent wants a picture of display 13. The number at the start of that first line identifies the display to capture. To make things more interesting, a mirror can share the same layer stack. Cord checks which program created the display as well. If two candidates still match, the screenshot fails.

I gave each session a name. Cord looks up the display once per tool call and uses it for the action and the screen it reads back. Here’s a short sequence of MCP calls I use to check a build. The left column is the tool name and the right column is its JSON argument.

```text
open_app       {"session":"prefs","app":"settings"}
ui_tree        {"session":"prefs"}
swipe          {"session":"prefs","direction":"up"}
screenshot     {"session":"prefs"}
close_session  {"session":"prefs"}
```

Leave `session` out of a call and it targets the phone in my hand. Cord never assumes the last display I used is the one I mean now.

## Home sent me to the launcher

I pressed Home on the virtual display. The app I was using on the physical screen disappeared and I was looking at my launcher.

That was enough testing of Home. Cord blocks key events in background sessions. I use an app’s own back arrow when I need one.

Typing had a subtler failure. I could put the cursor in the Settings search box, open Calculator on another display and still find a selection in the search box. Where would the next character go?

Cord checks the app, window and editable field again just before it edits the text directly. In that test, opening Calculator moved keyboard focus. Cord refused the edit. I’d much rather have to tap the search box again than go hunting for where a paragraph of text landed.

## What a 98 ms read of five displays actually measures

The first version took nearly four seconds to read five displays together. Each read started a helper on the phone, and the requests waited in line.

I kept one helper running over the USB connection. Requests for different displays can finish in any order. Each reply carries a request ID and a display ID so the Mac can check both before passing the result back to the agent.

I also stopped streaming video for screens nobody was watching. In the [native display helper](https://github.com/peritissimus/cord/blob/47f9afa709f28f5a5f2b457a9152750f7891b9c6/daemon/android/CordDisplay.java), an Android `ImageReader` takes each available frame and releases it on the phone. The Mac can still ask for a picture.

I ran both versions on the same Realme with Settings, Calculator, two clock apps and Compass. X stayed on the physical screen.

| MCP operation      | Cord 1.5 → 1.6    |
| ------------------ | ----------------- |
| Reread Settings    | 690 ms → 11 ms    |
| Read after swipe   | 674 ms → 186 ms   |
| Swipe and read     | 1,956 ms → 905 ms |
| Read five displays | 3,757 ms → 98 ms  |

The 11 ms number is the one I’d be most careful with. Consecutive reads of the same session can reuse a tree for up to 750 ms. Android accessibility events invalidate it sooner. The first read after a swipe always asks Android for a fresh tree.

The five-display result includes cache hits too. It’s the median of three rounds, timed until the last reply. All 15 replies contained controls from the expected app.

For an agent working its way down a list, I’d pay more attention to the 905 ms. I tried returning the controls sooner. On one swipe the coordinates had already changed when I checked again a quarter of a second later. Settings was bouncing back at the top of the list. Android was still sending scroll events 802 ms after I’d lifted the virtual finger.

Cord now extends the wait while those scroll events keep coming. On the final run all four swipe results matched the follow-up reads. The slowest took 1.69 seconds.

## Trying Cord on another phone

These measurements come from one phone. I ran the two versions with separate benchmark scripts using the same workload. Apps can refuse a secondary display, and opening the same app yourself can move it between displays. I’d start with Settings. Open it in a named session, swipe once, then ask for a screenshot of that session. Check that Settings scrolled and the app in your hand stayed put.

The [Cord source and setup instructions](https://github.com/peritissimus/cord/tree/47f9afa709f28f5a5f2b457a9152750f7891b9c6#background-sessions) include the MCP calls above. If you want to [repeat the benchmark](https://github.com/peritissimus/cord/blob/47f9afa709f28f5a5f2b457a9152750f7891b9c6/docs/session-benchmark.md#ui-latency-on-native-displays), substitute the package names on your own phone. The script checks whether the buttons are still where the agent thinks they are a quarter of a second later.
