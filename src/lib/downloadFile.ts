import { api } from "@/lib/api";
import { saveBlob } from "@/lib/saveBlob";

export async function downloadFile(path: string, name: string): Promise<void> {
  const response = await api.fetchFileContent(path);
  saveBlob(await response.blob(), name);
}
