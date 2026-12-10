import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import {
  Download,
  Eye,
  EyeOff,
  Heart,
  Image as ImageIcon,
  LogOut,
  MapPin,
  ShoppingCart,
  Tag,
  TriangleAlert,
  User as UserIcon,
} from 'lucide-react'
import { logout, sessionKey } from '@/api/auth'
import { ApiRequestError } from '@/api/client'
import { profileKey, profileOptions, updateProfile, type Profile } from '@/api/profile'
import { setSessionUser } from '@/lib/session-cache'

type Field =
  | 'displayName'
  | 'username'
  | 'email'
  | 'ensName'
  | 'walletNickname'
  | 'avatar'
  | 'currentPassword'
  | 'newPassword'
  | 'confirmPassword'
type Errors = Partial<Record<Field, string>>

const MAX_AVATAR_BYTES = 150 * 1024
const input =
  'h-10 w-full rounded-sm border border-brand/30 bg-ink px-3 text-sm text-cream focus:border-brand focus:outline-none aria-[invalid=true]:border-destructive'

const MENU: Array<[string, typeof UserIcon]> = [
  ['Carteiras', MapPin],
  ['Atividade', ShoppingCart],
  ['Lista de interesse', Heart],
  ['Ofertas', Tag],
  ['Arquivos baixados', Download],
  ['Suporte', TriangleAlert],
]

