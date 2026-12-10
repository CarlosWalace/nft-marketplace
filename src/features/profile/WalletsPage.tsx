import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { sessionOptions } from '@/api/auth'
import { ApiRequestError } from '@/api/client'
import {
  addSecondaryWallet,
  NETWORK_OPTIONS,
  removeSecondaryWallet,
  savePrimaryWallet,
  walletsKey,
  walletsOptions,
  WALLET_TYPE_OPTIONS,
  type PrimaryInput,
  type WalletRecord,
} from '@/api/wallets'
import { fieldClass, ProfileLayout, Row } from './ui'

type Errors = Partial<Record<string, string>>

const labelOf = (options: ReadonlyArray<readonly [string, string]>, id: string) =>
  options.find(([value]) => value === id)?.[1] ?? id

function Select({
  id,
  value,
  onChange,
  placeholder,
  options,
  error,
}: {
  id: string
  value: string
  onChange: (v: string) => void
  placeholder: string
  options: ReadonlyArray<readonly [string, string]>
  error?: string
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-required="true"
      aria-invalid={!!error}
      aria-describedby={error ? `${id}-error` : undefined}
      className={fieldClass}
    >
      <option value="">{placeholder}</option>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  )
}

function errorsOf(error: unknown): Errors {
  return error instanceof ApiRequestError && error.fields ? (error.fields as Errors) : {}
}

function PrimaryForm({ saved, email }: { saved?: WalletRecord; email: string }) {
  const queryClient = useQueryClient()
  const [v, setV] = useState<PrimaryInput>({
    displayName: saved?.displayName ?? '',
    label: saved?.label ?? '',
    network: saved?.network ?? '',
    profileName: saved?.profileName ?? '',
    address: saved?.address ?? '',
    linked: saved?.linked ?? '',
    walletType: saved?.walletType ?? '',
    referral: saved?.referral ?? '',
    email: saved?.email ?? email,
    ensName: saved?.ensName ?? '',
  })
  const [clientErrors, setClientErrors] = useState<Errors>({})
  const [done, setDone] = useState(false)

  const mutation = useMutation({
    mutationFn: savePrimaryWallet,
    onSuccess: (list) => {
      queryClient.setQueryData(walletsKey, list)
      setClientErrors({})
      setDone(true)
    },
  })
  const errors = { ...clientErrors, ...errorsOf(mutation.error) }
  const generalError =
    mutation.isError && !(mutation.error instanceof ApiRequestError && mutation.error.fields)
      ? mutation.error.message
      : null

  const set = (key: keyof PrimaryInput) => (value: string) => {
    setDone(false)
    setV((s) => ({ ...s, [key]: value }))
  }
  const text = (key: keyof PrimaryInput, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input
      id={`carteira-${key}`}
      value={v[key]}
      onChange={(e) => set(key)(e.target.value)}
      aria-invalid={!!errors[key]}
      aria-describedby={errors[key] ? `carteira-${key}-error` : undefined}
      className={fieldClass}
      {...props}
    />
  )

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (mutation.isPending) return
    setDone(false)
    const next: Errors = {}
    if (!v.displayName.trim()) next.displayName = 'Informe o nome de exibição.'
    if (!v.label.trim()) next.label = 'Informe o apelido da carteira.'
    if (!v.network) next.network = 'Selecione uma rede.'
    if (!v.profileName.trim()) next.profileName = 'Informe o nome do perfil.'
    if (!v.address.trim()) next.address = 'Informe o endereço da carteira.'
    if (!v.walletType) next.walletType = 'Selecione uma carteira.'
    if (!v.referral.trim()) next.referral = 'Informe o código de indicação.'
    if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) next.email = 'Informe um e-mail válido.'
    if (!v.ensName.trim()) next.ensName = 'Informe seu nome ENS.'
    setClientErrors(next)
    mutation.reset()
    const order = ['displayName', 'label', 'network', 'profileName', 'address', 'walletType', 'referral', 'email', 'ensName']
    const first = order.find((k) => next[k])
    if (first) {
      document.getElementById(`carteira-${first}`)?.focus()
      return
    }
    mutation.mutate(v)
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {generalError && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {generalError}
        </p>
      )}
      <div className="grid gap-x-[28px] gap-y-6 md:grid-cols-2">
        <div className="flex flex-col gap-6">
          <Row id="carteira-displayName" label="Nome de exibição" required error={errors.displayName}>
            {text('displayName', { 'aria-required': true, autoComplete: 'off' })}
          </Row>
          <Row id="carteira-network" label="Rede" required error={errors.network}>
            <Select id="carteira-network" value={v.network} onChange={set('network')} placeholder="Selecione uma rede" options={NETWORK_OPTIONS} error={errors.network} />
          </Row>
          <Row id="carteira-address" label="Endereço da carteira" required error={errors.address}>
            {text('address', { 'aria-required': true, autoComplete: 'off', placeholder: 'Endereço 0x da carteira' })}
          </Row>
          <Row id="carteira-walletType" label="Tipo de carteira" required error={errors.walletType}>
            <Select id="carteira-walletType" value={v.walletType} onChange={set('walletType')} placeholder="Selecione uma carteira" options={WALLET_TYPE_OPTIONS} error={errors.walletType} />
          </Row>
          <Row id="carteira-email" label="E-mail" required error={errors.email}>
            {text('email', { type: 'email', 'aria-required': true, autoComplete: 'email' })}
          </Row>
        </div>

        <div className="flex flex-col gap-6">
          <Row id="carteira-label" label="Apelido da carteira" required error={errors.label}>
            {text('label', { 'aria-required': true, autoComplete: 'off' })}
          </Row>
          <Row id="carteira-profileName" label="Nome do perfil" required error={errors.profileName}>
            {text('profileName', { 'aria-required': true, autoComplete: 'off' })}
          </Row>
          <div>
            {/* O Figma mostra este campo sem rótulo visível; o nome acessível fica em aria-label. */}
            <div className="mb-2 h-5" aria-hidden="true" />
            {text('linked', { 'aria-label': 'ENS ou carteira secundária (opcional)', placeholder: 'ENS ou carteira secundária (opcional)', autoComplete: 'off' })}
          </div>
          <Row id="carteira-referral" label="Código de indicação" required error={errors.referral}>
            {text('referral', { 'aria-required': true, autoComplete: 'off' })}
          </Row>
          <Row id="carteira-ensName" label="Nome ENS" required error={errors.ensName}>
            <div className="flex gap-[10px]">
              <select aria-label="Sufixo do nome ENS" className={`${fieldClass.replace('w-full', 'w-[78px]')} shrink-0`} defaultValue=".eth">
                <option value=".eth">.eth</option>
              </select>
              {text('ensName', { 'aria-required': true, autoComplete: 'off', className: `${fieldClass} min-w-0 flex-1` })}
            </div>
          </Row>
        </div>
      </div>

      <div className="mt-8 flex items-center gap-4">
        <button
          type="submit"
          disabled={mutation.isPending}
          className="h-10 rounded-sm bg-brand px-4 text-xs font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream disabled:opacity-60"
        >
          {mutation.isPending ? 'Salvando…' : 'Salvar carteira'}
        </button>
        {done && (
          <p role="status" className="text-sm text-brand-text">
            Carteira salva.
          </p>
        )}
      </div>
    </form>
  )
}

