---
title: "I Just Wanted My Keyboard to Glow Purple"
date: 2026-12-20
author: Kushal Patankar
category: Personal Software
tags: [Personal Software, Anne Pro 2, QMK, macOS, Firmware, WebAssembly]
description: 'I broke the backlight on my Anne Pro 2, rebuilt 14 lighting effects and wrote a Mac app to pick a shade of purple.'
readTime: 6 min read
---

My Mac said the lighting was on. The frame counter was going up. I was looking at 61 dark keys.

A few hours earlier, all I wanted was a nicer shade of purple on my white Anne Pro 2. Something bright enough to see through the keycaps, with a little color left behind after I lifted a finger. I also had one fairly reasonable requirement. I didn't want to install ObinsKit, the manufacturer's configuration app.

By Sunday I had a keyboard app of my own.

![Anne Studio showing Liquid Dreams on a white Anne Pro 2, with the color palette and all 14 lighting presets.](/project-screenshots/anne-studio.webp)

## The part of the keyboard I couldn't see

My board is the C18 revision. The main controller reads the switches and decides what a keypress means. A second controller drives the LEDs. A third handles Bluetooth.

Working with Codex, I installed QMK, an open source keyboard firmware, on the main controller. I used the OpenAnnePro project's Shine firmware for the LEDs. I left the Bluetooth firmware alone.

The frame counter I was watching belonged to QMK. It told me how often the main controller was producing a new set of colors. It couldn't tell me whether a single LED had lit up.

I'd started messing with the LED controller because I could see a flicker even when the keyboard was sitting still. A solid purple key looks like it's lit continuously, but Shine cycles through 14 columns, lighting each one in turn. The timing in my working build came out to about 71 complete passes a second.

I tried a rewrite targeting 204 passes a second. That's when the lights went out.

I restored the previous build, got purple back and tried something much smaller. I changed just the timer frequency from 80 to 100 kHz. I compared the two firmware files before flashing. Out of 15,472 bytes, exactly two had changed.

The top row turned into a rainbow.

This time I could read back all 216 bytes of the purple profile from the main controller. Every byte matched. Unplugging the keyboard and starting it again brought back the same rainbow.

I restored the working version of Shine and left it alone after that. The flicker is still an open question. The next time I investigate it, the number I want is how often a single key actually lights up.

## The missing ingredient in a ZIP file

I had a ZIP of Hana's lighting profiles for the Anne Pro 2. I could pull all 172 color stops out of it, in order, across 14 effects. What I couldn't pull out was the code that made them move.

The easiest mistake to spot was Laser Tag. My first version sent streaks of light across the keyboard at random. Watch [Hana's demo at 1:25](https://www.youtube.com/watch?v=RXI5-0dAb4Y&t=85s) and pay attention to what happens between keystrokes.

Nothing.

The keyboard waits for you. Press a key and a streak runs from left to right along that row. Press two keys on different rows in quick succession and you get two streaks. Stop typing and the whole thing goes dark.

<anne-laser-demo></anne-laser-demo>
<script type="module" src="/examples/anne-pro-2.js"></script>

The surprising bit is that it doesn't matter how far along the row you press. In my version, A and L both launch the streak from the left edge. Each column starts 34 milliseconds after the one before it, then fades over 480 milliseconds. Those timings are my reconstruction from the video. The colors come straight from the export.

## One lighting engine, two very different computers

I wanted to try changes faster than I could flash a keyboard. So I took the C code that calculates the color of each key and compiled it twice. The ARM build runs on the keyboard. The WebAssembly build runs inside a single HTML file I can open on my Mac.

That gave me a quick way to test Laser Tag. I could click a key in the browser, check that the other four rows stayed dark and wait for the last bit of light to disappear. I turned that sequence into an automated test.

Getting the white plastic to look right was a different problem. My first model looked flat. I ended up modeling the sloped tops and front faces of the keycaps, right down to the little **MAGIC FN** legend on Caps Lock. I had my phone pointed at the keyboard while I adjusted the glow.

The right Alt key kept coming out a different shade of purple from the left one. I thought I'd made a mistake in the palette until I sent solid blue to the entire board. Right Alt stayed dark.

The HTML file grew into Anne Studio. The Mac app wraps the editor in WebKit and uses IOKit to talk to a separate USB interface on the board. It can read and write lighting settings without opening the keyboard's typing interface.

A lighting profile now fits in 264 bytes. **Apply** sends eleven 24-byte chunks, reads the profile back and compares every byte. **Save to board** is a separate decision. I can try six awful shades of purple in a row without committing to any of them.

This also explains a particularly confusing moment. I'd fixed Laser Tag in the preview and the keyboard still ran the old animation. I could have hit **Apply** all afternoon. The profile told the keyboard which colors to use. The instructions for what to do when I pressed a key lived in the C code. I had to flash the main controller once more to get the new behavior.

## Bluetooth was connected. Where were the letters going?

At one point macOS showed the Anne Pro 2 as connected over Bluetooth. I could type perfectly well with the cable plugged in. When I tried to type over Bluetooth, nothing happened.

The radio had paired with the Mac. QMK was still sending the letters down the cable.

I gave the two actions different gestures. Holding **Fn2** and a number from 1 to 4 for a second and a half starts pairing when I release the number. Tapping the same combination selects where the letters go. My Mac is on **Fn2 + 2**. **Fn2 + 6** takes me back to USB.

I tested the fix with the cable still plugged in. The same USB tool that had told me the lights were on now reported Bluetooth slot 2. This time I had a much better check. The letters appeared on my Mac.

I can leave USB plugged in to edit the lighting while I type over Bluetooth. Each of the four wireless slots remembers its own lighting settings. I can even turn off the decorative lighting for one device and keep the status lights.

## The last thing I added was one red key

My Caps Lock key does two jobs. Tap it and I get capitals. Hold it and I get Magic Fn, which lets me use W, A, S and D as arrow keys. I wanted to be able to glance down after moving the cursor and see whether I'd accidentally turned on Caps Lock.

The default is a little patch of coral, `#FF4123`, under the Caps key. When Caps Lock goes off, the animation underneath carries on. The indicator has its own setting, so changing the color of the keyboard doesn't change the meaning of that one key.

Of course, once I had a color picker open, I added a menu to choose how much of the keyboard should light up. Just Caps Lock, the whole home row, or all 61 keys.

I spent Saturday trying to get every key to glow the same shade of purple. On Sunday I built a settings panel so one of them could be red.
