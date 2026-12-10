import { useState, type FormEvent, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link, useNavigate, useRouter } from '@tanstack/react-router'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import { sessionOptions } from '@/api/auth'
import { ApiRequestError } from '@/api/client'
import { nftKeys } from '@/api/nfts'
import { cartKey, createOrder, orderOptions, quoteKey, quoteOptions } from '@/api/shop'
import { NETWORK_OPTIONS, walletsOptions, type WalletRecord } from '@/api/wallets'
import { useNfts } from '@/features/cart/useNfts'
import { scrollToCatalog } from '@/lib/scroll'

const route = getRouteApi('/checkout')

const NETWORKS = [
  ['ethereum', 'Ethereum'],
  ['polygon', 'Polygon'],
  ['solana', 'Solana'],
] as const

const WALLETS = [
  ['metamask', 'MetaMask'],
  ['walletconnect', 'WalletConnect'],
  ['coinbase', 'Coinbase Wallet'],
] as const

type FormState = {
  displayName: string
  username: string
  network: string
  profileName: string
  wallet: string
  secondary: string
  walletType: string
  referral: string
  email: string
  ens: string
  useOther: boolean
  note: string
}

type Errors = Partial<Record<keyof FormState, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Ordem dos campos na tela: o primeiro com erro recebe o foco. */
const FIELD_ORDER: Array<keyof FormState> = [
  'displayName',
  'username',
  'network',
  'profileName',
  'wallet',
  'secondary',
  'walletType',
  'email',
  'ens',
]

/** Regras simples: campos obrigatórios preenchidos e e-mail com formato válido. */
function validate(f: FormState): Errors {
  const e: Errors = {}
  if (!f.displayName.trim()) e.displayName = 'Informe o nome de exibição.'
  if (!f.username.trim()) e.username = 'Informe o nome de usuário.'
  if (!f.network) e.network = 'Selecione uma rede.'
  if (!f.profileName.trim()) e.profileName = 'Informe o nome do perfil.'
  if (!f.wallet.trim()) e.wallet = 'Informe o endereço da carteira.'
  if (!f.walletType) e.walletType = 'Selecione uma carteira.'
  if (!EMAIL.test(f.email.trim())) e.email = 'Informe um e-mail válido.'
  if (!f.ens.trim()) e.ens = 'Informe o nome ENS.'
  return e
}

const inputClass =
  'h-10 w-full rounded-sm border border-brand/40 bg-transparent px-3 text-sm text-cream placeholder:text-sand-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-[invalid=true]:border-destructive'

function Field({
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
      <label htmlFor={id} className="mb-2 block text-sm text-cream">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-brand-text">
            *
          </span>
        )}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

