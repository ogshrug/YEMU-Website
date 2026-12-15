import data from '../generated/yemu.json';

export interface Asset {
  name: string;
  url: string;
  size: number;
  sha256: string | null;
}

export interface Release {
  version: string;
  date: string;
  url: string;
  assets: Record<
    'windowsInstaller' | 'windowsZip' | 'linuxBundle' | 'wheel' | 'checksums' | 'signature',
    Asset | null
  >;
}

export const REPO_URL = 'https://github.com/ogshrug/YEMU';
export const RELEASES_URL = `${REPO_URL}/releases`;

/** The version and commit of the YEMU checkout the site was built from. */
export const yemu = { version: data.version, commit: data.commit as string | null };

/** The latest GitHub release, or null when the build couldn't read it. */
export const release = data.release as Release | null;

export const megabytes = (bytes: number) => `${Math.round(bytes / 1_000_000)} MB`;
