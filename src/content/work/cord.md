---
title: Cord
company: Cord
kind: personal
role: Designer & Engineer
description: 'A Mac menu bar app that shares an Android phone’s mobile data over USB when macOS can’t use the phone’s own tethering.'
seoTitle: 'Cord – USB Tethering from Android to Mac Without a Phone App'
dateRange: '2026'
sortDate: 2026-12-03
updated: 2026-12-03
location: Independent
order: 115
technologies: [Go, Swift, SwiftUI, sing-box, adb, launchd, macOS SystemConfiguration]
achievements:
  - '**No phone app** — A proxy runs from adb in the phone’s temporary directory; no root and nothing to install from a store'
  - '**Whole-Mac routing** — A TUN interface registered as a macOS network service, so the Mac stays online with Wi-Fi off'
  - '**Plug in and it works** — A launchd daemon notices the phone, connects, health-checks, and cleans up on unplug'
externalUrl: https://github.com/peritissimus/cord
---

I wanted to use my phone’s mobile data on my Mac over a USB cable. Android has a USB tethering switch for this, but on my phone it uses RNDIS, a Microsoft protocol macOS does not support. Some Android builds can switch to NCM, which macOS does support. Mine stored the setting and kept using RNDIS.

Paid tools such as EasyTether work around this with an app on the phone and a driver on the Mac. Cord does the same job with open-source parts and nothing installed from a store.

## Getting traffic onto the phone

With USB debugging on, `adb` can run programs on the phone as its shell user, and that user is allowed to open network connections. Cord copies [sing-box](https://github.com/SagerNet/sing-box) into the phone’s temporary directory and runs it there as a small SOCKS proxy. `adb forward` makes that proxy reachable from the Mac through the cable.

That gives one program on the Mac a way out through the phone. To route the whole Mac, a second copy of sing-box creates a virtual network interface, or TUN. It sends every connection through the proxy, answers DNS through the phone, and carries UDP inside TCP.

## Staying online with Wi-Fi off

The first version worked with Wi-Fi on and failed with it off. Requests by IP address still went through the phone, but name lookups did not. With no active network service, macOS had no DNS server to ask, so lookups failed before they reached the tunnel.

Cord now registers the TUN with macOS as a network service with its own DNS server, which is how VPN clients appear to the system. After that, macOS treats the cable as the primary connection.

## Plug in and it works

A small Go daemon runs as root under launchd, since creating the interface needs administrator rights. It runs `adb` as my user, so the phone’s existing authorisation still applies. When the phone appears, it starts the proxy, connects the forward, brings up the tunnel, and registers it. A health check sends a SOCKS greeting every few seconds. On unplug or failure, the daemon removes everything in reverse order, and the Mac returns to Wi-Fi.

The binaries are copied to a root-owned directory, so nothing in my home folder runs as root.

## The menu bar

A SwiftUI menu bar app shows upload and download rates in a fixed-width column, so the menu bar does not shift as the numbers change. Its panel shows a short traffic graph, data used, open connections, and pause and reconnect controls. When the phone is not ready, it shows what to check: USB debugging, file-transfer mode, or authorisation.

## Limits

`ping` does not work through the tunnel, and UDP is slower inside TCP. Speed depends on the mobile signal more than on USB. I have only used Cord with a Realme phone on Android 13 and an Apple Silicon Mac.