/** Mobile (Figma): carteiras salvas do colecionador, escolhidas com um toque. */
function SavedWallets({ selectedId, onPick }: { selectedId?: string; onPick: (wallet: WalletRecord) => void }) {
  const { data: wallets = [] } = useQuery(walletsOptions)
  if (wallets.length === 0) return null
  const networkLabel = (id: string) => NETWORK_OPTIONS.find(([v]) => v === id)?.[1] ?? id
  const short = (a: string) => (a.length > 14 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a)

  return (
    <fieldset className="md:hidden max-md:order-1">
      <div className="flex items-baseline justify-between">
        <legend className="font-bold text-cream">Carteira conectada</legend>
        <Link to="/perfil/carteiras" className="text-sm font-bold text-brand-text">
          Trocar carteira
        </Link>
      </div>
      <div className="mt-3 space-y-3">
        {wallets.map((w) => (
          <label
            key={w.id}
            className="flex cursor-pointer items-center gap-4 rounded-2xl bg-surface p-4 has-[:checked]:ring-1 has-[:checked]:ring-brand/60 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand"
          >
            <input
              type="radio"
              name="saved-wallet"
              checked={selectedId === w.id}
              onChange={() => onPick(w)}
              className="size-4 shrink-0 accent-brand"
            />
            <span className="min-w-0 text-sm text-sand">
              <span className="block text-base font-bold text-cream">{w.label}</span>
              <span className="block truncate">{w.ensName ? `${w.ensName}.eth` : short(w.address)}</span>
              <span className="block">
                {w.primary ? 'Rede principal' : 'Rede'} {networkLabel(w.network)}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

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
  onChange: (value: string) => void
  placeholder: string
  options: ReadonlyArray<readonly [string, string]>
  error?: string
}) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-required="true"
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClass} cursor-pointer appearance-none pr-9 ${value ? '' : 'text-sand-dim'}`}
      >
        <option value="" className="bg-surface text-sand-dim">
          {placeholder}
        </option>
        {options.map(([v, label]) => (
          <option key={v} value={v} className="bg-surface text-cream">
            {label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-3 size-4 text-brand-text" aria-hidden="true" />
    </div>
  )
}

export function CheckoutPage() {
  const { coupon } = route.useSearch()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const router = useRouter()
  const { data: user } = useQuery(sessionOptions)
  const [savedId, setSavedId] = useState<string | undefined>()

  const { data: quote, isPending, isError, error, refetch } = useQuery(quoteOptions(coupon))
  const nfts = useNfts(quote?.items.map((i) => i.nftId) ?? [])

  const [form, setForm] = useState<FormState>(() => ({
    displayName: user?.name ?? '',
    username: '',
    network: '',
    profileName: '',
    wallet: '',
    secondary: '',
    walletType: '',
    referral: '',
    email: user?.email ?? '',
    ens: '',
    useOther: false,
    note: '',
  }))
  const [errors, setErrors] = useState<Errors>({})
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }
  const invalid = (key: keyof FormState) => ({
    'aria-required': true as const,
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `${key}-error` : undefined,
  })

  // Uma chave por tentativa de compra: repetir a MESMA chave nunca cobra duas vezes
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())
  const [rejected, setRejected] = useState(false)

  const mutation = useMutation({
    mutationFn: () =>
      createOrder({ coupon, wallet: form.walletType, network: form.network, idempotencyKey }),
    onSuccess: (order) => {
      if (order.status === 'rejected') {
        setRejected(true)
        setIdempotencyKey(crypto.randomUUID())
        queryClient.invalidateQueries({ queryKey: quoteKey })
        return
      }
      queryClient.setQueryData(orderOptions(order.id).queryKey, order)
      navigate({ to: '/pedido/$id', params: { id: order.id } })
      queryClient.setQueryData(cartKey, [])
      queryClient.removeQueries({ queryKey: quoteKey })
      queryClient.invalidateQueries({ queryKey: nftKeys.all })
    },
    onError: (err) => {
      setRejected(false)
      // Falha de conexão: mantém a chave (retry seguro). Erro definitivo: nova chave.
      if (!(err instanceof ApiRequestError) || err.code !== 'transient') {
        setIdempotencyKey(crypto.randomUUID())
      }
      queryClient.invalidateQueries({ queryKey: quoteKey })
    },
  })

  /** Carteira salva escolhida no mobile: preenche os campos do pedido com os dados dela. */
  function pickWallet(w: WalletRecord) {
    setSavedId(w.id)
    setForm((f) => ({
      ...f,
      wallet: w.address,
      network: w.network,
      walletType: w.walletType,
      displayName: w.displayName || f.displayName,
      profileName: w.profileName || f.profileName,
      email: w.email || f.email,
      ens: w.ensName || f.ens,
      referral: w.referral || f.referral,
    }))
    setErrors({})
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const found = validate(form)
    setErrors(found)
    const first = FIELD_ORDER.find((key) => found[key])
    if (first) {
      document.getElementById(first)?.focus()
      return
    }
    mutation.mutate()
  }

  if (isPending) {
    return (
      <main className="mx-auto w-full max-w-[1248px] px-6 pt-8" aria-busy="true">
        <h1 className="sr-only">Pagamento</h1>
        <div className="h-96 animate-pulse rounded-lg bg-surface" />
      </main>
    )
  }

  if (isError) {
    return (
      <main className="mx-auto w-full max-w-[1248px] px-6 pt-8">
        <h1 className="sr-only">Pagamento</h1>
        <div role="alert" className="rounded-lg bg-surface p-6 text-cream">
          <p className="mb-4">{error.message}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mr-4 h-9 rounded-md bg-brand px-4 text-sm font-bold text-ink"
          >
            Tentar de novo
          </button>
          <Link to="/carrinho" className="text-brand-text underline">
            Voltar ao carrinho
          </Link>
        </div>
      </main>
    )
  }

  const transient = mutation.error instanceof ApiRequestError && mutation.error.code === 'transient'

  return (
    <main className="mx-auto w-full max-w-[1248px] px-6 pb-4">
      <div className="relative flex items-center justify-center pt-4 md:hidden">
        <button
          type="button"
          aria-label="Voltar"
          onClick={() => (window.history.length > 1 ? router.history.back() : void navigate({ to: '/carrinho' }))}
          className="absolute left-0 grid size-10 place-items-center rounded-full bg-surface text-brand-text focus-visible:outline-2 focus-visible:outline-brand"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <p aria-hidden="true" className="text-lg font-bold text-cream">
          Pagamento com carteira
        </p>
      </div>
      <nav aria-label="Você está em" className="pt-8 text-sm font-bold text-cream max-md:hidden">
        <Link to="/" className="hover:text-brand-text">
          Início
        </Link>{' '}
        /{' '}
        <Link to="/" onClick={() => setTimeout(scrollToCatalog, 150)} className="hover:text-brand-text">
          Mercado
        </Link>{' '}
        / <span aria-current="page">Pagamento</span>
      </nav>
      <h1 className="sr-only">Pagamento</h1>

      <div className="mt-6 grid gap-12 max-md:flex max-md:flex-col max-md:gap-6 lg:grid-cols-[minmax(0,1fr)_405px] lg:gap-x-8">
        <SavedWallets selectedId={savedId} onPick={pickWallet} />
        <form id="checkout-form" onSubmit={submit} noValidate aria-label="Perfil do colecionador" className="max-md:order-3">
          <h2 className="text-lg font-bold text-cream">Perfil do colecionador</h2>
          <div className="mt-3 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <Field id="displayName" label="Nome de exibição" required error={errors.displayName}>
              <input
                id="displayName"
                autoComplete="name"
                value={form.displayName}
                onChange={(e) => set('displayName', e.target.value)}
                className={inputClass}
                {...invalid('displayName')}
              />
            </Field>
            <Field id="username" label="Nome de usuário" required error={errors.username}>
              <input
                id="username"
                name="collector-username"
                autoComplete="off"
                value={form.username}
                onChange={(e) => set('username', e.target.value)}
                className={inputClass}
                {...invalid('username')}
              />
            </Field>

            <Field id="network" label="Rede" required error={errors.network}>
              <Select
                id="network"
                value={form.network}
                onChange={(v) => set('network', v)}
                placeholder="Selecione uma rede"
                options={NETWORKS}
                error={errors.network}
              />
            </Field>
            <Field id="profileName" label="Nome do perfil" required error={errors.profileName}>
              <input
                id="profileName"
                name="collector-profile"
                autoComplete="off"
                value={form.profileName}
                onChange={(e) => set('profileName', e.target.value)}
                className={inputClass}
                {...invalid('profileName')}
              />
            </Field>

            <Field id="wallet" label="Endereço da carteira" required error={errors.wallet}>
              <input
                id="wallet"
                name="collector-wallet"
                autoComplete="off"
                spellCheck={false}
                placeholder="Endereço 0x da carteira"
                value={form.wallet}
                onChange={(e) => set('wallet', e.target.value)}
                className={inputClass}
                {...invalid('wallet')}
              />
            </Field>
            <Field id="secondary" label="Carteira secundária" error={errors.secondary}>
              <input
                id="secondary"
                autoComplete="off"
                spellCheck={false}
                placeholder="ENS ou carteira secundária (opcional)"
                disabled={!form.useOther}
                value={form.secondary}
                onChange={(e) => set('secondary', e.target.value)}
                className={`${inputClass} disabled:opacity-60`}
                aria-invalid={!!errors.secondary}
                aria-describedby={errors.secondary ? 'secondary-error' : undefined}
              />
            </Field>

            <Field id="walletType" label="Tipo de carteira" required error={errors.walletType}>
              <Select
                id="walletType"
                value={form.walletType}
                onChange={(v) => set('walletType', v)}
                placeholder="Selecione uma carteira"
                options={WALLETS}
                error={errors.walletType}
              />
            </Field>
            <Field id="referral" label="Código de indicação">
              <input
                id="referral"
                autoComplete="off"
                placeholder="Opcional"
                value={form.referral}
                onChange={(e) => set('referral', e.target.value)}
                className={inputClass}
              />
            </Field>

            <Field id="email" label="E-mail" required error={errors.email}>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                className={inputClass}
                {...invalid('email')}
              />
            </Field>
            <Field id="ens" label="Nome ENS" required error={errors.ens}>
              <div className="flex">
                <input
                  id="ens"
                  autoComplete="off"
                  spellCheck={false}
                  value={form.ens}
                  onChange={(e) => set('ens', e.target.value)}
                  className={`${inputClass} rounded-r-none`}
                  {...invalid('ens')}
                />
                <span className="grid h-10 place-items-center rounded-r-sm border border-l-0 border-brand/40 px-3 text-sm text-cream">
                  .eth
                </span>
              </div>
            </Field>
          </div>

          <label className="mt-6 flex w-fit cursor-pointer items-center gap-3 text-sm text-cream">
            <input
              type="checkbox"
              checked={form.useOther}
              onChange={(e) => set('useOther', e.target.checked)}
              className="size-4 accent-brand"
            />
            Usar outra carteira?
          </label>

          <div className="mt-6">
            <label htmlFor="note" className="mb-2 block text-sm text-cream">
              Observação do colecionador (opcional)
            </label>
            <textarea
              id="note"
              rows={6}
              value={form.note}
              onChange={(e) => set('note', e.target.value)}
              className={`${inputClass} h-[152px] max-w-[350px] resize-y py-2`}
            />
          </div>
        </form>

        <aside aria-label="Resumo do pedido" className="max-md:contents">
          <h2 className="text-lg font-bold text-cream max-md:hidden">Seus NFTs</h2>
          <div className="mt-1 flex justify-between text-sm font-bold text-cream max-md:hidden" aria-hidden="true">
            <span>NFTs</span>
            <span>Subtotal</span>
          </div>
          <ul className="mt-2 space-y-3 max-md:hidden">
            {quote.items.map((item) => {
              const nft = nfts[item.nftId]
              const edition = nft?.editions.find((e) => e.id === item.editionId)
              return (
                <li key={item.editionId} className="flex items-center gap-3 rounded-sm bg-surface pr-3">
                  {nft ? (
                    <img src={nft.image} alt="" width={68} height={68} className="size-[68px] rounded-sm object-cover" />
                  ) : (
                    <div className="size-[68px] animate-pulse bg-surface-2" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-cream">{nft?.name ?? 'Carregando…'}</p>
                    <p className="text-xs text-sand-dim">
                      {edition?.label}
                      {nft && ` · ID ${nft.name.match(/#\d+/)?.[0] ?? ''}`}
                    </p>
                  </div>
                  <span className="text-sm text-sand-dim">
                    <span className="sr-only">Quantidade </span>(x {item.quantity})
                  </span>
                  <span className="font-bold text-brand-text">{item.lineTotal} ETH</span>
                </li>
              )
            })}
          </ul>

          <p className="mt-4 text-center text-sm text-cream max-md:hidden">
            Tem um código promocional?{' '}
            <Link to="/carrinho" className="text-brand-text underline">
              Aplique aqui
            </Link>
          </p>

          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-cream max-md:hidden">
            <dt>Subtotal</dt>
            <dd className="text-lg">{quote.subtotal} ETH</dd>
            <dt className="text-sm">Desconto{quote.coupon ? ` (${quote.coupon})` : ' do lançamento'}</dt>
            <dd className="text-right text-sm">(-) {quote.discount}</dd>
            <dt>Taxa de rede</dt>
            <dd className="text-lg">{quote.networkFee} ETH</dd>
          </dl>
          <p className="mt-1 text-center text-[11px] text-sand-dim max-md:hidden">Taxa estimada</p>
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 border-t border-surface-2 pt-3 max-md:order-4 max-md:mt-0 max-md:flex max-md:justify-end max-md:gap-x-6 max-md:border-0 max-md:pt-0">
            <dt className="font-bold text-cream">Total</dt>
            <dd className="text-lg font-bold text-brand-text">{quote.total} ETH</dd>
          </dl>

          <fieldset className="mt-4 max-md:order-2 max-md:mt-0">
            <legend className="mb-3 w-full text-center font-bold text-cream max-md:text-left">Carteira e rede</legend>
            <div className="space-y-3">
              {WALLETS.map(([value, label]) => (
                <label
                  key={value}
                  className="flex h-11 cursor-pointer items-center gap-3 rounded-sm border border-brand/40 px-3 text-sm text-cream has-[:checked]:border-cream has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand max-md:h-16 max-md:rounded-2xl max-md:border-0 max-md:bg-surface max-md:px-4"
                >
                  <input
                    type="radio"
                    name="wallet-choice"
                    value={value}
                    checked={form.walletType === value}
                    onChange={() => set('walletType', value)}
                    className="size-4 accent-brand max-md:order-3"
                  />
                  <span
                    aria-hidden="true"
                    className="hidden size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-bold text-brand-text max-md:order-1 max-md:grid"
                  >
                    {label[0]}
                  </span>
                  <span className="max-md:order-2 max-md:flex-1">{label}</span>
                </label>
              ))}
            </div>
            {errors.walletType && (
              <p role="alert" className="mt-2 text-xs text-destructive">
                {errors.walletType}
              </p>
            )}
          </fieldset>

          {rejected && (
            <p role="alert" className="mt-4 text-sm text-destructive max-md:order-5 max-md:mt-0">
              O pedido foi recusado porque o estoque mudou. Revise o carrinho e tente de novo.
            </p>
          )}
          {mutation.isError && (
            <p role="alert" className="mt-4 text-sm text-destructive max-md:order-5 max-md:mt-0">
              {mutation.error.message}
              {transient && ' Você pode tentar de novo com segurança: não haverá cobrança duplicada.'}
            </p>
          )}
          {Object.values(errors).some(Boolean) && (
            <p role="alert" className="mt-4 text-sm text-destructive max-md:order-5 max-md:mt-0">
              Corrija os campos destacados para continuar.
            </p>
          )}

          <button
            type="submit"
            form="checkout-form"
            disabled={mutation.isPending}
            className="mt-6 h-11 w-full rounded-sm bg-brand font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream disabled:opacity-60 max-md:order-6 max-md:mt-2 max-md:h-14 max-md:rounded-full max-md:bg-gradient-to-r max-md:from-[#D9945A] max-md:to-[#8F5A2A]"
          >
            {mutation.isPending
              ? 'Processando pagamento…'
              : mutation.isError && transient
                ? 'Tentar de novo'
                : 'Confirmar compra'}
          </button>
          <Link to="/carrinho" className="mt-4 block text-center text-sm text-brand-text hover:text-cream max-md:hidden">
            Voltar ao carrinho
          </Link>
        </aside>
      </div>
    </main>
  )
}
