// file: components/file/FileManagerModal.js
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createFileInFolder,
  createFolder,
  deleteFile,
  deleteFolder,
  loadFS,
  mergeCadFS,
  overwriteFile,
  renameFolder,
  saveFS,
loadFSFromServer,
  saveFSToServer,
} from './fsStorage';

function fmt(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(
      2,
      '0'
    )} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

export default function FileManagerModal({
  open,
  mode, // 'save' | 'open'
  onClose,
  getCurrentPayload, // () => payload
  onOpenPayload, // (payload) => void
}) {
  const [fs, setFS] = useState({ folders: [] });
  const [activeFolderId, setActiveFolderId] = useState(null);

  const [newFolderName, setNewFolderName] = useState('');
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(true);
  const [loadError, setLoadError] = useState('');

  const importInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    async function initialize() {
      setBusy(true);
      setLoadError('');
      try {
        const loaded = await loadFS();
        const next = loaded.folders.length > 0 ? loaded : createFolder(loaded, 'default');
        if (!cancelled) {
          setFS(next);
          setActiveFolderId((prev) => prev ?? next.folders[0]?.id ?? null);
        }
      } catch (e) {
        console.error('[loadFS] failed:', e);
        if (!cancelled) setLoadError(`保存データの読み込みに失敗しました：${String(e?.message ?? e)}`);
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    initialize();
    return () => { cancelled = true; };
  }, [open]);

  const folders = fs?.folders ?? [];
  const activeFolder = useMemo(() => {
    const list = fs?.folders ?? [];
    return list.find((f) => f.id === activeFolderId) ?? list[0] ?? null;
  }, [fs, activeFolderId]);
  const files = activeFolder?.files ?? [];

  async function commit(next) {
    setFS(next);
    const r = await saveFS(next);
    if (!r?.ok) alert(`保存に失敗しました：${r?.reason || 'unknown'}`);
    return r.ok;
  }

  async function runBusy(action) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      console.error('[FileManagerModal] failed:', e);
      alert(`操作に失敗しました：${String(e?.message ?? e)}`);
    } finally {
      setBusy(false);
    }
  }

  // ===== Export / Import =====
  function exportJson() {
    try {
      const blob = new Blob([JSON.stringify(fs, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = 'cadsite_fs.json';
      a.click();

      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert('エクスポートに失敗しました');
    }
  }

  async function importJsonText(text) {
    const data = JSON.parse(String(text || '{}'));

    // 最低限の形式チェック
    if (!data || typeof data !== 'object' || !Array.isArray(data.folders)) {
      throw new Error('invalid format');
    }
    // folders[] の最低限の形を補正
    data.folders = data.folders.map((f) => ({
      id: f?.id ?? `folder_${Date.now()}_${Math.floor(Math.random() * 100000)}`,
      name: String(f?.name ?? 'folder'),
      files: Array.isArray(f?.files) ? f.files : [],
    }));

    const saved = await commit(data);
    setActiveFolderId(data?.folders?.[0]?.id ?? null);
    return saved;
  }

  function importJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => runBusy(async () => {
      try {
        if (await importJsonText(reader.result)) alert('インポートしました');
      } catch (e) {
        console.error(e);
        alert('インポート失敗：JSON形式が不正です');
      } finally {
        // 同じファイルを連続で選べるようにリセット
        if (importInputRef.current) importInputRef.current.value = '';
      }
    });
    reader.readAsText(file);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
      onPointerDown={(e) => {
        // 背景タップで閉じる（スマホ対応）
        if (!busy && e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-4xl rounded-xl bg-white shadow-2xl overflow-hidden ring-1 ring-black/10">
        <div className="flex items-center justify-between border-b px-4 py-3 bg-white">
          <div className="font-semibold">{mode === 'save' ? '保存' : '開く'}</div>
          <button className="rounded border px-3 py-1 text-sm hover:bg-gray-50 bg-white" onClick={onClose} disabled={busy} type="button">
            閉じる
          </button>
        </div>

        {loadError ? <div role="alert" className="p-3 text-sm text-red-700">{loadError}</div> : null}
        <fieldset disabled={busy || !!loadError} className="grid grid-cols-1 md:grid-cols-[260px_1fr] min-h-[420px]">
          {/* 左：フォルダ */}
          <div className="border-r p-3 space-y-3 bg-white">
            <div className="text-xs font-semibold text-gray-600">フォルダ</div>

            <div className="space-y-1 max-h-[280px] overflow-auto">
              {folders.map((f) => {
                const active = f.id === (activeFolder?.id ?? null);
                return (
                  <button
                    key={f.id}
                    className={`w-full text-left rounded border px-2 py-2 text-sm ${
                      active ? 'bg-gray-100 border-gray-400' : 'hover:bg-gray-50 bg-white'
                    }`}
                    onClick={() => setActiveFolderId(f.id)}
                    type="button"
                    title="クリックで選択"
                  >
                    <div className="font-semibold truncate">📁 {f.name || 'フォルダ'}</div>
                    <div className="text-[11px] text-gray-500 truncate">files: {(f.files ?? []).length}</div>
                  </button>
                );
              })}
            </div>

            <div className="rounded border p-2 space-y-2 bg-white">
              <div className="text-[11px] text-gray-600 font-semibold">新規フォルダ</div>
              <input
                className="w-full rounded border px-2 py-1 text-sm bg-white"
                placeholder="フォルダ名"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
              />
              <button
                className="w-full rounded border px-2 py-1 text-sm hover:bg-gray-50 bg-white"
                type="button"
                onClick={() => runBusy(async () => {
                  const nm = (newFolderName || '新規フォルダ').trim();
                  const next = createFolder(fs, nm);
                  await commit(next);
                  setNewFolderName('');
                  setActiveFolderId(next.folders?.[0]?.id ?? null);
                })}
              >
                フォルダ作成
              </button>
            </div>

            {activeFolder ? (
              <div className="flex gap-2">
                <button
                  className="flex-1 rounded border px-2 py-1 text-sm hover:bg-gray-50 bg-white"
                  type="button"
                  onClick={() => runBusy(async () => {
                    const nm = window.prompt('フォルダ名を入力', activeFolder.name || '');
                    if (nm == null) return;
                    const next = renameFolder(fs, activeFolder.id, nm.trim() || activeFolder.name);
                    await commit(next);
                  })}
                >
                  名前変更
                </button>
                <button
                  className="flex-1 rounded border px-2 py-1 text-sm hover:bg-gray-50 bg-white"
                  type="button"
                  onClick={() => runBusy(async () => {
                    if (!confirm('このフォルダを削除しますか？（中のファイルも消えます）')) return;
                    const next = deleteFolder(fs, activeFolder.id);
                    await commit(next);
                    setActiveFolderId(next.folders?.[0]?.id ?? null);
                  })}
                >
                  削除
                </button>
              </div>
            ) : null}
          </div>

          {/* 右：ファイル */}
          <div className="p-3 space-y-3 bg-white">
            <div className="flex items-end justify-between gap-3 flex-wrap">
              <div>
                <div className="text-xs font-semibold text-gray-600">ファイル（{activeFolder?.name || ''}）</div>
                <div className="text-[11px] text-gray-500">ブラウザ保存に加え、サーバーと同期して端末間で共有できます</div>
              </div>

              {mode === 'save' ? (
                <div className="flex gap-2 items-end flex-wrap">
                  <div>
                    <div className="text-[11px] text-gray-500 mb-1">ファイル名</div>
                    <input
                      className="w-56 rounded border px-2 py-1 text-sm bg-white"
                      value={fileName}
                      onChange={(e) => setFileName(e.target.value)}
                      placeholder="例）架台_001"
                    />
                  </div>
                  <button
                    className="rounded border px-3 py-2 text-sm hover:bg-gray-50 bg-white"
                    type="button"
                    onClick={() => runBusy(async () => {
                      if (!activeFolder) return;
                      const payload = getCurrentPayload?.();
                      if (!payload) return;

                      const nm = (fileName || '新規ファイル').trim();
                      const next = createFileInFolder(fs, activeFolder.id, nm, payload);
                      if (!(await commit(next))) return;
                      setFileName('');
                      alert('保存しました');
                    })}
                  >
                    新規保存
                  </button>
                </div>
              ) : null}
            </div>

            <div className="rounded border overflow-hidden bg-white">
              <div className="grid grid-cols-[1fr_160px_240px] bg-gray-50 border-b px-3 py-2 text-xs font-semibold text-gray-600">
                <div>名前</div>
                <div>更新</div>
                <div className="text-right">操作</div>
              </div>

              <div className="max-h-[320px] overflow-auto">
                {files.length === 0 ? (
                  <div className="p-3 text-sm text-gray-500">このフォルダにはファイルがありません</div>
                ) : (
                  files.map((f) => (
                    <div
                      key={f.id}
                      className="grid grid-cols-[1fr_160px_240px] items-center px-3 py-2 border-b last:border-b-0 bg-white"
                    >
                      <div className="truncate text-sm font-semibold">{f.name || 'file'}</div>
                      <div className="text-xs text-gray-500">{fmt(f.savedAt)}</div>
                      <div className="flex gap-2 justify-end">
                        {mode === 'open' ? (
                          <button
                            className="rounded border px-2 py-1 text-sm hover:bg-gray-50 bg-white"
                            type="button"
                            onClick={() => {
                              if (!confirm(`「${f.name}」を開きますか？（現在の作業は上書きされません）`)) return;
                              onOpenPayload?.(f.payload);
                              onClose?.();
                            }}
                          >
                            開く
                          </button>
                        ) : null}

                        {mode === 'save' ? (
                          <button
                            className="rounded border px-2 py-1 text-sm hover:bg-gray-50 bg-white"
                            type="button"
                            onClick={() => runBusy(async () => {
                              if (!activeFolder) return;
                              if (!confirm(`「${f.name}」に上書き保存しますか？`)) return;

                              const payload = getCurrentPayload?.();
                              if (!payload) return;

                              const nm = window.prompt('ファイル名（変更するなら入力）', f.name || '');
                              if (nm == null) return;

                              const next = overwriteFile(fs, activeFolder.id, f.id, nm.trim() || f.name, payload);
                              if (await commit(next)) alert('上書き保存しました');
                            })}
                          >
                            上書き
                          </button>
                        ) : null}

                        <button
                          className="rounded border px-2 py-1 text-sm hover:bg-gray-50 bg-white"
                          type="button"
                          onClick={() => runBusy(async () => {
                            if (!activeFolder) return;
                            if (!confirm(`「${f.name}」を削除しますか？`)) return;
                            const next = deleteFile(fs, activeFolder.id, f.id);
                            await commit(next);
                          })}
                        >
                          削除
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Export / Import / Danger */}
            <div className="flex gap-2 flex-wrap items-center">
              <button
                className="rounded border px-3 py-2 text-sm hover:bg-gray-50 bg-white"
                type="button"
                onClick={exportJson}
              >
                エクスポート（JSON）
              </button>

              <label className="rounded border px-3 py-2 text-sm hover:bg-gray-50 bg-white cursor-pointer">
                インポート（JSON）
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => importJsonFile(e.target.files?.[0])}
                />
              </label>

              <button
                className="rounded border px-3 py-2 text-sm hover:bg-gray-50 bg-white"
                type="button"
                onClick={() => runBusy(async () => {
                  if (!confirm('保存データを全消去しますか？')) return;
                  const next = { folders: [] };
                  await commit(next);
                  setActiveFolderId(null);
                })}
              >
                （危険）全消去
              </button>
<button
  className="rounded border px-3 py-2 text-sm hover:bg-gray-50 bg-white"
  type="button"
  onClick={() => runBusy(async () => {
    try {
      const merged = await saveFSToServer(fs);
      setFS(merged);
      const result = await saveFS(merged);
      if (!result?.ok) {
        alert(`サーバーには保存しましたが、この端末の保存に失敗しました：${result?.reason || 'unknown'}`);
        return;
      }
      alert('サーバーへ追加保存しました');
    } catch (e) {
      alert(`サーバ同期失敗: ${String(e?.message ?? e)}`);
    }
  })}
>
  サーバーへ追加保存
</button>

<button
  className="rounded border px-3 py-2 text-sm hover:bg-gray-50 bg-white"
  type="button"
  onClick={() => runBusy(async () => {
    try {
      const remote = await loadFSFromServer();
      const merged = mergeCadFS(remote, fs);
      setFS(merged);
      const result = await saveFS(merged);
      if (!result?.ok) {
        alert(`サーバーのデータは読み込みましたが、この端末への保存に失敗しました：${result?.reason || 'unknown'}`);
        return;
      }
      setActiveFolderId((current) => current ?? merged?.folders?.[0]?.id ?? null);
      alert('サーバーと統合して読み込みました');
    } catch (e) {
      alert(`サーバ読込失敗: ${String(e?.message ?? e)}`);
    }
  })}
>
  サーバーと統合して読み込み
</button>

            </div>
          </div>
        </fieldset>

        <div className="border-t px-4 py-3 text-[11px] text-gray-500 bg-white">
          サーバーへの保存は既存データを消さずに追加します。別の端末では「サーバーと統合して読み込み」を押すと、サーバーと端末内のデータをまとめて表示します。
        </div>
      </div>
    </div>
  );
}