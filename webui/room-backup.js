import { elIn } from './dom.js';

// 保留旧版 format 1 JSON。无下载能力的宿主可以手动复制。
export function downloadRoomBackup(doc, data) {
  const text = JSON.stringify(data, null, 2);
  let url;
  try {
    url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const link = doc.createElement('a');
    link.href = url;
    link.download = 'fish-home-export.json';
    link.click();
    return '';
  } catch {
    return text;
  } finally {
    if (url) setTimeout(() => URL.revokeObjectURL?.(url), 0);
  }
}

async function copyRoomBackupText(doc, text) {
  const clipboard = doc?.defaultView?.navigator?.clipboard ?? globalThis.navigator?.clipboard;
  if (typeof clipboard?.writeText !== 'function') return false;
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function roomBackupControl(ctx) {
  const doc = ctx.root.ownerDocument;
  const node = (tag, attrs, ...children) => elIn(doc, tag, attrs, ...children);
  const status = node('div', { role: 'status', class: 'fun-note' });
  const output = node('div', { class: 'fun-room-backup-json' });
  const downloadButton = node('button', { type: 'button', text: '导出房间备份' });
  const showButton = node('button', { type: 'button', text: '显示／复制 JSON' });
  let busy = false;

  const setBusy = (value) => {
    busy = value;
    downloadButton.disabled = value;
    showButton.disabled = value;
  };

  const fetchBackup = async () => {
    const data = await ctx.invoke('exportRoom', []);
    if (ctx.signal?.aborted) return null;
    if (!data?.ok || data.format !== 1 || !data.room) throw new Error(data?.error || '无法读取房间备份。');
    return data;
  };

  const showJson = (text) => {
    const field = node('textarea', { readonly: true, rows: 6, 'aria-label': '房间备份 JSON' });
    field.value = text;
    const copyButton = node('button', { type: 'button', text: '复制 JSON' });
    copyButton.addEventListener('click', async () => {
      const copied = await copyRoomBackupText(doc, field.value);
      if (ctx.signal?.aborted) return;
      if (!copied) {
        field.focus?.();
        field.select?.();
      }
      status.textContent = copied
        ? '已复制房间备份 JSON。'
        : '已显示房间备份 JSON，请手动全选复制并保存为 .json 文件。';
    });
    output.replaceChildren(node('div', { class: 'fun-bar' }, copyButton), field);
    return field;
  };

  downloadButton.addEventListener('click', async () => {
    if (busy) return;
    setBusy(true);
    status.textContent = '正在读取房间与快照…';
    output.replaceChildren();
    try {
      const data = await fetchBackup();
      if (!data) return;
      const fallback = downloadRoomBackup(doc, data);
      if (fallback) {
        status.textContent = [data.warning, '请复制下方内容，保存为 JSON 文件。'].filter(Boolean).join(' ');
        showJson(fallback);
      } else {
        status.textContent = [data.warning, '已请求下载房间备份。'].filter(Boolean).join(' ');
      }
    } catch (error) {
      status.textContent = error?.message || '导出失败，请保留原文件。';
    } finally {
      if (!ctx.signal?.aborted) setBusy(false);
    }
  });

  showButton.addEventListener('click', async () => {
    if (busy) return;
    setBusy(true);
    status.textContent = '正在读取房间与快照…';
    try {
      const data = await fetchBackup();
      if (!data) return;
      const text = JSON.stringify(data, null, 2);
      const field = showJson(text);
      const copied = await copyRoomBackupText(doc, text);
      if (ctx.signal?.aborted) return;
      if (!copied) {
        field.focus?.();
        field.select?.();
      }
      status.textContent = [
        data.warning,
        copied ? '已复制房间备份 JSON。' : '已显示房间备份 JSON，请手动全选复制并保存为 .json 文件。',
      ].filter(Boolean).join(' ');
    } catch (error) {
      status.textContent = error?.message || '导出失败，请保留原文件。';
    } finally {
      if (!ctx.signal?.aborted) setBusy(false);
    }
  });

  return node('details', { class: 'fun fun-room-backup' },
    node('summary', { text: '旧房间备份' }),
    node('p', { class: 'fun-note', text: '包含房间布局、备注、心愿、快照和图片引用。换设备请另存 fun/home/art/ 里的原图。行程与故事需另行备份。' }),
    node('div', { class: 'fun-bar' }, downloadButton, showButton),
    status,
    output);
}
