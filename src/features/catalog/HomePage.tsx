import { useQuery } from '@tanstack/react-query'
import { nftListOptions } from '@/api/nfts'

export function HomePage() {
    const { data, isPending, isError, error, refetch } = useQuery(nftListOptions({ page: 1 }))

    if (isPending) return <p className="p-8">Carregando…</p>
    if (isError)
        return (
            <div className="p-8">
                <p>Erro: {error.message}</p>
                <button onClick={() => refetch()}>Tentar de novo</button>
            </div>
        )
    if (data.items.length === 0) return <p className="p-8">Nenhum NFT encontrado.</p>

    return (
        <ul className="p-8">
            {data.items.map((nft) => (
                <li key={nft.id}>
                    {nft.name} — {nft.editions[0].price} ETH
                </li>
            ))}
            <li className="mt-2 text-sm">Total: {data.total}</li>
        </ul>
    )
}