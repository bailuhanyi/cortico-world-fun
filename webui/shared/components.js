import { el, elIn } from '../dom.js';

const TONES = new Set(['neutral', 'accent', 'warm', 'open', 'danger']);
const VARIANTS = new Set(['primary', 'secondary', 'ghost', 'danger']);
const toneClass = (tone) => `fun-ui-tone-${TONES.has(tone) ? tone : 'neutral'}`;
const factory = (doc) => doc ? (tag, props, ...children) => elIn(doc, tag, props, ...children) : el;
const present = (value) => value !== null && value !== undefined && value !== false && value !== '';

export function createBadge(text, tone = 'neutral', doc) {
  return factory(doc)('span', { class: `fun-ui fun-ui-badge ${toneClass(tone)}`, text });
}

export function createActionBar(buttons = [], doc) {
  const node = factory(doc);
  return node('div', { class: 'fun-ui fun-ui-action-bar' }, buttons.map((button) => {
    if (!button || typeof button !== 'object') return null;
    if (typeof button.nodeType === 'number' || typeof button.tagName === 'string') return button;
    const { label, onClick, disabled = false, variant = 'secondary', className = '', ariaLabel } = button;
    return node('button', {
      type: 'button',
      class: `fun-ui-button fun-ui-button-${VARIANTS.has(variant) ? variant : 'secondary'}${className ? ` ${className}` : ''}`,
      text: label,
      onclick: onClick,
      disabled,
      'aria-label': ariaLabel,
    });
  }));
}

export function createCard({ title, subtitle, badge, body, actions, className = '', doc } = {}) {
  const node = factory(doc);
  const actionBar = Array.isArray(actions) ? (actions.length ? createActionBar(actions, doc) : null) : actions;
  return node('section', { class: `fun-ui fun-ui-card${className ? ` ${className}` : ''}` },
    present(title) || present(subtitle) || present(badge)
      ? node('header', { class: 'fun-ui-card-header' },
        present(title) || present(subtitle) ? node('div', { class: 'fun-ui-card-heading' },
          present(title) ? node('h3', { class: 'fun-ui-title', text: title }) : null,
          present(subtitle) ? node('p', { class: 'fun-ui-subtitle', text: subtitle }) : null) : null,
        typeof badge === 'string' || typeof badge === 'number' ? createBadge(badge, 'neutral', doc) : badge)
      : null,
    present(body) ? node('div', { class: 'fun-ui-card-body' }, body) : null,
    present(actionBar) ? node('div', { class: 'fun-ui-card-actions' }, actionBar) : null);
}

export function createEmptyState({ icon, title, description, actionLabel, onAction, doc } = {}) {
  const node = factory(doc);
  return node('div', { class: 'fun-ui fun-ui-empty-state' },
    present(icon) ? node('div', { class: 'fun-ui-empty-icon', 'aria-hidden': 'true' }, icon) : null,
    present(title) ? node('h3', { class: 'fun-ui-title', text: title }) : null,
    present(description) ? node('p', { class: 'fun-ui-description', text: description }) : null,
    present(actionLabel) && typeof onAction === 'function'
      ? node('button', { class: 'fun-ui-button fun-ui-button-primary', type: 'button', text: actionLabel, onclick: onAction })
      : null);
}

export function createBanner(text, tone = 'neutral', doc) {
  return factory(doc)('div', {
    class: `fun-ui fun-ui-banner ${toneClass(tone)}`,
    role: tone === 'danger' ? 'alert' : 'status',
    'aria-atomic': 'true',
    text,
  });
}
