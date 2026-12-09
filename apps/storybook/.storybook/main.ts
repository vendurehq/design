import path from 'node:path';
import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';

const config: StorybookConfig = {
  stories: ['../../../packages/ui/stories/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-themes', '@storybook/addon-mcp'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  viteFinal(config) {
    config.plugins = [...(config.plugins ?? []), tailwindcss()];
    config.resolve = {
      ...config.resolve,
      alias: {
        ...config.resolve?.alias,
        '@': path.resolve(import.meta.dirname, '../../../packages/ui/src'),
      },
    };
    // The dependency scan misses the JSX runtime. Found late, it makes Vite bundle
    // again while the first page loads, and that page gets two copies of React.
    config.optimizeDeps = {
      ...config.optimizeDeps,
      include: [...(config.optimizeDeps?.include ?? []), 'react/jsx-dev-runtime'],
    };
    // Storybook tells the browser to open the live reload socket on the dev port.
    // Without a port, Vite uses the one in the address bar, so an HTTPS proxy works too.
    if (typeof config.server?.hmr === 'object') {
      delete config.server.hmr.port;
    }
    return config;
  },
};

export default config;
