import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { logout, sessionOptions } from '@/api/auth'
import { cartOptions } from '@/api/shop'
import { Button } from '@/components/ui/button'
import { useRealtimeStatus, useRealtimeSync } from '@/realtime/hooks'
import { setSessionUser } from '@/lib/session-cache'

function LiveBadge() {
    const status = useRealtimeStatus()
    const label =
        status === 'connected' ? 'Ao vivo' : status === 'connecting' ? 'Conectando…' : 'Reconectando…'
    return (
        <span role="status" className="flex items-center gap-1.5 text-xs opacity-80">
            <span
                aria-hidden="true"
                className={`size-2 rounded-full ${status === 'connected' ? 'bg-green-500' : 'bg-amber-500'}`}
            />
            {label}
        </span>
    )
}

export function Header() {
    useRealtimeSync()
    const queryClient = useQueryClient()
    const navigate = useNavigate()
    const { data: user } = useQuery(sessionOptions)
    const { data: cart = [] } = useQuery({ ...cartOptions, enabled: !!user })
    const count = cart.reduce((total, item) => total + item.quantity, 0)

    const logoutMutation = useMutation({
        mutationFn: logout,
        // onSettled: sai da conta mesmo que a chamada à API falhe
        onSettled: () => {
            setSessionUser(queryClient, null)
            navigate({ to: '/' })
        },
    })

    return (
        <nav className="flex items-center gap-4 border-b p-4">
            <Link to="/">Início</Link>
            {user ? (
                <>
                    <Link to="/carrinho">Carrinho{count > 0 ? ` (${count})` : ''}</Link>
                    <Link to="/perfil">Perfil</Link>
                    <span className="ml-auto flex items-center gap-4">
                        <LiveBadge />
                        <span className="text-sm">Olá, {user.name}</span>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={logoutMutation.isPending}
                            onClick={() => logoutMutation.mutate()}
                        >
                            Sair
                        </Button>
                    </span>
                </>
            ) : (
                <span className="ml-auto flex items-center gap-4">
                    <LiveBadge />
                    <Link to="/login">Entrar</Link>
                    <Link to="/cadastro">Cadastrar</Link>
                </span>
            )}
        </nav>
    )
}