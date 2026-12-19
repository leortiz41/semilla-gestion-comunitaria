import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // ECharts, ZRender y tslib comparten helpers de ejecución. Mantenerlos
  // juntos evita el ciclo de inicialización que produjo un TypeError en producción.
  // La gráfica sigue cargándose de forma diferida desde el Dashboard.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'graficas', test: /node_modules[\\/](echarts|zrender|tslib)[\\/]/, includeDependenciesRecursively: false },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
  },
});
