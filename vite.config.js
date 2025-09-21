import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // لمنع Vite من مسح الكونسول عند كل تحديث، مما يسهل رؤية رسائل Electron
  clearScreen: false,
})
