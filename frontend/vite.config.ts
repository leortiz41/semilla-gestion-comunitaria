import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'graficas-render', test: /node_modules[\\/]zrender[\\/]/, includeDependenciesRecursively: false },
            { name: 'graficas-echarts', test: /node_modules[\\/]echarts[\\/]/, includeDependenciesRecursively: false, maxSize: 400000 },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
  },
});