function Sidebar({ onLogout }: { onLogout: () => void }) {
  const item = 'flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-brand-text'
  return (
    <nav aria-label="Área do colecionador" className="bg-surface pb-1 lg:w-[310px] lg:shrink-0 lg:self-start">
      <p className="px-[10px] pt-3 pb-2 font-bold text-cream">Meu perfil</p>
      <ul>
        <li>
          <span aria-current="page" className={`${item} border-l-[6px] border-brand bg-surface-2/40`}>
            <UserIcon aria-hidden="true" className="size-4" />
            Dados do perfil
          </span>
        </li>
        {MENU.map(([label, Icon]) => (
          <li key={label}>
            {/* Seções fora do escopo desta versão: aparecem como no layout, sem ação. */}
            <button
              type="button"
              aria-disabled="true"
              title="Indisponível nesta versão"
              onClick={(e) => e.preventDefault()}
              className={`${item} cursor-not-allowed pl-5`}
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onLogout}
        className={`${item} mt-1 w-full border-t border-brand/30 pl-5 font-bold hover:text-cream`}
      >
        <LogOut aria-hidden="true" className="size-4" />
        Sair
      </button>
    </nav>
  )
}

function Row({
  id,
  label,
  required,
  error,
  children,
}: {
  id: string
  label: string
  required?: boolean
  error?: string
  children: ReactNode
}) {
  return (
    <div>
      <div className="mb-2 flex gap-1 text-sm text-cream">
        <label htmlFor={id}>{label}</label>
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

function PasswordInput({
  id,
  value,
  onChange,
  error,
  reveal,
  onToggle,
  autoComplete,
}: {
  id: string
  value: string
  onChange: (v: string) => void
  error?: string
  reveal: boolean
  onToggle: () => void
  autoComplete: string
}) {
  return (
    <div className="relative">
      <input
        id={id}
        type={reveal ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${input} pr-11`}
      />
      <button
        type="button"
        aria-pressed={reveal}
        aria-label="Revelar caracteres"
        onClick={onToggle}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-sand-dim hover:text-cream focus-visible:outline-2 focus-visible:outline-cream"
      >
        {reveal ? <Eye aria-hidden="true" className="size-4" /> : <EyeOff aria-hidden="true" className="size-4" />}
      </button>
    </div>
  )
}

function ProfileForm({ initial }: { initial: Profile }) {
  const queryClient = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState({
    displayName: initial.displayName,
    username: initial.username,
    email: initial.email,
    ensName: initial.ensName,
    walletNickname: initial.walletNickname,
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [avatar, setAvatar] = useState<string | undefined>(initial.avatar)
  const [reveal, setReveal] = useState(false)
  const [clientErrors, setClientErrors] = useState<Errors>({})
  const [saved, setSaved] = useState(false)

  const mutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: ({ profile, user }) => {
      queryClient.setQueryData(sessionKey, user)
      queryClient.setQueryData(profileKey, profile)
      setValues((v) => ({ ...v, currentPassword: '', newPassword: '', confirmPassword: '' }))
      setClientErrors({})
      setSaved(true)
    },
  })

  const apiError = mutation.error instanceof ApiRequestError ? mutation.error : null
  const errors: Errors = { ...clientErrors, ...(apiError?.fields as Errors | undefined) }
  const generalError = mutation.isError && !apiError?.fields ? mutation.error.message : null

  const bind = (key: keyof typeof values) => ({
    value: values[key],
    onChange: (e: { target: { value: string } }) => {
      setSaved(false)
      setValues((v) => ({ ...v, [key]: e.target.value }))
    },
    'aria-invalid': !!errors[key as Field],
    'aria-describedby': errors[key as Field] ? `perfil-${key}-error` : undefined,
  })

  function pickAvatar(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > MAX_AVATAR_BYTES) {
      setClientErrors((e) => ({ ...e, avatar: 'Escolha uma imagem de até 150 KB.' }))
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setClientErrors((e) => ({ ...e, avatar: undefined }))
      setSaved(false)
      setAvatar(String(reader.result))
    }
    reader.readAsDataURL(file)
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (mutation.isPending) return
    setSaved(false)

    const next: Errors = {}
    if (!values.displayName.trim()) next.displayName = 'Informe seu nome de exibição.'
    if (!values.username.trim()) next.username = 'Informe um nome de usuário.'
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) next.email = 'Informe um e-mail válido.'
    if (!values.ensName.trim()) next.ensName = 'Informe seu nome ENS.'
    if (!values.walletNickname.trim()) next.walletNickname = 'Informe o apelido da carteira.'
    const wantsPassword = !!(values.currentPassword || values.newPassword || values.confirmPassword)
    if (wantsPassword) {
      if (!values.currentPassword) next.currentPassword = 'Informe a senha atual.'
      if (values.newPassword.length < 8) next.newPassword = 'A nova senha precisa de ao menos 8 caracteres.'
      if (values.confirmPassword !== values.newPassword) next.confirmPassword = 'As senhas não coincidem.'
    }
    setClientErrors(next)
    mutation.reset()
    const order: Field[] = ['displayName', 'username', 'email', 'ensName', 'walletNickname', 'currentPassword', 'newPassword', 'confirmPassword']
    const first = order.find((k) => next[k])
    if (first) {
      document.getElementById(`perfil-${first}`)?.focus()
      return
    }

    mutation.mutate({
      displayName: values.displayName.trim(),
      username: values.username.trim(),
      email: values.email.trim(),
      ensName: values.ensName.trim(),
      walletNickname: values.walletNickname.trim(),
      avatar,
      ...(wantsPassword ? { currentPassword: values.currentPassword, newPassword: values.newPassword } : {}),
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="min-w-0 flex-1">
      <h1 className="text-base font-bold text-cream">Perfil do colecionador</h1>

      {generalError && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {generalError}
        </p>
      )}

      <div className="mt-8 grid gap-x-[28px] gap-y-6 md:grid-cols-2">
        <div className="flex flex-col gap-6">
          <Row id="perfil-displayName" label="Nome de exibição" required error={errors.displayName}>
            <input id="perfil-displayName" autoComplete="name" aria-required="true" className={input} {...bind('displayName')} />
          </Row>
          <Row id="perfil-email" label="E-mail" required error={errors.email}>
            <input id="perfil-email" type="email" autoComplete="email" aria-required="true" className={input} {...bind('email')} />
          </Row>
          <Row id="perfil-walletNickname" label="Apelido da carteira" required error={errors.walletNickname}>
            <input id="perfil-walletNickname" autoComplete="off" aria-required="true" className={input} {...bind('walletNickname')} />
          </Row>
        </div>

        <div className="flex flex-col gap-6">
          <Row id="perfil-username" label="Nome de usuário" required error={errors.username}>
            <input id="perfil-username" autoComplete="username" aria-required="true" className={input} {...bind('username')} />
          </Row>
          <Row id="perfil-ensName" label="Nome ENS" required error={errors.ensName}>
            <div className="flex gap-[10px]">
              <select aria-label="Sufixo do nome ENS" className={`${input.replace('w-full', 'w-[78px]')} shrink-0`} defaultValue=".eth">
                <option value=".eth">.eth</option>
              </select>
              <input id="perfil-ensName" autoComplete="off" aria-required="true" className={`${input} min-w-0 flex-1`} {...bind('ensName')} />
            </div>
          </Row>
          <div>
            <p className="mb-2 text-sm text-cream">Avatar</p>
            <div className="flex items-center gap-5">
              <div className="grid size-[50px] shrink-0 place-items-center overflow-hidden rounded-full bg-surface-2 text-brand-text">
                {avatar ? (
                  <img src={avatar} alt="Seu avatar" className="size-full object-cover" />
                ) : (
                  <ImageIcon aria-hidden="true" className="size-6" />
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                aria-label="Enviar imagem do avatar"
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => pickAvatar(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="h-10 rounded-sm bg-brand px-7 text-sm font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              >
                Alterar
              </button>
              <button
                type="button"
                onClick={() => {
                  setAvatar(undefined)
                  setSaved(false)
                }}
                className="text-sm text-cream hover:text-brand-text"
              >
                Remover
              </button>
            </div>
            {errors.avatar && (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.avatar}
              </p>
            )}
          </div>
        </div>
      </div>

      <h2 className="mt-10 font-bold text-cream">Alterar senha</h2>
      <div className="mt-6 flex max-w-[417px] flex-col gap-6">
        <Row id="perfil-currentPassword" label="Senha atual" error={errors.currentPassword}>
          <PasswordInput
            id="perfil-currentPassword"
            autoComplete="current-password"
            reveal={reveal}
            onToggle={() => setReveal((r) => !r)}
            error={errors.currentPassword}
            value={values.currentPassword}
            onChange={(v) => setValues((s) => ({ ...s, currentPassword: v }))}
          />
        </Row>
        <Row id="perfil-newPassword" label="Nova senha" error={errors.newPassword}>
          <PasswordInput
            id="perfil-newPassword"
            autoComplete="new-password"
            reveal={reveal}
            onToggle={() => setReveal((r) => !r)}
            error={errors.newPassword}
            value={values.newPassword}
            onChange={(v) => setValues((s) => ({ ...s, newPassword: v }))}
          />
        </Row>
        <Row id="perfil-confirmPassword" label="Confirmar nova senha" error={errors.confirmPassword}>
          <PasswordInput
            id="perfil-confirmPassword"
            autoComplete="new-password"
            reveal={reveal}
            onToggle={() => setReveal((r) => !r)}
            error={errors.confirmPassword}
            value={values.confirmPassword}
            onChange={(v) => setValues((s) => ({ ...s, confirmPassword: v }))}
          />
        </Row>
      </div>

      <div className="mt-8 flex items-center gap-4">
        <button
          type="submit"
          disabled={mutation.isPending}
          className="h-10 rounded-sm bg-brand px-10 text-sm font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream disabled:opacity-60"
        >
          {mutation.isPending ? 'Salvando…' : 'Salvar'}
        </button>
        {saved && (
          <p role="status" className="text-sm text-brand-text">
            Perfil salvo.
          </p>
        )}
      </div>
    </form>
  )
}

export function ProfilePage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { data, isPending, isError, refetch } = useQuery(profileOptions)

  async function handleLogout() {
    try {
      await logout()
    } finally {
      setSessionUser(queryClient, null)
      void navigate({ to: '/' })
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1248px] flex-col gap-8 px-6 py-8 lg:flex-row lg:gap-[28px]">
      <Sidebar onLogout={() => void handleLogout()} />
      {isPending ? (
        <p role="status" className="text-sand">
          Carregando perfil…
        </p>
      ) : isError || !data ? (
        <div role="alert" className="text-cream">
          Não foi possível carregar o perfil.{' '}
          <button type="button" onClick={() => void refetch()} className="text-brand-text underline">
            Tentar de novo
          </button>
        </div>
      ) : (
        <ProfileForm initial={data} />
      )}
    </div>
  )
}
