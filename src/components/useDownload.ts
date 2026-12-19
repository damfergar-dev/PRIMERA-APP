import { useCallback } from 'react'
import { useToast } from './Toast'
import { downloadFile } from '../lib/storage'

/** Descarga un archivo y avisa del resultado con un toast. Devuelve true si se guardó. */
export function useDownload() {
  const toast = useToast()
  return useCallback(
    async (filename: string, content: string | Blob | (() => Promise<Blob>), successMessage: string) => {
      try {
        const data = typeof content === 'function' ? await content() : content
        const result = await downloadFile(filename, data)
        if (result === 'saved') toast.show(successMessage)
        else toast.show('Descarga cancelada.', 'info')
        return result === 'saved'
      } catch (e) {
        console.error(e)
        toast.show(e instanceof Error && e.message ? e.message : 'No se ha podido descargar el archivo.', 'error')
        return false
      }
    },
    [toast],
  )
}
