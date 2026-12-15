// Where each part of the YEMU repo's documents lives on this site. Links in pulled files go through here.
export const REPO_URL = 'https://github.com/ogshrug/YEMU';

// README.md heading anchors -> site pages
const README = {
  'how-it-works': '/docs/',
  scoring: '/docs/scoring/',
  calibration: '/docs/scoring/#calibration',
  'disk-changes': '/docs/what-a-run-records/#disk-changes',
  'capabilities-capa': '/docs/what-a-run-records/#capabilities-capa',
  'memory-forensics-volatility': '/docs/what-a-run-records/#memory-forensics-volatility',
  'process-dumps': '/docs/what-a-run-records/#process-dumps',
  'network-signatures-suricata': '/docs/what-a-run-records/#network-signatures-suricata',
  'sigma-rules': '/docs/what-a-run-records/#sigma-rules',
  'malware-configurations': '/docs/what-a-run-records/#malware-configurations',
  'syscall-tracing-ebpf': '/docs/what-a-run-records/#syscall-tracing-ebpf',
  screenshots: '/docs/what-a-run-records/#screenshots',
  'https-decryption': '/docs/what-a-run-records/#https-decryption',
  'platform-support': '/docs/install/#platform-support',
  installation: '/docs/install/',
  'where-data-goes': '/docs/where-data-goes/',
  configuration: '/docs/configuration/',
  updates: '/docs/updates-and-rules/',
  'yara-rules': '/docs/updates-and-rules/#yara-rules',
  'yemu-itself': '/docs/updates-and-rules/#yemu-itself',
  'threat-intelligence-abusech': '/docs/threat-intelligence/',
  'online-hash-lookups-virustotal-malwarebazaar':
    '/docs/threat-intelligence/#online-hash-lookups-virustotal-malwarebazaar',
  'preparing-an-analysis-vm': '/docs/prepare-a-vm/',
  'lived-in-guests': '/docs/prepare-a-vm/#lived-in-guests',
  'windows-11-guests': '/docs/windows-guests/',
  'restarting-windows': '/docs/windows-guests/#restarting-windows',
  usage: '/docs/desktop-app/',
  'automated-interactivity': '/docs/interactive-sessions/#automated-interactivity',
  'interactive-sessions': '/docs/interactive-sessions/',
  'command-line-linux-and-windows': '/docs/command-line/',
  archives: '/docs/archives/',
  'analyzing-a-url': '/docs/urls/',
  'similar-samples': '/docs/search/#similar-samples',
  search: '/docs/search/',
  'parallel-analyses': '/docs/command-line/#parallel-analyses',
  exports: '/docs/exports/',
  'anti-evasion': '/docs/anti-evasion/',
  privacy: '/security/#privacy',
  safety: '/security/#safety',
  troubleshooting: '/docs/troubleshooting/',
};

const FILES = {
  'README.md': '/docs/',
  'CHANGELOG.md': '/changelog/',
  'ROADMAP.md': '/roadmap/',
  'SECURITY.md': '/security/#report-a-vulnerability',
  'docs/threat-model.md': '/security/#threat-model',
};

/** The site URL (or GitHub URL) for a link found in `file` of the YEMU repo. */
export function resolveLink(href, file = 'README.md') {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('/')) return href;
  const [path, anchor] = href.split('#');
  const base = file.includes('/') ? file.slice(0, file.lastIndexOf('/') + 1) : '';
  const target = path ? new URL(base + path, 'http://repo/').pathname.slice(1) : file;
  if (target === 'README.md' && anchor) {
    if (README[anchor]) return README[anchor];
    throw new Error(`No page for README.md#${anchor} (linked from ${file}): add it to scripts/lib/links.mjs`);
  }
  if (FILES[target]) return FILES[target];
  return `${REPO_URL}/blob/main/${target}${anchor ? `#${anchor}` : ''}`;
}

/** Rewrites every Markdown link outside code. */
export function rewriteLinks(markdown, file) {
  let fence = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        fence = !fence;
        return line;
      }
      if (fence) return line;
      // code spans are skipped and images keep their path
      return line.replace(/(`[^`]*`)|(!?)\[((?:`[^`]*`|[^\]`])*)\]\(([^()\s]+)\)/g, (match, code, image, label, href) =>
        code || image ? match : `[${label}](${resolveLink(href, file)})`,
      );
    })
    .join('\n');
}
