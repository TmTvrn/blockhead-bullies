import { stage } from './stage.js';
import { makeModel } from '../saw/model.js';
import { makeActing } from '../saw/acting.js';
stage({ name: 'saw', makeModel, makeActing });
