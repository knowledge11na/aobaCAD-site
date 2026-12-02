export function mergeCadFS(existing, additions) {
  const existingFolders = Array.isArray(existing?.folders) ? existing.folders : [];
  const addedFolders = Array.isArray(additions?.folders) ? additions.folders : [];
  const folders = existingFolders.map((folder) => ({
    ...folder,
    files: Array.isArray(folder?.files) ? [...folder.files] : [],
  }));
  const folderById = new Map(folders.map((folder) => [folder.id, folder]));
  const newFolders = [];

  for (const addedFolder of addedFolders) {
    const currentFolder = folderById.get(addedFolder?.id);
    if (!currentFolder) {
      const newFolder = {
        ...addedFolder,
        files: Array.isArray(addedFolder?.files) ? [...addedFolder.files] : [],
      };
      newFolders.push(newFolder);
      folderById.set(newFolder.id, newFolder);
      continue;
    }

    const currentFileIndexes = new Map(
      currentFolder.files.map((file, index) => [file?.id, index]).filter(([id]) => id != null)
    );
    const newFiles = [];
    const newFileIndexes = new Map();
    for (const file of Array.isArray(addedFolder?.files) ? addedFolder.files : []) {
      const currentIndex = file?.id == null ? undefined : currentFileIndexes.get(file.id);
      const newIndex = file?.id == null ? undefined : newFileIndexes.get(file.id);
      if (currentIndex !== undefined || newIndex !== undefined) {
        const files = currentIndex !== undefined ? currentFolder.files : newFiles;
        const index = currentIndex !== undefined ? currentIndex : newIndex;
        if ((Number(file.savedAt) || 0) > (Number(files[index]?.savedAt) || 0)) {
          files[index] = file;
        }
      } else {
        if (file?.id != null) newFileIndexes.set(file.id, newFiles.length);
        newFiles.push(file);
      }
    }
    currentFolder.files = [...newFiles, ...currentFolder.files];
  }

  return {
    ...(existing && typeof existing === 'object' ? existing : {}),
    folders: [...newFolders, ...folders],
  };
}
