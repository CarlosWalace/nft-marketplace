import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useRouter } from '@tanstack/react-router'
import { Eye, EyeOff } from 'lucide-react'
import { register } from '@/api/auth'
import { ApiRequestError } from '@/api/client'
import { setSessionUser } from '@/lib/session-cache'
import { AuthModal, authField } from './AuthModal'

type Field = 'name' | 'email' | 'password' | 'confirm'

export function RegisterPage() {
  const queryClient = useQueryClient()
  const router = useRouter()

  const [values, setValues] = useState<Record<Field, string>>({ name: '', email: '', password: '', confirm: '' })
  const [reveal, setReveal] = useState(false)
  const [clientErrors, setClientErrors] = useState<Partial<Record<Field, string>>>({})

  const mutation = useMutation({
    mutationFn: register,
    onSuccess: (user) => {
      setSessionUser(queryClient, user)
      router.history.push('/')
    },
  })

  const apiError = mutation.error instanceof ApiRequestError ? mutation.error : null
  // Erros devolvidos pela API (ex.: e-mail já cadastrado) aparecem no campo correspondente
  const errors: Partial<Record<Field, string>> = { ...clientErrors, ...(apiError?.fields as Partial<Record<Field, string>>) }
  const generalError = mutation.isError && !apiError?.fields ? mutation.error.message : null

  const set = (key: Field) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }))

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (mutation.isPending) return

    const next: Partial<Record<Field, string>> = {}
    if (!values.name.trim()) next.name = 'Informe um nome de usuário.'
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) next.email = 'Informe um e-mail válido.'
    if (values.password.length < 8) next.password = 'A senha deve ter ao menos 8 caracteres.'
    if (values.confirm !== values.password) next.confirm = 'As senhas não coincidem.'
    setClientErrors(next)
    const first = (['name', 'email', 'password', 'confirm'] as Field[]).find((k) => next[k])
    if (first) {
      document.getElementById(`reg-${first}`)?.focus()
      return
    }
    mutation.mutate({ name: values.name.trim(), email: values.email.trim(), password: values.password })
  }

  const input = (key: Field, label: string, placeholder: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={`reg-${key}`} className="sr-only">
        {label}
      </label>
      <input
        id={`reg-${key}`}
        placeholder={placeholder}
        value={values[key]}
        onChange={set(key)}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `reg-${key}-error` : undefined}
        className={`${authField} ${key === 'password' ? 'pr-11' : ''}`}
        {...props}
      />
      {errors[key] && (
        <p id={`reg-${key}-error`} role="alert" className="mt-1 text-xs text-destructive">
          {errors[key]}
        </p>
      )}
    </div>
  )

  return (
    <AuthModal
      active="register"
      intro="Crie seu perfil de colecionador e conecte uma carteira quando quiser."
      minHeight={656}
      mobileTitle="Criar perfil de colecionador"
      mobileLink={
        <>
          Já tem uma conta?{' '}
          <Link to="/login" className="hover:text-brand-text">
            Entre
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-3">
        {generalError && (
          <p role="alert" className="text-xs text-destructive">
            {generalError}
          </p>
        )}
        {input('name', 'Nome de usuário', 'Nome de usuário', { type: 'text', autoComplete: 'username' })}
        {input('email', 'E-mail', 'Digite seu e-mail', { type: 'email', autoComplete: 'email' })}
        <div className="relative">
          {input('password', 'Senha', 'Senha', { type: reveal ? 'text' : 'password', autoComplete: 'new-password' })}
          <button
            type="button"
            aria-pressed={reveal}
            aria-label="Revelar caracteres"
            onClick={() => setReveal((v) => !v)}
            className="absolute right-3 top-2.5 text-sand-dim hover:text-cream focus-visible:outline-2 focus-visible:outline-cream"
          >
            {reveal ? <Eye aria-hidden="true" className="size-4" /> : <EyeOff aria-hidden="true" className="size-4" />}
          </button>
        </div>
        {input('confirm', 'Confirmar senha', 'Confirmar senha', {
          type: reveal ? 'text' : 'password',
          autoComplete: 'new-password',
        })}

        <button
          type="submit"
          disabled={mutation.isPending}
          className="mt-3 h-11 w-full rounded-sm bg-brand font-bold max-md:h-[60px] max-md:rounded-xl text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream disabled:opacity-60"
        >
          {mutation.isPending ? (
            'Criando conta…'
          ) : (
            <>
              <span className="md:hidden">Criar perfil</span>
              <span className="max-md:hidden">Criar conta</span>
            </>
          )}
        </button>
      </form>
    </AuthModal>
  )
}
