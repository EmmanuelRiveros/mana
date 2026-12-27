/** Copia un texto. Devuelve si se pudo. */
export async function copyText(text: string): Promise<boolean> {
  try {
    // Falta fuera de HTTPS y en navegadores viejos, y puede estar bloqueado en los que se abren dentro de otra app.
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Se intenta de la otra forma.
  }
  return copyWithSelection(text);
}

/** La forma antigua: seleccionar el texto en un campo que no se ve y pedirle al navegador que lo copie. */
function copyWithSelection(text: string): boolean {
  const focused = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  // Con 16 px, iOS no acerca la pantalla al enfocarlo.
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  // Con un panel abierto, lo que queda fuera de él no puede recibir el foco.
  (focused?.closest('dialog') ?? document.body).append(field);
  field.focus({ preventScroll: true });
  field.setSelectionRange(0, text.length);
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    // Quien llama avisa de que no se pudo.
  }
  field.remove();
  if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  return copied;
}
