// Whose voice is it? A fighter speaks with the head he has on: a mixed one with that of the fighter his head comes from. The sounds are
// called <event>_<head> in the manifest (tools/audio/build_audio.py, "voices"); without one of his own he has the common one.
import { partOf } from './mix.js';
export const voiceOf = (f) => partOf(f.charKey, 'h');
