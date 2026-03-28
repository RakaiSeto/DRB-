export type RuleId = string

export type RangeRule = {
  id: RuleId
  startYear: number
  endYear: number
  multiplier: number
}

export type ManulifeRule = {
  id: RuleId
  positionName: string
  masaKerja: number
  minContributionNominal: number
  maxContributionNominal: number
}

export type CalculatorInput = {
  upahPokok: number
  tunjanganJabatan: number
  tunjanganMasaKerja: number
  masaKerja: number
  jabatan: string
}

export type ManulifeEstimate = {
  positionName: string
  masaKerja: number
  minContributionNominal: number
  maxContributionNominal: number
}

export type Pph21BreakdownItem = {
  label: string
  rate: number
  taxableAmount: number
  taxAmount: number
}

export type CalculatorResult = {
  upah: number
  pesangonMultiplier: number
  penghargaanMultiplier: number
  uangPesangon: number
  uangPenghargaan: number
  penggantianPerumahanPengobatan: number
  apresiasiPerusahaan: number
  subtotalHak: number
  manulifeRange: ManulifeEstimate | null
  selectedManulifeNominal: number
  setelahManulife: number
  pph21Breakdown: Pph21BreakdownItem[]
  pph21Value: number
  hasilDiterima: number
}

export type EditableRangeRule = Omit<RangeRule, "id">
export type EditableManulifeRule = {
  positionName: string
  masaKerja: number
  minContributionNominal: number
  maxContributionNominal: number
}
