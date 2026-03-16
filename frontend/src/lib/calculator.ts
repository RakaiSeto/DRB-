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
  masaKerja: number,
): ManulifeEstimate[] {
  return rules
    .filter((rule) => rule.startYear <= masaKerja && masaKerja < rule.endYear)
    .map((rule) => ({
      optionId: rule.id,
      optionName: rule.optionName,
      contributionNominal: rule.contributionNominal,
    }))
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
  selectedManulifeOptionId?: string,
): CalculatorResult {
  const upah = getUpah(input)
  const pesangonMultiplier = getMultiplierByMasaKerja(pesangonRules, input.masaKerja)
  const penghargaanMultiplier = getMultiplierByMasaKerja(
    penghargaanRules,
    input.masaKerja,
  )
  const manulifeOptions = getManulifeOptionsByMasaKerja(
    manulifeRules,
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

  const selectedOption =
    selectedManulifeOptionId === undefined || selectedManulifeOptionId === ""
      ? null
      : manulifeOptions.find((option) => option.optionId === selectedManulifeOptionId) ?? null

  const selectedManulifeNominal = selectedOption?.contributionNominal ?? 0
  const setelahManulife = Math.max(subtotalHak - selectedManulifeNominal, 0)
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
    manulifeOptions,
    selectedManulifeOptionName: selectedOption?.optionName ?? null,
    selectedManulifeNominal,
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
