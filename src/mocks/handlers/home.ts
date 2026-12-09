import { http, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import type { Article, HeroSlide, HomeContent, Promo } from '@/api/types'
import { getDb } from '../db'

const HERO: HeroSlide[] = [
  {
    id: 'hero-1',
    eyebrow: 'Bem-vindo à Kurio',
    title: 'SEJA DONO DO FUTURO DA ARTE DIGITAL',
    text: 'Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte digital rara, apoie artistas e tenha uma parte da cultura da internet.',
    cta: 'EXPLORAR',
    image: '/nfts/hero-emerald.webp',
    imageAlt: 'Macaco de óculos redondos e jaqueta verde',
  },
  {
    id: 'hero-2',
    eyebrow: 'Coleção em destaque',
    title: 'PEÇAS RARAS QUE CONTAM HISTÓRIAS',
    text: 'Conheça edições limitadas assinadas por artistas verificados. Cada NFT traz procedência clara e um histórico transparente de proprietários.',
    cta: 'EXPLORAR',
    image: '/nfts/hero-sage.webp',
    imageAlt: 'Gorila de chapéu verde e moletom roxo',
  },
  {
    id: 'hero-3',
    eyebrow: 'Novos criadores',
    title: 'DESCUBRA A PRÓXIMA ONDA DA CULTURA DIGITAL',
    text: 'Acompanhe lançamentos de criadores emergentes e seja um dos primeiros a colecionar obras que ainda vão fazer barulho.',
    cta: 'EXPLORAR',
    image: '/nfts/hero-neon.webp',
    imageAlt: 'Gorila de jaqueta clara e gola alta verde',
  },
]

const PROMOS: Promo[] = [
  {
    id: 'promo-1',
    title: 'Lançamentos gênesis de edição limitada',
    text: 'Colecione edições escassas diretamente dos criadores antes da revelação pública.',
    cta: 'Explorar',
    image: '/nfts/hero-emerald.webp',
  },
  {
    id: 'promo-2',
    title: 'Arte digital selecionada e muito mais',
    text: 'Explore novos artistas, coleções verificadas e obras digitais que definem a cultura digital.',
    cta: 'Explorar',
    image: '/nfts/hero-neon.webp',
  },
]

const ARTICLES: Article[] = [
  {
    id: 'article-1',
    image: '/nfts/neon-vessel.webp',
    date: '12 de setembro',
    readTime: 'Leitura de 6 min',
    title: 'Como funciona a propriedade de NFTs',
    excerpt: 'Aprenda a colecionar, negociar e verificar ativos digitais.',
  },
  {
    id: 'article-2',
    image: '/nfts/emerald-ape.webp',
    date: '13 de setembro',
    readTime: 'Leitura de 2 min',
    title: '10 artistas digitais para acompanhar',
    excerpt: 'Conheça criadores que moldam a cultura digital.',
  },
  {
    id: 'article-3',
    image: '/nfts/sage-nomad.webp',
    date: '15 de setembro',
    readTime: 'Leitura de 3 min',
    title: 'Raridade, atributos e procedência',
    excerpt: 'Entenda raridade, procedência, direitos autorais e utilidade.',
  },
  {
    id: 'article-4',
    image: '/nfts/golden-beat.webp',
    date: '15 de setembro',
    readTime: 'Leitura de 2 min',
    title: 'Como proteger sua carteira',
    excerpt: 'Proteja sua carteira, seus ativos e sua identidade.',
  },
]

const FEATURED_ID = 'nft-2'

export const homeHandlers = [
  http.get<PathParams, DefaultBodyType, DefaultBodyType>('/api/home', () => {
    const featured = getDb().nfts.find((n) => n.id === FEATURED_ID) ?? getDb().nfts[0]
    const body: HomeContent = { hero: HERO, featured, featuredImage: '/nfts/hero-sage.webp', promos: PROMOS, articles: ARTICLES }
    return HttpResponse.json(body)
  }),
]
