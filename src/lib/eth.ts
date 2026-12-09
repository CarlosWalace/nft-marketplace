const DECIMALS = 18
const ONE = 10n ** 18n

/** "1.25" -> unidades inteiras (bigint). Evita erros de ponto flutuante. */
export function parseEth(value: string): bigint {
    const [int, frac = ''] = value.trim().split('.')
    return BigInt(int || '0') * ONE + BigInt(frac.padEnd(DECIMALS, '0').slice(0, DECIMALS))
}

/** bigint -> "1.25" (mínimo de 2 casas, sem zeros sobrando). */
export function formatEth(units: bigint): string {
    const int = units / ONE
    let frac = (units % ONE).toString().padStart(DECIMALS, '0').replace(/0+$/, '')
    if (frac.length < 2) frac = frac.padEnd(2, '0')
    return `${int}.${frac}`
}