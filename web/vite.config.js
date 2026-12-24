import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { assetVersion } from './asset-version.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), assetVersion()],
  // Away from public/assets, whose addresses get a stamp.
  build: { assetsDir: 'app' },
})
