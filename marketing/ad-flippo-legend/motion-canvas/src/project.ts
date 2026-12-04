import {makeProject} from '@motion-canvas/core';
import './fonts.css';
import {agentClient} from './agent-client';
import hook from './scenes/hook?scene';
import howto from './scenes/howto?scene';
import wipe from './scenes/wipe?scene';
export default makeProject({name: 'flippo', plugins: [agentClient()], scenes: [hook, howto, wipe]});
