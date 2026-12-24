import { stage } from './stage.js';
import { makeModel } from '../walker/model.js';
import { makeActing } from '../walker/acting.js';
stage({ name: 'walker', makeModel, makeActing });
