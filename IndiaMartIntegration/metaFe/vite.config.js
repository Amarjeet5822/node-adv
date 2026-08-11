import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
  host: '0.0.0.0',
    allowedHosts: [
      'leachy-grumpily-gita.ngrok-free.dev',
      "e0b4-2409-40e3-3ce-abea-4a56-6860-4ce2-9335.ngrok-free.app "
    ],
  },
})
// import { defineConfig } from 'vite'
// import react from '@vitejs/plugin-react'

// export default defineConfig({
//   plugins: [react()],
//   server: {
//     port: 5173,
//     host: true,
//     // Allow all hosts including ngrok tunnels
//     allowedHosts: 'all',
//     // Configure HMR to work behind ngrok
//     hmr: {
//       clientPort: 443, // Force the client to connect via port 443 (HTTPS) for wss://
//       // Optional: if still failing, you might need to specify the exact host
//       // host: 'empty-query-rippling.ngrok-free.dev'
//     },
//   },
// })