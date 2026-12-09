import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'

const FEATURES = [
  {
    letter: 'W',
    title: 'Segurança da carteira',
    text: 'Proteja sua carteira e colecione arte digital verificada com confiança.',
  },
  {
    letter: 'C',
    title: 'Criadores em destaque',
    text: 'Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.',
  },
  {
    letter: 'D',
    title: 'Alertas de lançamentos',
    text: 'Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.',
  },
]

const COLLECTION_LINKS = [
  ['digital-art', 'Arte digital'],
  ['photography', 'Fotografia'],
  ['music', 'Música'],
  ['art-3d', 'Arte 3D'],
  ['utility', 'Utilidade'],
] as const

function Social({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span
      role="img"
      aria-label={label}
      className="grid size-8 place-items-center rounded-md border border-brand-text/70 text-brand-text"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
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
      <h3 className="text-lg font-bold leading-tight text-cream">Antecipe-se ao próximo lançamento</h3>
      <div className="flex">
        <input
          type="email"
          required
          aria-label="Receber novidades"
          placeholder="digite seu e-mail..."
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setSent(false)
          }}
          className="h-10 min-w-0 flex-1 rounded-l-md bg-surface-2 px-3 text-sm text-cream placeholder:text-sand-dim focus-visible:outline-2 focus-visible:outline-brand"
        />
        <button
          type="submit"
          className="h-10 rounded-r-md bg-brand px-4 text-base font-bold text-ink hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
        >
          Enviar
        </button>
      </div>
      <p className="text-xs leading-5 text-sand">
        Receba lançamentos selecionados, histórias de criadores e novidades do mercado.
      </p>
      {/* Demonstração: não há backend de newsletter, então não fingimos um cadastro. */}
      {sent && (
        <p role="status" className="text-xs text-brand-text">
          Newsletter indisponível nesta demonstração. Nenhum dado foi enviado.
        </p>
      )}
    </form>
  )
}

const columnTitle = 'mb-3 text-lg font-bold text-cream'
const listItem = 'block text-sm text-sand'

export function Footer() {
  return (
    <footer className="mx-auto mt-24 w-full max-w-[1248px] px-6">
      <div className="bg-surface">
        <div className="grid gap-8 px-12 py-8 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1.1fr] lg:gap-0 lg:px-12">
          {FEATURES.map((f, i) => (
            <div key={f.title} className={`lg:px-6 ${i === 0 ? 'lg:pl-0' : 'lg:border-l lg:border-brand/60'}`}>
              <span
                aria-hidden="true"
                className="grid size-[74px] place-items-center rounded-full bg-brand text-3xl font-bold text-ink"
              >
                {f.letter}
              </span>
              <h3 className="mt-4 text-lg font-bold text-cream">{f.title}</h3>
              <p className="mt-2 text-sm leading-[22px] text-sand">{f.text}</p>
            </div>
          ))}
          <div className="lg:border-l lg:border-brand/60 lg:pl-4">
            <Newsletter />
          </div>
        </div>

        <div className="grid gap-4 bg-surface-2 px-8 py-5 text-sm text-cream sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <span className="font-bold">KURIO</span>
          <span>Feito para colecionadores, criadores e cultura</span>
          <span>contato@email.com</span>
          <span>+55 11 4002 8922</span>
        </div>

        <div className="grid gap-10 px-8 py-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h3 className={columnTitle}>Meu perfil</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/perfil" className={`${listItem} hover:text-cream`}>
                  Meu perfil
                </Link>
              </li>
              <li className={listItem}>Minha coleção</li>
              <li className={listItem}>Atividade</li>
              <li className={listItem}>Estúdio do criador</li>
              <li className={listItem}>Lista de interesse</li>
            </ul>
          </div>
          <div>
            <h3 className={columnTitle}>Central de ajuda</h3>
            <ul className="space-y-2">
              <li className={listItem}>Central de ajuda</li>
              <li className={listItem}>Como comprar NFTs</li>
              <li className={listItem}>Carteira e segurança</li>
              <li className={listItem}>Política do mercado</li>
              <li className={listItem}>Denunciar item</li>
            </ul>
          </div>
          <div>
            <h3 className={columnTitle}>Coleções</h3>
            <ul className="space-y-2">
              {COLLECTION_LINKS.map(([id, label]) => (
                <li key={id}>
                  <Link to="/" search={{ category: id }} className={`${listItem} hover:text-cream`}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className={columnTitle}>Redes sociais</h3>
            <div className="flex gap-2">
              <Social label="Facebook">
                <path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" />
              </Social>
              <Social label="Instagram">
                <path d="M7 3h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7a4 4 0 014-4zm0 2a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2H7zm5 2.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9zm0 2a2.5 2.5 0 100 5 2.5 2.5 0 000-5zm5-3a1 1 0 110 2 1 1 0 010-2z" />
              </Social>
              <Social label="X">
                <path d="M18.9 2H22l-7.4 8.4L23 22h-6.8l-5.3-6.9L4.8 22H1.7l7.9-9L1.3 2h7l4.8 6.3L18.9 2zm-1.2 18h1.7L6.7 3.9H4.9L17.7 20z" />
              </Social>
              <Social label="LinkedIn">
                <path d="M4.98 3.5a2.5 2.5 0 11-.02 5 2.5 2.5 0 01.02-5zM3 9.75h4V21H3V9.75zm6.5 0h3.8v1.54h.06c.53-1 1.82-2.04 3.75-2.04 4 0 4.74 2.63 4.74 6.05V21h-4v-4.9c0-1.17-.02-2.67-1.63-2.67-1.63 0-1.88 1.27-1.88 2.59V21h-4V9.75z" />
              </Social>
              <Social label="YouTube">
                <path d="M21.6 7.2a2.5 2.5 0 00-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 00-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 001.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 001.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5 3-5 3z" />
              </Social>
            </div>
            <h3 className="mb-3 mt-8 text-lg font-bold text-cream">Carteiras compatíveis</h3>
            <ul className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-brand/50 px-2 py-1 text-[9px] font-bold text-brand-text">
              {['METAMASK', 'WALLETCONNECT', 'COINBASE'].map((w, i) => (
                <li key={w} className="flex items-center gap-3">
                  {i > 0 && <span aria-hidden="true">•</span>}
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <p className="py-4 text-center text-sm text-cream">© 2026 Kurio. Propriedade digital para todos.</p>
    </footer>
  )
}
