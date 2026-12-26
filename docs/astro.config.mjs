import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';

export default defineConfig({
  integrations: [
    mermaid(),
    starlight({
      title: 'Weather Starter',
      sidebar: [
        { label: 'Overview', link: '/' },
        { label: 'Getting started', slug: 'getting-started' },
        {
          label: 'Architecture',
          items: [
            { label: 'System architecture', slug: 'architecture' },
            { label: 'Frontend', slug: 'frontend' },
            { label: 'Backend and database', slug: 'backend' },
            { label: 'Weather data', slug: 'weather-data' },
          ],
        },
        { label: 'API reference', slug: 'api' },
        { label: 'Development and testing', slug: 'development' },
      ],
    }),
  ],
});
