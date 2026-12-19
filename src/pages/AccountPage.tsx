import { useState, type FormEvent } from 'react'
import { CloudCheck, Eye, EyeOff, KeyRound, LogOut, Mail, ShieldCheck, Trash2, UserRound } from 'lucide-react'
import { Button, Card } from '../components/ui'
import { useConfirm } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { loadCloud } from '../lib/cloud'
import { navigate } from '../lib/router'
import { useStore } from '../lib/store'
import { formatDate } from '../lib/format'

type Tab = 'entrar' | 'registro' | 'recuperar'

export function GoogleIcon({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

const inputCls =
  'h-11 w-full rounded-xl border border-line-strong bg-surface-2 px-3.5 text-[15px] text-ink outline-none placeholder:text-ink-3 focus:border-accent aria-[invalid=true]:border-danger'

export default function AccountPage() {
  const store = useStore()
  if (!store.cloudEnabled) return <NotConfigured />
  if (!store.authReady)
    return (
      <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-label="Cargando">
        <div className="size-6 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
      </div>
    )
  return store.user ? <MyAccount /> : <AuthForms />
}

function NotConfigured() {
  return (
    <div className="mx-auto max-w-xl pt-16">
      <Card className="p-8 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <UserRound className="size-5" aria-hidden />
        </div>
        <h1 className="text-lg font-semibold text-ink">Las cuentas aún no están activadas</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">
          Esta instalación de Personalidad 360 funciona en modo invitado: tus datos se guardan en este navegador. Para activar el registro de
          usuarios hay que conectar la app a un proyecto de Firebase (las instrucciones están en el README del proyecto).
        </p>
        <Button className="mt-6" onClick={() => navigate('/')}>
          Volver al inicio
        </Button>
      </Card>
    </div>
  )
}

function AuthForms() {
  const store = useStore()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('registro')
  const [name, setName] = useState(store.settings.name)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState<'form' | 'google' | null>(null)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!emailOk) return setError('Escribe un correo electrónico válido.')
    if (tab !== 'recuperar' && password.length < (tab === 'registro' ? 8 : 1))
      return setError(tab === 'registro' ? 'La contraseña debe tener al menos 8 caracteres.' : 'Escribe tu contraseña.')
    setBusy('form')
    const cloud = await loadCloud()
    try {
      if (tab === 'registro') {
        // El nombre se guarda antes para que se copie a la cuenta al crearla.
        if (name.trim()) store.updateSettings({ name: name.trim() })
        await cloud.signUp(email, password, name)
        toast.show('Cuenta creada. Te hemos enviado un correo para verificar tu dirección.')
        navigate('/', { force: true })
      } else if (tab === 'entrar') {
        await cloud.signIn(email, password)
        toast.show('Sesión iniciada.')
        navigate('/', { force: true })
      } else {
        await cloud.resetPassword(email)
        setSent(true)
      }
    } catch (err) {
      setError(cloud.authErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const google = async () => {
    setError('')
    setBusy('google')
    const cloud = await loadCloud()
    try {
      await cloud.signInWithGoogle()
      toast.show('Sesión iniciada con Google.')
      navigate('/', { force: true })
    } catch (err) {
      setError(cloud.authErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const switchTab = (t: Tab) => {
    setTab(t)
    setError('')
    setSent(false)
  }

  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 pt-10 sm:pt-16 lg:grid-cols-2">
      <div className="anim-fade-up hidden lg:block">
        <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">Tu cuenta</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink">Tu evolución, siempre contigo</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-2">
          Con una cuenta, tus evaluaciones, tu plan y tu seguimiento diario se guardan de forma segura y puedes continuar desde el móvil, la tablet
          o el ordenador.
        </p>
        <ul className="mt-8 space-y-4 text-sm text-ink-2">
          {[
            [CloudCheck, 'Sincronización entre dispositivos', 'Empieza un test en el móvil y termínalo en el ordenador.'],
            [ShieldCheck, 'Privado', 'Solo tú puedes ver tus datos. Puedes exportarlos o eliminar tu cuenta cuando quieras.'],
            [KeyRound, 'Acceso sencillo', 'Con tu correo y contraseña o con tu cuenta de Google.'],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof CloudCheck
            return (
              <li key={t as string} className="flex gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-accent">
                  <I className="size-4" aria-hidden />
                </span>
                <span>
                  <span className="block font-medium text-ink">{t as string}</span>
                  {d as string}
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      <Card className="anim-fade-up mx-auto w-full max-w-md p-6 sm:p-8">
        {tab !== 'recuperar' ? (
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-surface-2 p-1" role="tablist" aria-label="Acceso">
            {(
              [
                ['registro', 'Crear cuenta'],
                ['entrar', 'Iniciar sesión'],
              ] as const
            ).map(([t, label]) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => switchTab(t)}
                className={`rounded-lg py-2 text-sm font-medium transition-colors ${tab === t ? 'bg-surface text-ink shadow-card' : 'text-ink-3 hover:text-ink'}`}
              >
                {label}
              </button>
            ))}
          </div>
        ) : (
          <div className="mb-6">
            <h1 className="text-lg font-semibold text-ink">Recuperar contraseña</h1>
            <p className="mt-1 text-sm text-ink-2">Te enviaremos un enlace para crear una contraseña nueva.</p>
          </div>
        )}

        {tab !== 'recuperar' && (
          <>
            <Button variant="secondary" size="lg" className="w-full" onClick={google} loading={busy === 'google'} disabled={busy !== null} icon={<GoogleIcon />}>
              Continuar con Google
            </Button>
            <div className="my-5 flex items-center gap-3 text-xs text-ink-3">
              <span className="h-px flex-1 bg-line" /> o con tu correo <span className="h-px flex-1 bg-line" />
            </div>
          </>
        )}

        {sent ? (
          <div className="rounded-xl border border-success/30 bg-success-soft p-4 text-sm text-ink" role="status">
            Si existe una cuenta con <strong>{email.trim()}</strong>, recibirás un correo con instrucciones en unos minutos. Revisa también la carpeta de spam.
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            {tab === 'registro' && (
              <label className="block text-sm font-medium text-ink">
                Nombre <span className="font-normal text-ink-3">(opcional)</span>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" className={`${inputCls} mt-1.5`} placeholder="Cómo quieres que te llamemos" />
              </label>
            )}
            <label className="block text-sm font-medium text-ink">
              Correo electrónico
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                inputMode="email"
                required
                aria-invalid={!!error && !emailOk}
                className={`${inputCls} mt-1.5`}
                placeholder="tu@correo.com"
              />
            </label>
            {tab !== 'recuperar' && (
              <label className="block text-sm font-medium text-ink">
                <span className="flex items-center justify-between">
                  Contraseña
                  {tab === 'entrar' && (
                    <button type="button" onClick={() => switchTab('recuperar')} className="text-xs font-medium text-accent hover:underline">
                      ¿La has olvidado?
                    </button>
                  )}
                </span>
                <span className="relative mt-1.5 block">
                  <input
                    type={show ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={tab === 'registro' ? 'new-password' : 'current-password'}
                    required
                    minLength={tab === 'registro' ? 8 : undefined}
                    className={`${inputCls} pr-11`}
                    placeholder={tab === 'registro' ? 'Mínimo 8 caracteres' : 'Tu contraseña'}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-ink-3 hover:text-ink"
                    aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </span>
              </label>
            )}
            {error && (
              <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" className="w-full" loading={busy === 'form'} disabled={busy !== null} icon={tab === 'recuperar' ? <Mail className="size-4" /> : undefined}>
              {tab === 'registro' ? 'Crear cuenta' : tab === 'entrar' ? 'Iniciar sesión' : 'Enviar enlace'}
            </Button>
          </form>
        )}

        {tab === 'recuperar' && (
          <button onClick={() => switchTab('entrar')} className="mt-4 w-full text-center text-sm font-medium text-accent hover:underline">
            Volver a iniciar sesión
          </button>
        )}
        <p className="mt-6 text-center text-xs leading-relaxed text-ink-3">
          También puedes{' '}
          <button onClick={() => navigate('/')} className="font-medium text-ink-2 underline-offset-2 hover:underline">
            seguir sin cuenta
          </button>
          : tus datos se guardarán solo en este navegador.
        </p>
      </Card>
    </div>
  )
}

function MyAccount() {
  const store = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const user = store.user!
  const [busy, setBusy] = useState<string | null>(null)
  const viaGoogle = user.providers.includes('google.com')

  const signOut = async () => {
    setBusy('out')
    try {
      await store.signOut()
      toast.show('Has cerrado sesión.')
      navigate('/', { force: true })
    } finally {
      setBusy(null)
    }
  }

  const resend = async () => {
    setBusy('verify')
    const cloud = await loadCloud()
    try {
      await cloud.resendVerification()
      toast.show('Correo de verificación enviado.')
    } catch (e) {
      toast.show(cloud.authErrorMessage(e), 'error')
    } finally {
      setBusy(null)
    }
  }

  const remove = async () => {
    const ok = await confirm({
      title: '¿Eliminar tu cuenta?',
      message:
        'Se eliminarán tu cuenta y todos sus datos: evaluaciones, plan, check-ins, diario y mini-tests. Si quieres conservarlos, exporta antes una copia desde Ajustes. Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar cuenta',
      tone: 'danger',
      typeToConfirm: 'ELIMINAR',
    })
    if (!ok) return
    setBusy('delete')
    const cloud = await loadCloud()
    try {
      await store.deleteAccount()
      toast.show('Tu cuenta y tus datos se han eliminado.')
      navigate('/', { force: true })
    } catch (e) {
      toast.show(cloud.authErrorMessage(e), 'error')
    } finally {
      setBusy(null)
    }
  }

  const initials = (user.displayName || user.email || '?').trim().slice(0, 1).toUpperCase()
  return (
    <div className="mx-auto max-w-2xl pt-8 sm:pt-12">
      <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">Cuenta</p>
      <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Tu cuenta</h1>

      <Card className="mt-8 p-6">
        <div className="flex items-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-xl font-semibold text-accent-ink" aria-hidden>
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-ink">{store.settings.name || user.displayName || 'Sin nombre'}</p>
            <p className="truncate text-sm text-ink-2">{user.email}</p>
            <p className="mt-0.5 text-xs text-ink-3">
              {viaGoogle ? 'Acceso con Google' : 'Acceso con correo y contraseña'}
              {user.createdAt && ` · desde el ${formatDate(user.createdAt)}`}
            </p>
          </div>
        </div>
        {!viaGoogle && !user.emailVerified && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-2 px-4 py-3 text-sm">
            <span className="text-ink-2">Tu correo aún no está verificado.</span>
            <Button size="sm" variant="secondary" onClick={resend} loading={busy === 'verify'}>
              Reenviar verificación
            </Button>
          </div>
        )}
        <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-5 text-center">
          {[
            ['Evaluaciones', store.history.length],
            ['Check-ins', store.checkins.length],
            ['Entradas de diario', store.journal.length],
          ].map(([k, v]) => (
            <div key={k}>
              <dd className="tabular text-2xl font-semibold text-ink">{v}</dd>
              <dt className="text-xs text-ink-3">{k}</dt>
            </div>
          ))}
        </dl>
      </Card>

      {store.syncError && (
        <p className="mt-4 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-ink" role="alert">
          {store.syncError}
        </p>
      )}

      <Card className="mt-4 divide-y divide-line">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="text-sm font-medium text-ink">Nombre, tema y preferencias</p>
            <p className="text-xs text-ink-3">Se guardan en tu cuenta y se aplican en todos tus dispositivos.</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/ajustes')}>
            Ir a Ajustes
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="text-sm font-medium text-ink">Cerrar sesión</p>
            <p className="text-xs text-ink-3">Tus datos seguirán en tu cuenta. En este navegador volverás al modo invitado.</p>
          </div>
          <Button variant="secondary" size="sm" onClick={signOut} loading={busy === 'out'} icon={<LogOut className="size-3.5" />}>
            Cerrar sesión
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="text-sm font-medium text-ink">Eliminar cuenta</p>
            <p className="text-xs text-ink-3">Borra la cuenta y todos sus datos de forma permanente.</p>
          </div>
          <Button variant="danger" size="sm" onClick={remove} loading={busy === 'delete'} icon={<Trash2 className="size-3.5" />}>
            Eliminar cuenta
          </Button>
        </div>
      </Card>
    </div>
  )
}
