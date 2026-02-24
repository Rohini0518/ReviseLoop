import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  
  // --- KEEPING YOUR EXISTING CONFIGURATION ---
  optimizeDeps: {
    exclude: ['lucide-react'],
  },

  // --- ADDING PRODUCTION BUILD OPTIMIZATIONS ---
  build: {
    // This tells the builder to chop up the big file
    rollupOptions: {
      output: {
        manualChunks: {
          // Chunk 1: React Core (The Engine)
          vendor: ['react', 'react-dom'],
          
          // Chunk 2: Supabase (The Database Connection)
          supabase: ['@supabase/supabase-js'],
          
          // Chunk 3: Icons (These are heavy!)
          icons: ['lucide-react']
        }
      }
    },
    // Increase the warning limit slightly so it doesn't annoy you for 501kb files
    chunkSizeWarningLimit: 1000, 
  }
});