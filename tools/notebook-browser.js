import { previewCall } from './notebook-preview-adapter.js';
import { notebookView } from '../webui/story/panel.js';
import { STYLES } from '../webui/story/styles.js';

const companionDemo = typeof __COMPANION_DEMO__ !== 'undefined' && __COMPANION_DEMO__ === true;
const style = document.createElement('style');
style.textContent = STYLES;
document.head.appendChild(style);
const panel = notebookView(companionDemo ? previewCall({ simulateCompanion: true }) : previewCall(), null, true);
document.querySelector('main').appendChild(panel.root);
void panel.open();
