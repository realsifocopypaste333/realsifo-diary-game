# IDOL PINGUIN — GNU/Linux Visual Sourcebook

This sourcebook supplies factual terminal lessons and real reference images for the game's GNU/Linux and Free Software scenes. It is written in English for the English-language game.

**Important distinction:** Linux is the kernel. GNU/Linux distributions combine the Linux kernel with GNU and other user-space components. Not every command shown in a GNU/Linux terminal is a GNU command. The command source/package is identified below.

## Real GNU/Linux and Free Software reference images

The screenshots below are original Wikimedia Commons files retrieved from their original Wikimedia upload URLs. They are archival visual references. Do not describe them as current screenshots or claim they show a modern desktop version unless the exact file metadata confirms that version.

### Debian 11 with GNOME desktop

![Debian 11 GNOME desktop screenshot](https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Debian_11_with_GNOME_desktop.png/1280px-Debian_11_with_GNOME_desktop.png)

- File page: https://commons.wikimedia.org/wiki/File:Debian_11_with_GNOME_desktop.png
- Creator: Граймс
- Date shown on file page: 15 August 2021
- License: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)
- Credit: “Debian 11 with GNOME desktop”, by Граймс, Wikimedia Commons, CC BY-SA 4.0. Link to the file page and license. Indicate if the image is cropped or annotated.
- Historical note: this is a Debian 11 Bullseye screenshot, not a screenshot of the current Debian stable/testing desktop.

### GNOME Terminal archival screenshot