function SecondarySection({ primary, secondary }: { primary?: WalletRecord; secondary?: WalletRecord }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [same, setSame] = useState(false)
  const [form, setForm] = useState({ label: '', network: '', address: '', walletType: '' })
  const [clientErrors, setClientErrors] = useState<Errors>({})

  const add = useMutation({
    mutationFn: addSecondaryWallet,
    onSuccess: (list) => {
      queryClient.setQueryData(walletsKey, list)
      setOpen(false)
      setSame(false)
      setForm({ label: '', network: '', address: '', walletType: '' })
      setClientErrors({})
    },
  })
  const remove = useMutation({
    mutationFn: removeSecondaryWallet,
    onSuccess: (list) => queryClient.setQueryData(walletsKey, list),
  })

  const errors = { ...clientErrors, ...errorsOf(add.error) }
  const apiGeneral = errors.general ?? (add.isError && !errorsOf(add.error).label && Object.keys(errorsOf(add.error)).length === 0 ? add.error.message : undefined)

  function submit(event?: FormEvent) {
    event?.preventDefault()
    if (add.isPending) return
    add.reset()
    if (same) {
      setClientErrors({})
      add.mutate({ sameAsPrimary: true })
      return
    }
    if (!open) {
      setOpen(true)
      return
    }
    const next: Errors = {}
    if (!form.label.trim()) next.label = 'Informe o apelido da carteira.'
    if (!form.network) next.network = 'Selecione uma rede.'
    if (!form.address.trim()) next.address = 'Informe o endereço da carteira.'
    if (!form.walletType) next.walletType = 'Selecione uma carteira.'
    setClientErrors(next)
    const first = ['label', 'network', 'address', 'walletType'].find((k) => next[k])
    if (first) {
      document.getElementById(`secundaria-${first}`)?.focus()
      return
    }
    add.mutate({ ...form })
  }

  const field = (key: keyof typeof form, label: string, extra = {}) => (
    <Row id={`secundaria-${key}`} label={label} required error={errors[key]}>
      <input
        id={`secundaria-${key}`}
        value={form[key]}
        onChange={(e) => setForm((s) => ({ ...s, [key]: e.target.value }))}
        aria-required="true"
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `secundaria-${key}-error` : undefined}
        autoComplete="off"
        className={fieldClass}
        {...extra}
      />
    </Row>
  )

  return (
    <section aria-labelledby="secundaria" className="mt-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="secundaria" className="font-bold text-cream">
            Carteira secundária
          </h2>
          {!secondary && <p className="mt-2 text-xs text-sand">Você ainda não adicionou uma carteira secundária.</p>}
        </div>
        {!secondary && (
          <div className="flex items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-cream">
              <input
                type="checkbox"
                checked={same}
                disabled={!primary}
                onChange={(e) => setSame(e.target.checked)}
                className="size-4 accent-[#D28A4C]"
              />
              Igual à carteira principal
            </label>
            <button type="button" onClick={() => submit()} className="text-sm font-bold text-brand-text hover:underline">
              Adicionar
            </button>
          </div>
        )}
      </div>

      {apiGeneral && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {apiGeneral}
        </p>
      )}

      {secondary && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 bg-surface p-4 text-sm">
          <div>
            <p className="font-bold text-cream">{secondary.label}</p>
            <p className="text-sand-dim">
              {labelOf(NETWORK_OPTIONS, secondary.network)} · {labelOf(WALLET_TYPE_OPTIONS, secondary.walletType)} ·{' '}
              <span title={secondary.address}>
                {secondary.address.length > 14 ? `${secondary.address.slice(0, 6)}…${secondary.address.slice(-4)}` : secondary.address}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => remove.mutate()}
            disabled={remove.isPending}
            className="text-sm text-brand-text hover:underline"
          >
            Remover carteira secundária
          </button>
        </div>
      )}

      {open && !secondary && !same && (
        <form onSubmit={submit} noValidate className="mt-6 grid gap-x-[28px] gap-y-6 md:grid-cols-2">
          {field('label', 'Apelido da carteira (secundária)')}
          <Row id="secundaria-network" label="Rede (secundária)" required error={errors.network}>
            <Select id="secundaria-network" value={form.network} onChange={(x) => setForm((s) => ({ ...s, network: x }))} placeholder="Selecione uma rede" options={NETWORK_OPTIONS} error={errors.network} />
          </Row>
          {field('address', 'Endereço da carteira (secundária)', { placeholder: 'Endereço 0x da carteira' })}
          <Row id="secundaria-walletType" label="Tipo de carteira (secundária)" required error={errors.walletType}>
            <Select id="secundaria-walletType" value={form.walletType} onChange={(x) => setForm((s) => ({ ...s, walletType: x }))} placeholder="Selecione uma carteira" options={WALLET_TYPE_OPTIONS} error={errors.walletType} />
          </Row>
          <div>
            <button
              type="submit"
              disabled={add.isPending}
              className="h-10 rounded-sm bg-brand px-4 text-xs font-bold text-ink hover:brightness-110 disabled:opacity-60"
            >
              {add.isPending ? 'Adicionando…' : 'Salvar carteira secundária'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

export function WalletsPage() {
  const { data, isPending, isError, refetch } = useQuery(walletsOptions)
  const { data: user } = useQuery(sessionOptions)

  return (
    <ProfileLayout current="carteiras">
      <div className="min-w-0 flex-1">
        {isPending ? (
          <p role="status" className="text-sand">
            Carregando carteiras…
          </p>
        ) : isError || !data ? (
          <div role="alert" className="text-cream">
            Não foi possível carregar as carteiras.{' '}
            <button type="button" onClick={() => void refetch()} className="text-brand-text underline">
              Tentar de novo
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-base font-bold text-cream">Carteira principal</h1>
                <p className="mt-2 text-xs text-sand">Estas carteiras ficam disponíveis no pagamento e para receber NFTs comprados.</p>
              </div>
              <button
                type="button"
                onClick={() => document.getElementById('carteira-displayName')?.focus()}
                className="text-sm font-bold text-brand-text hover:underline"
              >
                Adicionar
              </button>
            </div>
            <div className="mt-8">
              <PrimaryForm saved={data.find((w) => w.primary)} email={user?.email ?? ''} />
            </div>
            <SecondarySection primary={data.find((w) => w.primary)} secondary={data.find((w) => !w.primary)} />
          </>
        )}
      </div>
    </ProfileLayout>
  )
}
