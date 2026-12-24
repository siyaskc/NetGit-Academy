export const APP_VERSION = '5.4.0';
export const RELEASE_TAG = `v${APP_VERSION}`;
export const RELEASES_LATEST_URL = 'https://github.com/siyaskc/NetGit-Academy/releases/latest';
export const RELEASES_ALL_URL = 'https://github.com/siyaskc/NetGit-Academy/releases';

export const RELEASE_ARTIFACTS = {
  windowsSetup: `NetGit-Academy-${APP_VERSION}-win-x64-Setup.exe`,
  windowsPortable: `NetGit-Academy-${APP_VERSION}-win-x64-Portable.exe`,
  linuxDeb: `NetGit-Academy-${APP_VERSION}-linux-amd64.deb`,
  linuxAppImage: `NetGit-Academy-${APP_VERSION}-linux-x86_64.AppImage`,
  linuxTarGz: `NetGit-Academy-${APP_VERSION}-linux-x86_64.tar.gz`,
  offlinePack: 'netgit-academy-offline-pack.json',
  checksums: 'SHA256SUMS.txt',
} as const;
