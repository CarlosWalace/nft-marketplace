import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { Heart } from 'lucide-react'
import { sessionOptions } from '@/api/auth'
import { favoritesKey, favoritesOptions, setFavorite } from '@/api/shop'

type Props = {
  nftId: string
  name: string
  /** "icon": coração redondo sobre a imagem (cards). "labeled": botão com texto (detalhe). */
  variant?: 'icon' | 'labeled'
}

export function FavoriteButton({ nftId, name, variant = 'icon' }: Props) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const href = useRouterState({ select: (s) => s.location.href })
  const { data: user } = useQuery(sessionOptions)
  const { data: favorites = [] } = useQuery({ ...favoritesOptions, enabled: !!user })
  const isFavorite = favorites.includes(nftId)

  const mutation = useMutation({
    mutationFn: (favorite: boolean) => setFavorite(nftId, favorite),
    onMutate: async (favorite) => {
      await queryClient.cancelQueries({ queryKey: favoritesKey })
      const previous = queryClient.getQueryData<string[]>(favoritesKey)
      queryClient.setQueryData<string[]>(favoritesKey, (old = []) =>
        favorite ? [...old.filter((id) => id !== nftId), nftId] : old.filter((id) => id !== nftId),
      )
      return { previous }
    },
    onError: (_error, _favorite, context) => {
      queryClient.setQueryData(favoritesKey, context?.previous) // reverte a interface
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: favoritesKey }),
  })

  function toggle() {
    if (!user) {
      navigate({ to: '/login', search: { redirect: href } })
      return
    }
    mutation.mutate(!isFavorite)
  }

  const label = isFavorite ? `Remover ${name} dos favoritos` : `Favoritar ${name}`

  return (
    <div className="flex flex-col items-end gap-1">
      {variant === 'labeled' ? (
        <button
          type="button"
          onClick={toggle}
          disabled={mutation.isPending}
          aria-pressed={isFavorite}
          aria-label={label}
          className="inline-flex h-10 items-center gap-2 rounded-md border border-brand-text px-4 text-sm text-brand-text hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream disabled:opacity-60"
        >
          <Heart className={`size-5 ${isFavorite ? 'fill-brand-text' : ''}`} aria-hidden="true" />
          <span aria-hidden="true">{isFavorite ? 'Favoritado' : 'Favoritar'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={toggle}
          disabled={mutation.isPending}
          aria-pressed={isFavorite}
          aria-label={label}
          className="rounded-full bg-black/60 px-2.5 py-1 text-lg leading-none text-white"
        >
          <span aria-hidden="true">{isFavorite ? '♥' : '♡'}</span>
        </button>
      )}
      {mutation.isError && (
        <span role="alert" className="rounded bg-red-600 px-2 py-0.5 text-xs text-white">
          Não foi possível atualizar
        </span>
      )}
    </div>
  )
}
