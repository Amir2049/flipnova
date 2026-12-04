import {makeProject} from '@motion-canvas/core';
import './fonts.css';
import {agentClient} from './agent-client';
import howto from './scenes/howto?scene';
import wipe from './scenes/wipe?scene';
export default makeProject({name: 'flippo', plugins: [agentClient()], scenes: [howto, wipe]});
