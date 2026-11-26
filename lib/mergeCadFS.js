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

    const currentFileIds = new Set(
      currentFolder.files.map((file) => file?.id).filter((id) => id != null)
    );
    const newFiles = (Array.isArray(addedFolder?.files) ? addedFolder.files : []).filter((file) => {
      if (file?.id == null) return true;
      if (currentFileIds.has(file.id)) return false;
      currentFileIds.add(file.id);
      return true;
    });
    currentFolder.files = [...newFiles, ...currentFolder.files];
  }

  return {
    ...(existing && typeof existing === 'object' ? existing : {}),
    folders: [...newFolders, ...folders],
  };
}
