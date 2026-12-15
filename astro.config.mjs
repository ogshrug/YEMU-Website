import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const SITE_REPO = 'https://github.com/ogshrug/YEMU-Website';

// Astro is pinned to 7.3.8, the newest version that runs on Node 22.12 to 22.21 (see README.md).
export default defineConfig({
  site: 'https://yemu.armaanguha.com',
  trailingSlash: 'always',
  compressHTML: true, // keeps the space where a line break separates words from a link
  integrations: [
    starlight({
      title: 'YEMU',
      description: 'YEMU is a local malware analysis sandbox for Linux and Windows.',
      favicon: '/favicon.svg',
      head: [
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
        { tag: 'meta', attrs: { property: 'og:image', content: 'https://yemu.armaanguha.com/og.png' } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: 'YEMU: run suspicious files in a throwaway VM' } },
        { tag: 'meta', attrs: { name: 'twitter:image', content: 'https://yemu.armaanguha.com/og.png' } },
      ],
      editLink: { baseUrl: `${SITE_REPO}/edit/main/` },
      customCss: ['./src/styles/fonts.css', './src/styles/tokens.css', './src/styles/docs.css'],
      components: {
        Header: './src/components/DocsHeader.astro',
        Footer: './src/components/DocsFooter.astro',
        PageTitle: './src/components/DocsPageTitle.astro',
        MobileMenuFooter: './src/components/DocsMobileMenuFooter.astro',
      },
      expressiveCode: {
        themes: ['vitesse-dark'],
        useStarlightUiThemeColors: false,
        defaultProps: { frame: 'none' },
        styleOverrides: {
          codeBackground: '#121212',
          borderColor: '#2e2e2e',
          borderRadius: '0',
          codeFontFamily: 'var(--font-mono)',
          uiFontFamily: 'var(--font-sans)',
          frames: {
            terminalBackground: '#121212',
            terminalTitlebarBackground: '#1c1c1c',
            terminalTitlebarBorderBottomColor: '#2e2e2e',
            editorTabBarBackground: '#1c1c1c',
            editorActiveTabBackground: '#121212',
            frameBoxShadowCssValue: 'none',
          },
        },
      },
      sidebar: [
        { label: 'Overview', slug: 'docs' },
        {
          label: 'Getting started',
          items: ['docs/install', 'docs/prepare-a-vm', 'docs/first-analysis'],
        },
        {
          label: 'Guides',
          items: [
            'docs/desktop-app',
            'docs/command-line',
            'docs/windows-guests',
            'docs/interactive-sessions',
            'docs/urls',
            'docs/real-internet',
            'docs/archives',
            'docs/exports',
            'docs/search',
          ],
        },
        {
          label: 'Reference',
          items: [
            'docs/scoring',
            'docs/what-a-run-records',
            'docs/anti-evasion',
            'docs/configuration',
            'docs/updates-and-rules',
            'docs/threat-intelligence',
            'docs/where-data-goes',
            'docs/troubleshooting',
          ],
        },
        { label: 'Project', items: ['security', 'changelog', 'roadmap'] },
      ],
    }),
  ],
});
