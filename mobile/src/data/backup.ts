import { Platform } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { AppState, parseBackup } from "../domain/model";
export async function exportBackup(state: AppState) {
  const text = JSON.stringify(state, null, 2),
    filename = `tripora-backup-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(
      new Blob([text], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } else {
    if (!(await Sharing.isAvailableAsync()))
      throw new Error("File sharing is unavailable on this device.");
    const file = new File(Paths.cache, filename);
    file.write(text);
    await Sharing.shareAsync(file.uri, {
      mimeType: "application/json",
      dialogTitle: "Save your Tripora backup",
      UTI: "public.json",
    });
  }
}
export async function chooseBackup(): Promise<AppState | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/json",
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (asset.size && asset.size > 15_000_000)
    throw new Error("Backup exceeds the 15 MB limit.");
  const raw =
    Platform.OS === "web"
      ? await asset.file!.text()
      : await new File(asset.uri).text();
  return parseBackup(raw);
}
