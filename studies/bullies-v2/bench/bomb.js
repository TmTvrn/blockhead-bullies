import { stage } from './stage.js';
import { makeModel } from '../bomb/model.js';
import { makeActing } from '../bomb/acting.js';
stage({ name: 'bomb', makeModel, makeActing });
