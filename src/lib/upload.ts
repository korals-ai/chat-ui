import type { UploadFile } from "@/lib/api";

export async function collectDroppedFiles(
  dataTransfer: DataTransfer,
  basePath = "",
): Promise<File[]> {
  const items = Array.from(dataTransfer.items);
  const walks = await Promise.all(
    items.map((item) => {
      const entry = (
        item as DataTransferItem & {
          webkitGetAsEntry?: () => FileSystemEntry | null;
        }
      ).webkitGetAsEntry?.();
      if (entry) return walkEntry(entry, "");
      const file = item.getAsFile();
      return Promise.resolve(file ? [fileWithPath(file, file.name)] : []);
    }),
  );
  const flat = walks.flat();
  if (!basePath) return flat;
  return flat.map((f) =>
    fileWithPath(f, `${basePath}/${f.webkitRelativePath || f.name}`),
  );
}

function walkEntry(
  entry: FileSystemEntry,
  parentPath: string,
): Promise<File[]> {
  if (entry.isFile) {
    return new Promise<File[]>((resolve) => {
      (entry as FileSystemFileEntry).file((file) => {
        const relative = parentPath ? `${parentPath}/${file.name}` : file.name;
        resolve([fileWithPath(file, relative)]);
      });
    });
  }
  if (entry.isDirectory) {
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    return readAllEntries(reader).then((children) => {
      const thisPath = parentPath ? `${parentPath}/${entry.name}` : entry.name;
      return Promise.all(children.map((c) => walkEntry(c, thisPath))).then(
        (lists) => lists.flat(),
      );
    });
  }
  return Promise.resolve([]);
}

function readAllEntries(
  reader: FileSystemDirectoryReader,
): Promise<FileSystemEntry[]> {
  return new Promise((resolve, reject) => {
    const out: FileSystemEntry[] = [];
    const drain = () => {
      reader.readEntries((entries) => {
        if (!entries.length) resolve(out);
        else {
          out.push(...entries);
          drain();
        }
      }, reject);
    };
    drain();
  });
}

function fileWithPath(file: File, relative: string): File {
  Object.defineProperty(file, "webkitRelativePath", {
    value: relative,
    configurable: true,
  });
  return file;
}

const MIME_EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "image/bmp": ".bmp",
  "image/tiff": ".tiff",
};

export function namePastedFiles(files: File[]): File[] {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  return files.map((f, i) => {
    const generic = !f.name || /^image\.[a-z0-9]+$/i.test(f.name);
    if (!generic) return f;
    const ext = MIME_EXT[f.type] ?? (f.name.match(/\.[a-z0-9]+$/i)?.[0] || "");
    return new File([f], `pasted-${stamp}-${i}${ext}`, { type: f.type });
  });
}

export function filesToUploads(files: File[], baseFolder = ""): UploadFile[] {
  return files.map((f) => {
    const rel = f.webkitRelativePath || f.name;
    const path = baseFolder ? `${baseFolder}/${rel}` : rel;
    return { file: f, path };
  });
}

export function partitionBySize(
  uploads: UploadFile[],
  maxBytes: number,
): { withinLimit: UploadFile[]; oversize: UploadFile[] } {
  const withinLimit: UploadFile[] = [];
  const oversize: UploadFile[] = [];
  for (const u of uploads) {
    (u.file.size > maxBytes ? oversize : withinLimit).push(u);
  }
  return { withinLimit, oversize };
}
