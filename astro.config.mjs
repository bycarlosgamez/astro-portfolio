// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://bycarlosgamez.com',
  markdown: {
    // High-contrast theme so code comments meet WCAG AA on the dark site.
    shikiConfig: { theme: 'github-dark-high-contrast' },
  },
  redirects: {
    '/case-studies/design-system': '/projects/design-system',
    '/case-studies/form-redesign': '/projects',
    '/projects/form-redesign': '/projects',
    '/experiments/all': '/experiments',
    '/experiments/spacing': '/experiments',
    '/experiments/design-system-files': '/experiments/build-a-folder-for-ai',
  },
});
