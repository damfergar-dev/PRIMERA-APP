import { useRef, useState } from 'react'
import { Download, Monitor, Moon, RotateCcw, Sun, Trash2, Upload } from 'lucide-react'
import { Button, Card, Toggle } from '../components/ui'
import { useConfirm } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { buildExport, downloadFile, parseImport } from '../lib/storage'
import { fileDate } from '../lib/format'
import type { ThemePreference } from '../lib/types'

export default function SettingsPage() {
  const store = useStore()
  const { settings, updateSettings, history } = store
  const confirm = useConfirm()
  const toast = useToast()
  const [name, setName] = useState(settings.name)
  const [nameError, setNameError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const saveName = () => {
    const v = name.trim()
    if (v.length > 40) {
      setNameError('El nombre puede tener como máximo 40 caracteres.')
      return
    }
    setNameError('')
    if (v !== settings.name) {
      updateSettings({ name: v })
      toast.show(v ? 'Nombre guardado.' : 'Nombre eliminado.')
    }
  }

  const exportAll = () => {
    downloadFile(`personalidad-360-datos-${fileDate(new Date().toISOString())}.json`, JSON.stringify(buildExport(history, settings), null, 2))
    toast.show('Datos exportados en JSON.')
  }

  const onImport = async (file: File) => {
    try {
      if (file.size > 5_000_000) throw new Error('El archivo es demasiado grande.')
      const { assessments } = parseImport(await file.text())
      if (assessments.length === 0) {
        toast.show('El archivo no contiene evaluaciones.', 'info')
        return
      }
      const ok = await confirm({
        title: 'Importar evaluaciones',
        message: `Se añadirán ${assessments.length} ${assessments.length === 1 ? 'evaluación' : 'evaluaciones'} a tu historial. Las que ya existan no se duplicarán y no se modificará ninguna evaluación actual.`,
        confirmLabel: 'Importar',
      })
      if (!ok) return
      const { added, skipped } = store.importAssessments(assessments)
      toast.show(`${added} ${added === 1 ? 'evaluación importada' : 'evaluaciones importadas'}${skipped ? ` · ${skipped} ya existían` : ''}.`)
    } catch (e) {
      toast.show(e instanceof Error ? e.message : 'No se ha podido importar el archivo.', 'error')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const deleteHistory = async () => {
    const ok = await confirm({
      title: '¿Eliminar todo el historial?',
      message: `Se eliminarán ${history.length} ${history.length === 1 ? 'evaluación' : 'evaluaciones'} de este dispositivo. Tus ajustes se conservarán. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar historial',
      tone: 'danger',
      typeToConfirm: 'ELIMINAR',
    })
    if (!ok) return
    store.clearHistory()
    toast.show('Historial eliminado.')
  }

  const reset = async () => {
    const ok = await confirm({
      title: '¿Restablecer la aplicación?',
      message: 'Se borrarán todas las evaluaciones, el test en curso y tus ajustes (nombre, tema y preferencias). La aplicación volverá a su estado inicial. Esta acción no se puede deshacer.',
      confirmLabel: 'Restablecer todo',
      tone: 'danger',
      typeToConfirm: 'RESTABLECER',
    })
    if (!ok) return
    store.resetApp()
    setName('')
    toast.show('La aplicación se ha restablecido.')
    navigate('/', { force: true })
  }

  const themes: Array<{ id: ThemePreference; label: string; icon: typeof Sun }> = [
    { id: 'light', label: 'Claro', icon: Sun },
    { id: 'dark', label: 'Oscuro', icon: Moon },
    { id: 'system', label: 'Sistema', icon: Monitor },
  ]

  return (
    <div className="mx-auto max-w-3xl pt-8 sm:pt-12">
      <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">Configuración</p>
      <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Ajustes</h1>
      {!store.storageOk && (
        <p className="mt-4 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-ink" role="alert">
          Este navegador no permite guardar datos locales (por ejemplo, en modo privado). Tus resultados no se conservarán al cerrar la página.
        </p>
      )}

      <Card className="mt-8 p-6">
        <h2 className="text-base font-semibold text-ink">Perfil</h2>
        <p className="mt-0.5 text-[13px] text-ink-3">Tu nombre aparece en la pantalla de inicio, en los informes y en el PDF. Es opcional.</p>
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault()
            saveName()
          }}
        >
          <label htmlFor="name" className="sr-only">
            Nombre
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={saveName}
            placeholder="Tu nombre"
            maxLength={60}
            aria-invalid={!!nameError}
            aria-describedby={nameError ? 'name-err' : undefined}
            className={`h-10 flex-1 rounded-xl border bg-surface-2 px-3.5 text-sm text-ink outline-none placeholder:text-ink-3 focus:border-accent ${nameError ? 'border-danger' : 'border-line-strong'}`}
          />
          <Button type="submit">Guardar</Button>
        </form>
        {nameError && (
          <p id="name-err" className="mt-2 text-xs text-danger">
            {nameError}
          </p>
        )}
      </Card>

      <Card className="mt-4 p-6">
        <h2 className="text-base font-semibold text-ink">Apariencia</h2>
        <div className="mt-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tema">
          {themes.map((t) => {
            const active = settings.theme === t.id
            return (
              <button
                key={t.id}
                role="radio"
                aria-checked={active}
                onClick={() => updateSettings({ theme: t.id })}
                className={`flex flex-col items-center gap-2 rounded-xl border px-3 py-4 text-sm font-medium transition-colors ${
                  active ? 'border-accent bg-accent-soft text-accent-soft-ink ring-1 ring-accent' : 'border-line text-ink-2 hover:bg-surface-2'
                }`}
              >
                <t.icon className="size-5" aria-hidden />
                {t.label}
              </button>
            )
          })}
        </div>
        <div className="mt-2 divide-y divide-line">
          <Toggle
            id="reduce-motion"
            label="Reducir animaciones"
            description="Desactiva transiciones y animaciones de los gráficos."
            checked={settings.reduceMotion}
            onChange={(v) => updateSettings({ reduceMotion: v })}
          />
          <Toggle
            id="numeric"
            label="Mostrar puntuaciones numéricas"
            description="Si lo desactivas, las tarjetas del informe muestran solo el nivel descriptivo (los gráficos mantienen su escala)."
            checked={settings.showNumericScores}
            onChange={(v) => updateSettings({ showNumericScores: v })}
          />
        </div>
      </Card>

      <Card className="mt-4 p-6">
        <h2 className="text-base font-semibold text-ink">Cuestionario</h2>
        <div className="divide-y divide-line">
          <Toggle
            id="auto-advance"
            label="Avance automático"
            description="Pasa a la siguiente pregunta al elegir una respuesta."
            checked={settings.autoAdvance}
            onChange={(v) => updateSettings({ autoAdvance: v })}
          />
          <Toggle
            id="show-dim"
            label="Mostrar la dimensión evaluada"
            description="Indica a qué dimensión pertenece cada pregunta. Ocultarla puede ayudarte a responder con más espontaneidad."
            checked={settings.showDimensionInTest}
            onChange={(v) => updateSettings({ showDimensionInTest: v })}
          />
        </div>
      </Card>

      <Card className="mt-4 p-6">
        <h2 className="text-base font-semibold text-ink">Tus datos</h2>
        <p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">
          Todo se guarda únicamente en este navegador (almacenamiento local). Nada se envía a ningún servidor. Si borras los datos del navegador, se
          perderán: exporta una copia de seguridad de vez en cuando.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line p-4">
            <p className="text-sm font-medium text-ink">Exportar datos</p>
            <p className="mt-0.5 text-xs text-ink-3">
              {history.length} {history.length === 1 ? 'evaluación' : 'evaluaciones'} y ajustes en un archivo JSON.
            </p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={exportAll} icon={<Download className="size-3.5" />}>
              Exportar JSON
            </Button>
          </div>
          <div className="rounded-xl border border-line p-4">
            <p className="text-sm font-medium text-ink">Importar copia</p>
            <p className="mt-0.5 text-xs text-ink-3">Añade evaluaciones desde una exportación anterior.</p>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])}
              aria-label="Seleccionar archivo JSON para importar"
            />
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => fileRef.current?.click()} icon={<Upload className="size-3.5" />}>
              Importar JSON
            </Button>
          </div>
        </div>
      </Card>

      <Card className="mt-4 border-danger/30 p-6">
        <h2 className="text-base font-semibold text-ink">Zona de borrado</h2>
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-ink">Eliminar todo el historial</p>
              <p className="text-xs text-ink-3">Borra todas las evaluaciones. Conserva tus ajustes.</p>
            </div>
            <Button variant="secondary" size="sm" onClick={deleteHistory} disabled={history.length === 0} icon={<Trash2 className="size-3.5" />}>
              Eliminar historial
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <div>
              <p className="text-sm font-medium text-ink">Restablecer la aplicación</p>
              <p className="text-xs text-ink-3">Borra evaluaciones, test en curso y ajustes.</p>
            </div>
            <Button variant="danger" size="sm" onClick={reset} icon={<RotateCcw className="size-3.5" />}>
              Restablecer
            </Button>
          </div>
        </div>
      </Card>

      <p className="mt-8 text-center text-xs text-ink-3">
        <button onClick={() => navigate('/metodologia')} className="font-medium text-accent hover:underline">
          Metodología, privacidad y limitaciones
        </button>
      </p>
    </div>
  )
}
