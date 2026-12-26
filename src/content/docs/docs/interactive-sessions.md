---
title: Interactive sessions and automated interactivity
description: Use the VM yourself while YEMU records, or let YEMU open attachments, links and dialogs.
matches: "0.9.78"
---

## Interactive sessions

Tick **Interactive session** on the Analyze page to use the VM yourself. YEMU records everything it normally would and scores it at the end.

The VM's screen opens inside the YEMU window. The sample is waiting in its folder, and nothing happens until you start it, so run it in a terminal, double-click it or open it with a program. The log shows a new password for the `analyst` account, in case you need it.

Click the screen to send your mouse and keyboard to the VM, and click anywhere else to get them back. **Ctrl+Alt+Del** sends that to the VM, for the Windows sign-in screen. There's no shared clipboard or file transfer.

Don't type real passwords or sign in to real accounts in the VM. The sample can read what you type and see the screen.

There's no time limit. The session runs until you press **Close and report**, which scores what was recorded, or **Stop and kill**, which switches the VM off and keeps nothing. YEMU leaves the mouse alone while you have the VM.

### What counts towards the score

On **Linux**, YEMU follows every process you start. It scores the ones that run or open the sample, or a file the sample dropped, and everything those start. The rest is in the report as manual activity and isn't scored.

Two things can't be told apart. The list of changed files and the fake internet's log don't say who made a change or a request, so what you do there counts too. This all needs the eBPF tracer. On a guest that only has strace, a session records the disk, the fake internet and the PCAP.

On **Windows**, it works as in a normal run. YEMU scores the processes whose command line names the sample, which includes double-clicking it and **Open with**, and whatever they start.

### How the screen is connected

YEMU has its own small VNC client. On Linux, QEMU's VNC server is on a unix socket that only you can open. On Windows it's on `127.0.0.1` and needs certificates that are made each time the VM starts, so other programs can't connect.

libvirt VMs made with YEMU 0.9.58 or newer hand the connection to YEMU directly. Older ones that only have SPICE open in `virt-viewer`.

## Automated interactivity

A lot of malware waits for someone to open the attachment, click the link or press **Next**. In a normal run YEMU does that for you. Set `[analysis].interactivity = false` to turn it off.

### Before the run

YEMU looks inside the sample for things a person would open:

- attachments and links in an email (`.eml`), and in emails attached to it
- links in a PDF
- external links and remote templates in Word, Excel, PowerPoint and OpenDocument files
- links in QR codes in a picture (needs `zxing-cpp`, which comes with YEMU on Python 3.11 and later)
- the address in an Internet shortcut (`.url`)

Mail filters often rewrite links. YEMU turns those from Microsoft Safe Links, Proofpoint, Google, Barracuda and Facebook back into the original address.

### During the run

The guest opens what was found, a few seconds apart. An email isn't run, because there's no mail client, but its attachments open in their usual programs. Links that lead to a page open in the browser. Links that lead to a file are saved and opened, marked as downloaded from the internet. A `.ps1` runs as if you'd chosen **Run with PowerShell**.

On Windows, YEMU also clicks through dialogs. It presses buttons like **Next**, **Install**, **I agree**, **Run**, **Yes** and **Enable Content**, and ticks licence boxes. It never presses **Cancel**, **No** or **Delete**.

A few Windows settings change for the run, and go back when the snapshot is reverted:

- Administrator prompts are approved without asking, since YEMU can't click them. A sample that needs administrator rights to start gets them, also with interactivity off.
- Office runs macros, also in files from the internet.
- SmartScreen is off. It can't reach its service from the isolated network and would hold up each program for over a minute. The **Open File - Security Warning** still appears and gets clicked.

On Linux, programs and scripts are run, and documents open with `xdg-open` if the guest has a desktop. Nothing clicks through dialogs there.

### How it's scored

What YEMU opens counts as part of the sample, and is scored the same way. The clicking itself doesn't show up in the process tree.

On Windows, documents that a browser or viewer shows are opened from the **Downloads** folder instead. Otherwise Edge would be scored as if it were the sample whenever you analyze a PDF. YEMU follows their links itself, and opens anything the browser downloads.

The **Interaction** tab lists the email's subject and sender, the attachments with their SHA-256, the links, and every step YEMU took.

Links go to the fake internet like all other traffic, so they get whatever answer you've set up. A rule in `[[fakenet.http_rules]]` can serve a file. YEMU doesn't solve CAPTCHAs.
