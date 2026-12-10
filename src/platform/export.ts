import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
export async function exportCSV(csv: string) {
  if (!await Sharing.isAvailableAsync()) throw new Error('Sharing is unavailable on this device.');
  const file = new File(Paths.cache, 'tymfelt-activities.csv');
  file.write(csv);
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: 'Export Tymfelt activities' });
}
