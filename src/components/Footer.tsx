import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Mail, Phone } from 'lucide-react'

const FEATURES = [
  { letter: 'W', title: 'Segurança da carteira', text: 'Conecte sua carteira com confirmação em cada compra.' },
  { letter: 'C', title: 'Criadores em destaque', text: 'Perfis verificados e coleções com procedência clara.' },
  { letter: 'D', title: 'Alertas de lançamentos', text: 'Saiba antes quando novas edições forem liberadas.' },
]

function Social({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span
      role="img"
      aria-label={label}
      className="grid size-9 place-items-center rounded-full bg-surface-2 text-brand-text"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        {children}
      </svg>
    </span>
  )
}

function Newsletter() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    setSent(true)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <h3 className="text-lg font-bold text-cream">Antecipe-se ao próximo lançamento</h3>
      <div className="flex gap-2">
        <input
          type="email"
          required
          aria-label="Receber novidades"
          placeholder="Seu e-mail"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setSent(false)
          }}
          className="h-10 min-w-0 flex-1 rounded-md border border-surface-2 bg-surface-2 px-3 text-sm text-cream placeholder:text-sand-dim focus-visible:outline-2 focus-visible:outline-brand"
        />
        <button
          type="submit"
          className="h-10 rounded-md bg-[#2c1d12] px-4 text-sm text-brand-text hover:brightness-125 focus-visible:outline-2 focus-visible:outline-brand"
        >
          Enviar
        </button>
      </div>
      {/* Demonstração: não há backend de newsletter, então não fingimos um cadastro. */}
      {sent && (
        <p role="status" className="text-xs text-sand">
          Newsletter indisponível nesta demonstração. Nenhum dado foi enviado.
        </p>
      )}
    </form>
  )
}

const columnTitle = 'mb-4 text-lg font-bold text-cream'
const listItem = 'text-sm text-sand'

export function Footer() {
  return (
    <footer className="mt-24">
      <div className="mx-auto w-full max-w-[1248px] px-6">
        <div className="grid gap-8 rounded-lg bg-surface p-8 lg:grid-cols-[1fr_1fr_1fr_1.2fr] lg:gap-0">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className={`flex items-start gap-4 lg:px-6 ${i > 0 ? 'lg:border-l lg:border-surface-2' : 'lg:pl-0'}`}
            >
              <span
                aria-hidden="true"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-brand font-bold text-ink"
              >
                {f.letter}
              </span>
              <div>
                <h3 className="text-[17px] text-cream">{f.title}</h3>
                <p className="mt-1 text-sm text-sand">{f.text}</p>
              </div>
            </div>
          ))}
          <div className="lg:border-l lg:border-surface-2 lg:pl-6">
            <Newsletter />
          </div>
        </div>
      </div>

      <div className="mt-16 bg-surface-2">
        <div className="mx-auto flex w-full max-w-[1248px] flex-wrap items-center justify-between gap-4 px-6 py-5">
          <span className="font-bold text-cream">KURIO</span>
          <span className="text-sm text-sand">O mercado de arte digital para colecionadores e criadores.</span>
          <span className="flex items-center gap-2 text-sm text-sand">
            <Mail className="size-4 text-brand-text" aria-hidden="true" /> contato@kurio.test
          </span>
          <span className="flex items-center gap-2 text-sm text-sand">
            <Phone className="size-4 text-brand-text" aria-hidden="true" /> +55 (11) 4000-0000
          </span>
        </div>
      </div>

      <div className="bg-surface">
        <div className="mx-auto grid w-full max-w-[1248px] gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h3 className={columnTitle}>Meu perfil</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/perfil" className={`block ${listItem} hover:text-cream`}>
                  Minha conta
                </Link>
              </li>
              <li>
                <Link to="/carrinho" className={`block ${listItem} hover:text-cream`}>
                  Carrinho
                </Link>
              </li>
              <li className={listItem}>Favoritos</li>
            </ul>
          </div>
          <div>
            <h3 className={columnTitle}>Central de ajuda</h3>
            <ul className="space-y-2">
              <li className={listItem}>Como comprar</li>
              <li className={listItem}>Pagamentos e taxas</li>
              <li className={listItem}>Segurança</li>
            </ul>
          </div>
          <div>
            <h3 className={columnTitle}>Coleções</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" search={{ tab: 'new' }} className={`block ${listItem} hover:text-cream`}>
                  Novos lançamentos
                </Link>
              </li>
              <li>
                <Link to="/" search={{ tab: 'trending' }} className={`block ${listItem} hover:text-cream`}>
                  Em alta
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className={columnTitle}>Redes sociais</h3>
            <div className="flex gap-2">
              <Social label="Instagram">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="0.5" />
              </Social>
              <Social label="X">
                <path d="M4 4l16 16M20 4L4 20" />
              </Social>
              <Social label="YouTube">
                <rect x="2" y="5" width="20" height="14" rx="4" />
                <path d="M10 9l5 3-5 3z" />
              </Social>
              <Social label="Facebook">
                <path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" />
              </Social>
            </div>
            <h3 className="mb-3 mt-6 text-sm font-bold text-cream">Carteiras compatíveis</h3>
            <ul className="flex flex-wrap gap-2">
              {['METAMASK', 'WALLETCONNECT', 'COINBASE'].map((w) => (
                <li key={w} className="rounded-md bg-surface-2 px-2.5 py-1 text-[11px] text-sand">
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mx-auto w-full max-w-[1248px] border-t border-surface-2 px-6 py-6 text-sm text-sand">
          © 2026 Kurio. Propriedade digital para todos.
        </p>
      </div>
    </footer>
  )
}
