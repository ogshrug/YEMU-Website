import { release, RELEASES_URL } from './yemu';

// Without release data the commands say <version> and the links go to the releases page.
const version = release?.version ?? '<version>';
const asset = (key: 'windowsInstaller' | 'linuxBundle' | 'wheel') => release?.assets[key] ?? null;
const releasePage = release?.url ?? RELEASES_URL;

export const platforms = [
  {
    id: 'windows',
    label: 'Windows',
    note: 'Install QEMU and run the installer. It installs for your user without admin, and lets you turn off each download YEMU would make. Turn on Windows Hypervisor Platform for speed.',
    code: `winget install SoftwareFreedomConservancy.QEMU
# run ${asset('windowsInstaller')?.name ?? `YEMU-${version}-windows-x64-setup.exe`}, then in a new terminal:
yemu doctor
yemu vm create win11-clean --distro windows
yemu analyze invoice.exe --vm win11-clean`,
    link: asset('windowsInstaller')?.url ?? releasePage,
    cta: asset('windowsInstaller') ? 'Download the Windows installer' : 'Find the Windows installer on GitHub Releases',
  },
  {
    id: 'linux',
    label: 'Linux',
    note: 'Install QEMU, unpack the bundle and install it for your user. It works with both the qemu and libvirt backends.',
    code: `sudo apt install qemu-system-x86 qemu-utils
tar xzf ${asset('linuxBundle')?.name ?? `YEMU-${version}-linux-x86_64.tar.gz`}
./install.sh
yemu doctor
yemu vm create ubuntu-clean
yemu analyze sample.bin --pcap`,
    link: asset('linuxBundle')?.url ?? releasePage,
    cta: asset('linuxBundle') ? 'Download the Linux bundle' : 'Find the Linux bundle on GitHub Releases',
  },
  {
    id: 'pip',
    label: 'pip',
    note: "Install the release wheel into your own environment, with Python 3.10 or newer. YEMU isn't on PyPI. [gui] adds the desktop app. You need QEMU here too.",
    code: `pip install "yemu[gui] @ ${asset('wheel')?.url ?? `${RELEASES_URL}/download/v${version}/yemu-${version}-py3-none-any.whl`}"
yemu doctor
yemu vm create ubuntu-clean
yemu analyze sample.bin`,
    link: releasePage,
    cta: release ? 'See every file in this release' : 'See every release',
  },
];
