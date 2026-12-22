---
title: Interactive sessions and automated interactivity
description: Use the VM yourself while YEMU records, or let YEMU open attachments, links and dialogs.
matches: "0.9.74"
---

## Interactive sessions

Tick **Interactive session** on the Analyze page to use the VM yourself while YEMU records the run as usual: fake internet, tracer, screenshots, memory dump, collection and score.

- The VM's screen opens inside the YEMU window, beside the live panels, with a fresh password for the `analyst` account shown in the log; the sample waits in its folder. **Start it yourself**: run it in a terminal, double-click it, or open it with something.
- Click into the screen to use the VM: the mouse and keyboard go to the guest until you click elsewhere (Tab too). **Ctrl+Alt+Del** sends that to the guest, for the Windows sign-in screen. While the screen is open, the sample and options column and the stage list make room for it.
- The screen is YEMU's own small VNC client (`yemu/core/rfb.py`, `yemu/gui/vm_screen.py`): QEMU's VNC server is on a unix socket only you can reach on Linux. On Windows it's on `127.0.0.1` with mutual TLS: certificates made for each start of the VM, without which nothing can connect (so outside VNC viewers can't either). libvirt VMs created with YEMU 0.9.58 or newer have a VNC display that doesn't listen anywhere; libvirt hands YEMU the connection. Older ones with only SPICE open in `virt-viewer` as before. There's no clipboard sharing or file transfer.
- Don't type real credentials or open real accounts in the VM: the sample can read what you type and see the screen.
- The session lasts until you end it, with no time limit: **Close and report** (orange) collects what was recorded and scores it, and **Stop and kill** (red) powers the VM off and keeps no report. The clock beside them shows how long it has run. **Run for** and `[analysis].timeout` don't apply.
- YEMU doesn't move the mouse while you have the VM.
- What counts on **Linux**:
  - The tracer follows every process started during the session, your shell included; the guest agent's own commands aren't followed.
  - What's scored: the processes that run or open the sample, or a file it dropped, and everything those start.
  - Everything else you did stays in the report as manual activity, and isn't scored.
  - The disk diff and the fake internet's log don't know which process made a change or a request, so what you do there counts too.
  - This needs the eBPF tracer: on a guest with only strace, the session records the disk, the fake internet and the PCAP.
- What counts on **Windows**: as in an automatic run, the processes whose command line names the sample (a double-click, **Open with**, `cmd /c`) and what they start.

## Automated interactivity

Much malware needs a person: an email's attachment has to be opened, a link in a PDF followed, a download run, an installer clicked through. In an automatic run YEMU does that for the sample (`[analysis].interactivity = false` turns it off).

- **Before the run**, YEMU looks inside the sample on the host, in the locked-down parser process:
  - an email (`.eml`): its attachments, and the links in its text and HTML, also in emails attached to it;
  - a PDF: the links (`/URI` actions), in compressed streams too;
  - a Word, Excel or PowerPoint file (or an OpenDocument one): external links, remote templates included;
  - a picture: links in QR codes (with `zxing-cpp`, installed with YEMU on Python 3.11 and later);
  - an Internet shortcut (`.url`).
- Rewritten links are unwrapped to the address they stand for: Microsoft Safe Links, Proofpoint URLDefense (v2, v3), Google, Barracuda and Facebook redirects.
- **During the run**, the guest opens each stage a few seconds apart, as the recipient would: an email isn't run itself (there's no mail client); its attachments are opened with their default program. Each link is fetched: a page opens in the browser, and a file is saved with the mark of the web and opened. A `.ps1` is run the way **Run with PowerShell** does.
- **Windows guests** also get a stand-in at the keyboard: it presses **Next**, **Install**, **I agree**, **Run**, **Yes**, **Open**, **Enable Content** and the like in dialogs (never **Cancel**, **No** or **Delete**), and ticks licence-agreement boxes. For the run, an administrator's elevation goes through without a prompt (the secure desktop can't be clicked), Office runs macros, also in files from the internet, and SmartScreen is off (it can't reach its service from the isolated network, and holds each downloaded program for over a minute until it gives up; files keep their mark of the web, so the **Open File - Security Warning** still appears and is clicked); the snapshot is reverted afterwards.
- What's opened from the stages joins the sample's process tree and is scored like the sample: on Windows the stages are in a folder beside the sample (`<sample>.d`), so their programs' command lines name it; on Linux the opener runs under the tracer in place of the sample. The clicker itself isn't in the tree.
- On Windows, documents a browser or viewer shows (PDF, pictures, HTML, text) are opened from the analyst's **Downloads** folder instead, so the viewer (Edge, for a PDF) isn't scored as if it were the sample; YEMU follows their links itself, so the chain stays in the tree. Programs, scripts, shortcuts and Office files open from the stage folder. After the planned stages, what the browser downloads is moved to the stage folder and opened too (a page's link, an HTML attachment that builds a file).
- The report's **Interaction** tab, and the HTML and PDF reports, list the email's subject and sender, the attachments (with their SHA-256), the links (and what they were unwrapped from), and every step: what was opened, downloaded and clicked.
- Links go to the fake internet (`[fakenet]`) like the rest of the run's traffic, so a link only gets an answer the fake internet gives it (`[[fakenet.http_rules]]` can serve a file). CAPTCHAs aren't solved.
- On Linux guests, programs and scripts are run, and documents open with `xdg-open` when the guest has a desktop. There's no dialog clicker.
