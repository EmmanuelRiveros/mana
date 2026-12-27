/** Guarda un texto como archivo en el dispositivo. */
export function downloadJson(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Safari empieza la descarga un momento después del clic.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