![GNOME Terminal archival screenshot](https://upload.wikimedia.org/wikipedia/commons/6/6d/Screenshot-gnome_terminal.png)

- File page: https://commons.wikimedia.org/wiki/File:Screenshot-gnome_terminal.png
- Creator/attribution: The GNOME Project (file page author); the file history records Chomwitt.
- Date: September 2007
- License shown by Commons: GNU General Public License, version 2 or later (GPL-2.0-or-later).
- Credit: “Screenshot-gnome terminal”, The GNOME Project / file page author record, Wikimedia Commons, GPL-2.0-or-later. Retain the GPL notice and source link.
- Historical note: the image contains an old root shell session. Use it only as an archival example. Never teach players to work as root for routine shell tasks.

### LibreOffice Writer, Calc, Impress and Draw

![LibreOffice application family screenshot](https://upload.wikimedia.org/wikipedia/commons/9/9e/LibreOffice_Writer%2C_Calc%2C_Impress_and_Draw.png)

- File page: https://commons.wikimedia.org/wiki/File:LibreOffice_Writer,_Calc,_Impress_and_Draw.png
- Creator/attribution: The Document Foundation (Commons author record).
- Date: 15 March 2017.
- License shown by Commons: GNU General Public License version 2 or later (GPL-2.0-or-later).
- Credit: “LibreOffice Writer, Calc, Impress and Draw”, The Document Foundation, Wikimedia Commons, GPL-2.0-or-later. Preserve the original license notice and source link.
- Historical note: use this as a historical product-family image; do not infer current UI version from it.

### Krita

![Krita screenshot](https://upload.wikimedia.org/wikipedia/commons/f/f7/Krita_screenshot.png)

- File page: https://commons.wikimedia.org/wiki/File:Krita_screenshot.png
- Creator/attribution: KDE.
- Date shown by Commons: 7 July 2019.
- License shown by Commons: GNU General Public License version 3 or later (GPL-3.0-or-later).
- Credit: “Krita screenshot”, KDE, Wikimedia Commons, GPL-3.0-or-later. Preserve the license notice and source link.
- Historical note: the image is an archival UI reference, not a current Krita release screenshot.

### GIMP running on GNU/Linux

![GIMP screenshot](https://upload.wikimedia.org/wikipedia/commons/9/9b/GIMP_screenshot.png)

- File page: https://commons.wikimedia.org/wiki/File:GIMP_screenshot.png
- Creator/attribution: HeWhoE.
- Date: the Commons summary records 5 November 2012; the current file revision is dated 29 October 2014.
- License: the Commons page offers more than one license. This project selects the Creative Commons Attribution-ShareAlike 3.0 Unported (CC BY-SA 3.0) option and uses that license's requirements.
- Credit: “GIMP screenshot”, by HeWhoE, Wikimedia Commons, CC BY-SA 3.0. Link the file page and selected license; identify any modifications.
- Historical note: do not label it as a screenshot of the current GIMP interface.

### Inkscape User Interface

![Inkscape user interface screenshot](https://upload.wikimedia.org/wikipedia/commons/4/42/Inkscape_User_Interface.png)

- File page: https://commons.wikimedia.org/wiki/File:Inkscape_User_Interface.png
- Creator/attribution: Vwanweb.
- Date shown by Commons: 11 August 2016.
- License: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0).
- Credit: “Inkscape User Interface”, by Vwanweb, Wikimedia Commons, CC BY-SA 4.0. Link the file page and license; identify any modifications.
- Historical note: it illustrates Inkscape's interface from its original publication period, not necessarily the current release.

The six-image reference archive is published at https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-linux-reference-images-v1. The ZIP is 2,549,107 bytes, SHA-256 `${hash}`. It includes a machine-readable per-image license manifest, creator/source records, required credit text, and SHA-256 for each downloaded image. Workflow run: https://github.com/realsifocopypaste333/realsifo-diary-game/actions/runs/49630309448.

## Authentic command examples

These commands are real commands documented by their respective upstream projects or Debian man pages. They are examples for a **simulated in-game terminal**. The game must never run them against the player's host system.

| Example | What it does | Command family / package | Reference |
|---|---|---|---|
| `pwd` | Prints the current working directory | Bash builtin, or GNU Coreutils implementation | GNU Bash manual; GNU Coreutils manual |
| `ls -lah` | Lists directory entries, including hidden ones, in long and human-readable form | GNU Coreutils | GNU Coreutils `ls` manual |
| `cat /etc/os-release` | Prints the distribution identification file, when present | GNU Coreutils `cat`; the file follows the os-release specification | Coreutils manual; os-release manual |
| `uname -srmo` | Displays kernel/system identity fields | GNU Coreutils `uname` | GNU Coreutils manual |
| `df -h` | Displays filesystem space usage in human-readable units | GNU Coreutils | GNU Coreutils `df` manual |
| `free -h` | Displays memory and swap usage | procps / procps-ng, not GNU Coreutils | Debian `free(1)` man page |
| `lsblk -f` | Lists block devices and filesystem details | util-linux | Debian `lsblk(8)` man page |
| `ip -brief address` | Displays network interface addresses in brief form | iproute2 | Debian `ip(8)` man page |
| `systemctl --failed` | Lists failed systemd units | systemd | Debian `systemctl(1)` man page |
| `journalctl -b -p warning..alert` | Shows current-boot journal entries at warning severity or higher | systemd | Debian `journalctl(1)` man page |
| `apt search godot` | Searches package metadata for a package name/description | Debian APT, not a GNU Coreutils command | Debian `apt(8)` man page |

### Safe in-game examples

Read-only inspection:

```bash
pwd
ls -lah
uname -srmo
cat /etc/os-release
df -h
free -h
lsblk -f
ip -brief address
systemctl --failed
journalctl -b -p warning..alert
apt search godot
```

The game should explain that results vary by machine, distribution, permissions, installed packages, kernel, and init/system manager. The examples above are command syntax, not fixed output promises.

### Commands that change the system

Some authentic commands modify package state or system configuration. If they appear in a lesson, label them clearly and explain their effect before showing them:
- `sudo apt update` downloads fresh package index metadata from configured repositories. It changes local package-list state and needs network access.
- `sudo apt install PACKAGE` installs packages and dependencies; it changes the system.
- `sudo systemctl restart UNIT` restarts a service and can interrupt that service.
- Disk/partition commands, recursive permission changes, formatting, deletion, and firewall changes require extra safeguards and should not be casual beginner exercises.

**Default lesson policy:** only run a simulated read-only command set. Do not invoke a real shell, system service manager, package manager, network tool, or storage tool on the player's computer. Any future real-device bridge must be opt-in, sandboxed, allowlisted, and independently security-reviewed.

## Official references

- GNU Coreutils manual: https://www.gnu.org/software/coreutils/manual/
- GNU Coreutils `pwd` section: https://www.gnu.org/software/coreutils/manual/html_node/pwd-invocation.html
- GNU Coreutils `ls` section: https://www.gnu.org/software/coreutils/manual/html_node/ls-invocation.html
- GNU Coreutils `df` section: https://www.gnu.org/software/coreutils/manual/html_node/df-invocation.html
- GNU Bash Reference Manual: https://www.gnu.org/software/bash/manual/bash.html
- Debian `apt(8)`: https://manpages.debian.org/trixie/apt/apt.8.en.html
- Debian `ip(8)` / iproute2: https://manpages.debian.org/trixie/iproute2/ip.8.en.html
- Debian `lsblk(8)` / util-linux: https://manpages.debian.org/trixie/util-linux/lsblk.8.en.html
- Debian `free(1)` / procps: https://manpages.debian.org/trixie/procps/free.1.en.html
- Debian `systemctl(1)`: https://manpages.debian.org/trixie/systemd/systemctl.1.en.html
- Debian `journalctl(1)`: https://manpages.debian.org/trixie/systemd/journalctl.1.en.html
- Debian Reference, package management: https://www.debian.org/doc/manuals/debian-reference/ch02.en.html
- Linux kernel documentation: https://docs.kernel.org/

## Art direction for the Linux scenes

- Use the real screenshots above as labeled archival references, with their actual source credits.
- When showing current commands, use authentic terminal output captured in a disposable Debian test environment, and record the exact OS, package versions, command, and capture date.
- Never invent hardware names, package versions, hostnames, kernel versions, dates, or terminal output.
- Do not use `neofetch` output as proof of a system property; it is optional third-party software and is not installed by default.
- Keep command text readable in the 3D scene. Show a concise explanation panel beside the terminal.
- Clearly label sample output as “Illustrative sample” unless it was captured from a documented, reproducible test environment.
