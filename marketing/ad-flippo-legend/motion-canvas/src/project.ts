import {makeProject} from '@motion-canvas/core';
import './fonts.css';
import {agentClient} from './agent-client';
import hook1 from './scenes/hook1?scene';
import hook from './scenes/hook?scene';
import howto from './scenes/howto?scene';
import wipe from './scenes/wipe?scene';
export default makeProject({name: 'flippo', plugins: [agentClient()], scenes: [hook1, hook, howto, wipe]});
