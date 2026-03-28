import type {
  CalculatorInput,
  CalculatorResult,
  ManulifeEstimate,
  ManulifeRule,
  Pph21BreakdownItem,
  RangeRule,
} from "@/lib/rule-types"

export function getUpah(input: CalculatorInput) {
  return input.upahPokok + input.tunjanganJabatan + input.tunjanganMasaKerja
}

export function getMultiplierByMasaKerja(rules: RangeRule[], masaKerja: number) {
  const match = rules.find(
    (rule) => rule.startYear <= masaKerja && masaKerja < rule.endYear,
  )
  return match?.multiplier ?? 0
}

export function getManulifeOptionsByMasaKerja(
  rules: ManulifeRule[],
  jabatan: string,
  masaKerja: number,
): ManulifeEstimate | null {
  const masaKerjaRounded = Math.round(masaKerja)
  const normalizedPosition = jabatan.trim().toLowerCase()

  if (normalizedPosition === "") {
    return null
  }

  const rule = rules.find(
    (item) =>
      item.positionName.trim().toLowerCase() === normalizedPosition &&
      item.masaKerja === masaKerjaRounded,
  )

  if (!rule) {
    return null
  }

  return {
    positionName: rule.positionName,
    masaKerja: rule.masaKerja,
    minContributionNominal: rule.minContributionNominal,
    maxContributionNominal: rule.maxContributionNominal,
  }
}

function calculateProgressivePph21(baseAmount: number): {
  breakdown: Pph21BreakdownItem[]
  totalTax: number
} {
  const brackets = [
    { label: "0 - 50.000.000", limit: 50_000_000, rate: 0 },
    { label: ">50.000.000 - 100.000.000", limit: 100_000_000, rate: 0.05 },
    { label: ">100.000.000 - 500.000.000", limit: 500_000_000, rate: 0.15 },
    { label: ">500.000.000", limit: Number.POSITIVE_INFINITY, rate: 0.25 },
  ]

  let previousLimit = 0
  let remaining = Math.max(baseAmount, 0)
  const breakdown: Pph21BreakdownItem[] = []

  for (const bracket of brackets) {
    if (remaining <= 0) {
      breakdown.push({
        label: bracket.label,
        rate: bracket.rate,
        taxableAmount: 0,
        taxAmount: 0,
      })
      continue
    }

    const bracketCapacity =
      bracket.limit === Number.POSITIVE_INFINITY
        ? remaining
        : Math.max(bracket.limit - previousLimit, 0)

    const taxableAmount = Math.min(remaining, bracketCapacity)
    const taxAmount = taxableAmount * bracket.rate

    breakdown.push({
      label: bracket.label,
      rate: bracket.rate,
      taxableAmount,
      taxAmount,
    })

    remaining -= taxableAmount
    previousLimit = bracket.limit
  }

  const totalTax = breakdown.reduce((sum, item) => sum + item.taxAmount, 0)
  return { breakdown, totalTax }
}

export function calculatePesangon(
  input: CalculatorInput,
  pesangonRules: RangeRule[],
  penghargaanRules: RangeRule[],
  manulifeRules: ManulifeRule[],
  selectedManulifeNominal?: number,
): CalculatorResult {
  const upah = getUpah(input)
  const pesangonMultiplier = getMultiplierByMasaKerja(pesangonRules, input.masaKerja)
  const penghargaanMultiplier = getMultiplierByMasaKerja(
    penghargaanRules,
    input.masaKerja,
  )
  const manulifeRange = getManulifeOptionsByMasaKerja(
    manulifeRules,
    input.jabatan,
    input.masaKerja,
  )

  const uangPesangon = pesangonMultiplier * upah * 2
  const uangPenghargaan = penghargaanMultiplier * upah
  const penggantianPerumahanPengobatan =
    0.15 * (uangPesangon + uangPenghargaan)
  const apresiasiPerusahaan = upah
  const subtotalHak =
    uangPesangon +
    uangPenghargaan +
    penggantianPerumahanPengobatan +
    apresiasiPerusahaan

  const selectedNominalRaw = selectedManulifeNominal ?? 0
  const boundedManulifeNominal =
    manulifeRange === null
      ? 0
      : Math.min(
          Math.max(selectedNominalRaw, manulifeRange.minContributionNominal),
          manulifeRange.maxContributionNominal,
        )

  const setelahManulife = Math.max(subtotalHak - boundedManulifeNominal, 0)
  const pph21Result = calculateProgressivePph21(setelahManulife)
  const pph21Value = pph21Result.totalTax
  const hasilDiterima = setelahManulife - pph21Value

  return {
    upah,
    pesangonMultiplier,
    penghargaanMultiplier,
    uangPesangon,
    uangPenghargaan,
    penggantianPerumahanPengobatan,
    apresiasiPerusahaan,
    subtotalHak,
    manulifeRange,
    selectedManulifeNominal: boundedManulifeNominal,
    setelahManulife,
    pph21Breakdown: pph21Result.breakdown,
    pph21Value,
    hasilDiterima,
  }
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}
