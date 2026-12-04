import {defineConfig} from 'vite';
import motionCanvas from '@motion-canvas/vite-plugin';
import {agentPlugin} from './agent-plugin';
export default defineConfig({plugins: [((motionCanvas as any).default ?? motionCanvas)(), agentPlugin({screenshotDir: './screenshots'})], server: {host: '127.0.0.1', port: 9000}});
