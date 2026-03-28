import { useEffect, useMemo, useRef, useState } from "react"
import { useForm } from "@tanstack/react-form"
import { createFileRoute } from "@tanstack/react-router"
import {
  useManulifeRuleApi,
  usePenghargaanRuleApi,
  usePesangonRuleApi,
} from "@/api/rules"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { calculatePesangon, formatCurrency, getUpah } from "@/lib/calculator"
import type { CalculatorInput, CalculatorResult, RangeRule } from "@/lib/rule-types"

export const Route = createFileRoute("/pesangon")({
  component: PesangonPage,
})

type FormValues = {
  upahPokok: number | null
  tunjanganJabatan: number | null
  tunjanganMasaKerja: number | null
  masaKerja: number | null
  jabatan: string
}

const defaultFormValues: FormValues = {
  upahPokok: null,
  tunjanganJabatan: null,
  tunjanganMasaKerja: null,
  masaKerja: null,
  jabatan: "",
}

const rupiahInputFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
})

function PesangonPage() {
  const pesangonRuleApi = usePesangonRuleApi()
  const penghargaanRuleApi = usePenghargaanRuleApi()
  const manulifeRuleApi = useManulifeRuleApi()
  const pesangonRules = pesangonRuleApi.data
  const penghargaanRules = penghargaanRuleApi.data
  const manulifeRules = manulifeRuleApi.data
  const [result, setResult] = useState<CalculatorResult | null>(null)
  const [submittedValues, setSubmittedValues] = useState<CalculatorInput | null>(null)
  const [selectedManulifeNominal, setSelectedManulifeNominal] = useState(0)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const isLoadingRules =
    pesangonRuleApi.isLoading ||
    penghargaanRuleApi.isLoading ||
    manulifeRuleApi.isLoading

  const form = useForm<FormValues>({
    defaultValues: defaultFormValues,
    onSubmit: ({ value }) => {
      const parsedInput = parseCalculatorInput(value)
      if (parsedInput === null) {
        setSubmitError("Semua field wajib diisi sebelum menghitung pesangon.")
        return
      }

      setSubmitError(null)
      const initialResult = calculatePesangon(
        parsedInput,
        pesangonRules,
        penghargaanRules,
        manulifeRules,
        0,
      )
      const initialManulife = initialResult.manulifeRange?.minContributionNominal ?? 0

      setSubmittedValues(parsedInput)
      setSelectedManulifeNominal(initialManulife)
      setResult(
        calculatePesangon(
          parsedInput,
          pesangonRules,
          penghargaanRules,
          manulifeRules,
          initialManulife,
        ),
      )
    },
  })

  const handleChangeManulifeNominal = (value: number) => {
    setSelectedManulifeNominal(value)

    if (submittedValues === null) {
      return
    }

    setResult(
      calculatePesangon(
        submittedValues,
        pesangonRules,
        penghargaanRules,
        manulifeRules,
        value,
      ),
    )
  }

  const handleClearData = () => {
    form.reset(defaultFormValues)
    setResult(null)
    setSubmittedValues(null)
    setSelectedManulifeNominal(0)
    setSubmitError(null)
  }

  const values = form.useStore((state) => state.values)
  const upahPreview = getUpah({
    upahPokok: values.upahPokok ?? 0,
    tunjanganJabatan: values.tunjanganJabatan ?? 0,
    tunjanganMasaKerja: values.tunjanganMasaKerja ?? 0,
    masaKerja: values.masaKerja ?? 0,
    jabatan: values.jabatan,
  })

  const pesangonRulePreview = useMemo(
    () => getRangeRuleByMasaKerja(pesangonRules, values.masaKerja),
    [pesangonRules, values.masaKerja],
  )

  const penghargaanRulePreview = useMemo(
    () => getRangeRuleByMasaKerja(penghargaanRules, values.masaKerja),
    [penghargaanRules, values.masaKerja],
  )

  const jabatanOptions = useMemo(
    () =>
      [...new Set(manulifeRules.map((item) => item.positionName))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [manulifeRules],
  )

  const klasifikasiHakRows = [
    {
      uraian: "Masa kerja untuk Pesangon",
      klasifikasi: formatRangeClassification(pesangonRulePreview),
      hak:
        pesangonRulePreview === null
          ? "-"
          : `${pesangonRulePreview.multiplier.toFixed(1)} x upah`,
    },
    {
      uraian: "Upah penghargaan masa kerja",
      klasifikasi: formatRangeClassification(penghargaanRulePreview),
      hak:
        penghargaanRulePreview === null
          ? "-"
          : `${penghargaanRulePreview.multiplier.toFixed(1)} x upah`,
    },
  ]

  return (
    <section className="relative mx-auto w-full max-w-4xl">
      <div className="flex min-w-0 flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Kalkulator Pesangon</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingRules ? (
              <p className="text-sm text-[var(--muted-foreground)]">Memuat rule perhitungan...</p>
            ) : null}
            <form
              className="space-y-6"
              onSubmit={(event) => {
                event.preventDefault()
                event.stopPropagation()
                void form.handleSubmit()
              }}
            >
              <section className="space-y-4 rounded-lg border border-[var(--border)] bg-white p-4">
                <p className="text-sm font-semibold text-slate-800">Komponen Pembentuk Upah</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  <span className="text-red-600">*</span> wajib diisi
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <FormNumberField form={form} name="upahPokok" label="Upah Pokok" format="rupiah" required />
                  </div>
                  <FormNumberField
                    form={form}
                    name="tunjanganJabatan"
                    label="Tunjangan Jabatan (Subordinat)"
                    format="rupiah"
                    required
                  />
                  <FormNumberField
                    form={form}
                    name="tunjanganMasaKerja"
                    label="Tunjangan Masa Kerja"
                    format="rupiah"
                    required
                  />
                  <div className="md:col-span-2">
                    <ReadOnlyField
                      label="Upah (Upah Pokok + Tunjangan Jabatan+Tunjangan Masa Kerja)"
                      value={formatCurrency(upahPreview)}
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-4 rounded-lg border border-[var(--border)] bg-white p-4">
                <p className="text-sm font-semibold text-slate-800">Masa Kerja dan Klasifikasi Hak</p>
                <div className="grid gap-4 md:grid-cols-2">
                  <FormNumberField form={form} name="masaKerja" label="Masa Kerja (tahun)" required />
                  <FormTextField
                    form={form}
                    name="jabatan"
                    label="Jabatan"
                    options={jabatanOptions}
                    required
                  />
                </div>
                <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
                  <table className="min-w-full divide-y divide-[var(--border)] text-sm">
                    <thead className="bg-[var(--muted)] text-left text-slate-700">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Uraian</th>
                        <th className="px-4 py-3 font-semibold">Klasifikasi</th>
                        <th className="px-4 py-3 font-semibold">Hak</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] bg-white">
                      {klasifikasiHakRows.map((row) => (
                        <tr key={row.uraian}>
                          <td className="px-4 py-3 font-medium text-slate-800">{row.uraian}</td>
                          <td className="px-4 py-3 text-slate-700">{row.klasifikasi}</td>
                          <td className="px-4 py-3 text-slate-800">{row.hak}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <div>
                <p className="mb-2 text-base text-slate-700">
                  apabila data sudah sesuai silahkan klik tombol dibawah ini
                </p>
                {submitError ? <p className="mb-2 text-sm text-red-600">{submitError}</p> : null}
                <Button type="submit" disabled={isLoadingRules}>
                  Hitung Pesangon
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {result ? (
          <ResultSection
            result={result}
            jabatan={submittedValues?.jabatan ?? ""}
            masaKerja={submittedValues?.masaKerja ?? 0}
            selectedManulifeNominal={selectedManulifeNominal}
            onChangeManulifeNominal={handleChangeManulifeNominal}
            onClearData={handleClearData}
          />
        ) : null}
      </div>

      <aside className="absolute left-full top-0 ml-6 hidden w-[320px] xl:block">
        <div className="sticky top-24 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 shadow-sm">
          <p className="text-sm font-semibold text-amber-900">Informasi</p>
          <p className="mt-1 text-xs leading-relaxed text-amber-800">
            Pertanyaan lebih lanjut silakan hubungi section HR.
          </p>
        </div>
      </aside>

      <aside className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 shadow-sm xl:hidden">
        <p className="text-sm font-semibold text-amber-900">Informasi</p>
        <p className="mt-1 text-xs leading-relaxed text-amber-800">
          Pertanyaan lebih lanjut silakan hubungi section HR.
        </p>
      </aside>
    </section>
  )
}

function getRangeRuleByMasaKerja(rules: RangeRule[], masaKerja: number | null): RangeRule | null {
  if (masaKerja === null) {
    return null
  }

  return (
    rules.find(
      (rule) => rule.startYear <= masaKerja && masaKerja < rule.endYear,
    ) ?? null
  )
}

function parseCalculatorInput(value: FormValues) {
  if (
    value.upahPokok === null ||
    value.tunjanganJabatan === null ||
    value.tunjanganMasaKerja === null ||
    value.masaKerja === null ||
    value.jabatan.trim() === ""
  ) {
    return null
  }

  return {
    upahPokok: value.upahPokok,
    tunjanganJabatan: value.tunjanganJabatan,
    tunjanganMasaKerja: value.tunjanganMasaKerja,
    masaKerja: value.masaKerja,
    jabatan: value.jabatan,
  }
}

function formatRangeClassification(rule: RangeRule | null) {
  if (rule === null) {
    return "-"
  }

  if (rule.endYear >= 999) {
    return `x >= ${formatYearValue(rule.startYear)} Tahun`
  }

  return `${formatYearValue(rule.startYear)} tahun <= x < ${formatYearValue(rule.endYear)} tahun`
}

function formatYearValue(value: number) {
  if (Number.isInteger(value)) {
    return String(value)
  }

  return value.toFixed(2).replace(/\.00$/, "")
}

function FormNumberField({
  form,
  name,
  label,
  format = "number",
  required = false,
}: {
  form: ReturnType<typeof useForm<FormValues>>
  name: "upahPokok" | "tunjanganJabatan" | "tunjanganMasaKerja" | "masaKerja"
  label: string
  format?: "number" | "rupiah"
  required?: boolean
}) {
  return (
    <form.Field name={name}>
      {(field) => (
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-slate-700">
            {label}
            {required ? <span className="ml-1 text-red-600">*</span> : null}
          </span>
          {format === "rupiah" ? (
            <CurrencyInput
              value={field.state.value}
              onValueChange={(nextValue) => field.handleChange(nextValue)}
            />
          ) : (
            <NumberInput
              value={field.state.value}
              onValueChange={(nextValue) => field.handleChange(nextValue)}
            />
          )}
        </label>
      )}
    </form.Field>
  )
}

function FormTextField({
  form,
  name,
  label,
  options,
  required = false,
}: {
  form: ReturnType<typeof useForm<FormValues>>
  name: "jabatan"
  label: string
  options: string[]
  required?: boolean
}) {
  return (
    <form.Field name={name}>
      {(field) => (
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-slate-700">
            {label}
            {required ? <span className="ml-1 text-red-600">*</span> : null}
          </span>
          <SearchableJabatanCombobox
            options={options}
            value={field.state.value}
            onChange={(nextValue) => field.handleChange(nextValue)}
          />
        </label>
      )}
    </form.Field>
  )
}

function SearchableJabatanCombobox({
  options,
  value,
  onChange,
}: {
  options: string[]
  value: string
  onChange: (value: string) => void
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState(value)
  const rootRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setQuery(value)
  }, [value])

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleOutsideClick)
    return () => document.removeEventListener("mousedown", handleOutsideClick)
  }, [])

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (normalizedQuery === "") {
      return options
    }

    return options.filter((option) => option.toLowerCase().includes(normalizedQuery))
  }, [options, query])

  return (
    <div ref={rootRef} className="relative">
      <Input
        value={query}
        placeholder="Cari dan pilih jabatan"
        autoComplete="off"
        onFocus={() => setIsOpen(true)}
        onChange={(event) => {
          const nextValue = event.target.value
          setQuery(nextValue)
          onChange(nextValue)
          setIsOpen(true)
        }}
      />

      {isOpen ? (
        <div className="absolute z-20 mt-1 max-h-52 w-full overflow-auto rounded-md border border-[var(--input)] bg-white shadow-lg">
          {filteredOptions.length === 0 ? (
            <p className="px-3 py-2 text-sm text-[var(--muted-foreground)]">Jabatan tidak ditemukan</p>
          ) : (
            filteredOptions.map((option) => (
              <button
                key={option}
                type="button"
                className="block w-full px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-100"
                onClick={() => {
                  setQuery(option)
                  onChange(option)
                  setIsOpen(false)
                }}
              >
                {option}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}

function NumberInput({ value, onValueChange }: { value: number | null; onValueChange: (value: number | null) => void }) {
  const [draft, setDraft] = useState(value === null ? "" : String(value))

  useEffect(() => {
    setDraft(value === null ? "" : String(value))
  }, [value])

  return (
    <Input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={draft}
      onChange={(event) => {
        const nextDraft = event.target.value.replace(/\D/g, "")

        if (nextDraft === "") {
          setDraft("")
          onValueChange(null)
          return
        }

        const nextValue = Number(nextDraft)
        setDraft(nextDraft)
        onValueChange(Number.isNaN(nextValue) ? null : nextValue)
      }}
    />
  )
}

function CurrencyInput({ value, onValueChange }: { value: number | null; onValueChange: (value: number | null) => void }) {
  const [draft, setDraft] = useState(value === null ? "" : formatRupiahInput(value))

  useEffect(() => {
    setDraft(value === null ? "" : formatRupiahInput(value))
  }, [value])

  return (
    <Input
      type="text"
      inputMode="numeric"
      value={draft}
      onChange={(event) => {
        const digitsOnly = event.target.value.replace(/\D/g, "")
        if (!digitsOnly) {
          setDraft("")
          onValueChange(null)
          return
        }

        const numericValue = Number(digitsOnly)
        onValueChange(numericValue)
        setDraft(formatRupiahInput(numericValue))
      }}
    />
  )
}

function formatRupiahInput(value: number) {
  return `Rp ${rupiahInputFormatter.format(Math.max(value, 0))}`
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <Input readOnly value={value} className="bg-slate-50" />
    </label>
  )
}

function ResultSection({
  result,
  jabatan,
  masaKerja,
  selectedManulifeNominal,
  onChangeManulifeNominal,
  onClearData,
}: {
  result: CalculatorResult
  jabatan: string
  masaKerja: number
  selectedManulifeNominal: number
  onChangeManulifeNominal: (value: number) => void
  onClearData: () => void
}) {
  const uangPesangonRow = {
    uraian: "1. Uang Pesangon",
    dasarPerhitungan: `${result.pesangonMultiplier.toFixed(1)} x upah`,
    kelipatanAlasanPhk: "2.0",
    nilaiDasarPerhitungan: result.upah,
    totalDiterima: result.uangPesangon,
  }

  const uangPenghargaanRow = {
    uraian: "2. Uang Penghargaan Masa Kerja",
    dasarPerhitungan: `${result.penghargaanMultiplier.toFixed(1)} x upah`,
    kelipatanAlasanPhk: "1.0",
    nilaiDasarPerhitungan: result.upah,
    totalDiterima: result.uangPenghargaan,
  }

  const uangPenggantianHakRow = {
    uraian: "3. Uang Penggantian Hak",
    subpoin:
      "Penggantian perumahan serta pengobatan dan perawatan sebesar 15% dari UP & UPMK",
    dasarPerhitungan: "15% x (Uang Pesangon + Uang Penghargaan Masa Kerja)",
    kelipatanAlasanPhk: "0.15",
    nilaiDasarPerhitungan: result.uangPesangon + result.uangPenghargaan,
    totalDiterima: result.penggantianPerumahanPengobatan,
  }

  const apresiasiRow = {
    uraian: "Apresiasi Perusahaan",
    dasarPerhitungan: "1.0 x upah",
    kelipatanAlasanPhk: "1.0",
    nilaiDasarPerhitungan: result.upah,
    totalDiterima: result.apresiasiPerusahaan,
  }

  const pph21SimulationRows = [
    {
      label: "Tarif 0% (Rp0 - Rp50 juta)",
      taxableAmount: result.pph21Breakdown[0]?.taxableAmount ?? 0,
      taxAmount: result.pph21Breakdown[0]?.taxAmount ?? 0,
    },
    {
      label: "Tarif 5% (>Rp50 juta - Rp100 juta)",
      taxableAmount: result.pph21Breakdown[1]?.taxableAmount ?? 0,
      taxAmount: result.pph21Breakdown[1]?.taxAmount ?? 0,
    },
    {
      label: "Tarif 15% (>Rp100 juta - Rp500 juta)",
      taxableAmount: result.pph21Breakdown[2]?.taxableAmount ?? 0,
      taxAmount: result.pph21Breakdown[2]?.taxAmount ?? 0,
    },
    {
      label: "Tarif 25% (>Rp500 juta)",
      taxableAmount: result.pph21Breakdown[3]?.taxableAmount ?? 0,
      taxAmount: result.pph21Breakdown[3]?.taxAmount ?? 0,
    },
  ]

  const manulifeRange = result.manulifeRange
  const hasManulifeRange = manulifeRange !== null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Perhitungan</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2 pt-1">
          <p className="text-sm font-semibold text-slate-800">Nilai Perhitungan</p>
          <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
            <table className="min-w-full divide-y divide-[var(--border)] text-sm">
              <thead className="bg-[var(--muted)] text-left text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Uraian</th>
                  <th className="px-4 py-3 font-semibold">Dasar Perhitungan</th>
                  <th className="px-4 py-3 font-semibold">Kelipatan berdasarkan alasan PHK</th>
                  <th className="px-4 py-3 text-right font-semibold">Nilai dasar perhitungan</th>
                  <th className="px-4 py-3 text-right font-semibold">Total Diterima</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] bg-white">
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-800">{uangPesangonRow.uraian}</td>
                  <td className="px-4 py-3 text-slate-700">{uangPesangonRow.dasarPerhitungan}</td>
                  <td className="px-4 py-3 text-slate-700">{uangPesangonRow.kelipatanAlasanPhk}</td>
                  <td className="px-4 py-3 text-right text-slate-800">
                    {formatCurrency(uangPesangonRow.nilaiDasarPerhitungan)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-800">
                    {formatCurrency(uangPesangonRow.totalDiterima)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-800">{uangPenghargaanRow.uraian}</td>
                  <td className="px-4 py-3 text-slate-700">{uangPenghargaanRow.dasarPerhitungan}</td>
                  <td className="px-4 py-3 text-slate-700">{uangPenghargaanRow.kelipatanAlasanPhk}</td>
                  <td className="px-4 py-3 text-right text-slate-800">
                    {formatCurrency(uangPenghargaanRow.nilaiDasarPerhitungan)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-800">
                    {formatCurrency(uangPenghargaanRow.totalDiterima)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-800">{uangPenggantianHakRow.uraian}</td>
                  <td rowSpan={2} className="px-4 py-3 align-middle text-slate-700">
                    {uangPenggantianHakRow.dasarPerhitungan}
                  </td>
                  <td rowSpan={2} className="px-4 py-3 align-middle text-slate-700">
                    {uangPenggantianHakRow.kelipatanAlasanPhk}
                  </td>
                  <td rowSpan={2} className="px-4 py-3 text-right align-middle text-slate-800">
                    {formatCurrency(uangPenggantianHakRow.nilaiDasarPerhitungan)}
                  </td>
                  <td rowSpan={2} className="px-4 py-3 text-right align-middle text-slate-800">
                    {formatCurrency(uangPenggantianHakRow.totalDiterima)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <ul className="list-disc pl-5">
                      <li>{uangPenggantianHakRow.subpoin}</li>
                    </ul>
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-800">{apresiasiRow.uraian}</td>
                  <td className="px-4 py-3 text-slate-700">{apresiasiRow.dasarPerhitungan}</td>
                  <td className="px-4 py-3 text-slate-700">{apresiasiRow.kelipatanAlasanPhk}</td>
                  <td className="px-4 py-3 text-right text-slate-800">
                    {formatCurrency(apresiasiRow.nilaiDasarPerhitungan)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-800">
                    {formatCurrency(apresiasiRow.totalDiterima)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={4} className="bg-[var(--muted)] px-4 py-4 text-base font-bold text-slate-900">
                    Total (Belum Dikurangi Iuran Manulife)
                  </td>
                  <td className="bg-[var(--muted)] px-4 py-4 text-right text-lg font-bold text-slate-900">
                    {formatCurrency(result.subtotalHak)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-800">Perhitungan Iuran Manulife</p>
          <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
            <p className="text-xs font-semibold text-blue-900">Informasi Iuran Manulife</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-blue-800">
              <li>
                Iuran Manulife hanya dari iuran perusahaan, untuk iuran dari masing-masing karyawan tidak termasuk dan dapat diambil keseluruhan.
              </li>
              <li>
                Untuk pembayaran Manulife akan diperhitungkan pajak 5% (flat).
              </li>
            </ol>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-white p-4">
            {manulifeRange === null ? (
              <p className="text-xl text-[var(--muted-foreground)]">
                Nilai Manulife untuk jabatan {jabatan || "-"} dan masa kerja {Math.round(masaKerja)} tahun belum tercatat. Silakan hubungi HR.
              </p>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-slate-700">
                  Jabatan {manulifeRange.positionName} - Masa kerja {manulifeRange.masaKerja} tahun
                </p>
                <input
                  className="w-full"
                  type="range"
                  min={manulifeRange.minContributionNominal}
                  max={manulifeRange.maxContributionNominal}
                  step={1}
                  value={selectedManulifeNominal}
                  onChange={(event) => onChangeManulifeNominal(Number(event.target.value))}
                />
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-700">Nominal Iuran Manulife (Rp)</span>
                  <CurrencyInput
                    value={selectedManulifeNominal}
                    onValueChange={(value) => onChangeManulifeNominal(value ?? 0)}
                  />
                </label>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Min {formatCurrency(manulifeRange.minContributionNominal)} - Max {formatCurrency(manulifeRange.maxContributionNominal)}
                </p>
              </div>
            )}
          </div>
        </div>

        {hasManulifeRange ? (
          <div className="space-y-2 pt-1">
            <p className="text-sm font-semibold text-slate-800">Iuran Manulife</p>
            <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
              <table className="min-w-full divide-y divide-[var(--border)] text-sm">
                <tbody className="divide-y divide-[var(--border)] bg-white">
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      Simulasi Iuran Manulife yang dibayarkan Perusahaan
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(result.selectedManulifeNominal)}
                    </td>
                  </tr>
                  <tr>
                    <td className="bg-[var(--muted)] px-4 py-3 text-sm font-bold text-slate-900">
                      TOTAL DITERIMA (BELUM DIKURANGI PAJAK)
                    </td>
                    <td className="bg-[var(--muted)] px-4 py-3 text-right text-base font-bold text-slate-900">
                      {formatCurrency(result.setelahManulife)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {hasManulifeRange ? (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-800">Simulasi Perhitungan PPh 21 Final (Uang Pesangon)</p>
            <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
              <table className="min-w-full divide-y divide-[var(--border)] text-sm">
                <tbody className="divide-y divide-[var(--border)] bg-white">
                  {pph21SimulationRows.map((row) => (
                    <tr key={row.label}>
                      <td className="px-4 py-3 font-medium text-slate-800">{row.label}</td>
                      <td className="px-4 py-3 text-right text-slate-700">
                        {formatDashCurrency(row.taxableAmount)}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-900">
                        {formatDashCurrency(row.taxAmount)}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td className="bg-[var(--muted)] px-4 py-3 font-bold text-slate-900">
                      Total Simulasi PPH 21 Final
                    </td>
                    <td className="bg-[var(--muted)] px-4 py-3" />
                    <td className="bg-[var(--muted)] px-4 py-3 text-right text-base font-bold text-slate-900">
                      {formatCurrency(result.pph21Value)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {hasManulifeRange ? (
          <div className="rounded-lg border border-[var(--border)] bg-white px-4 py-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <p className="text-base font-semibold text-slate-800 md:text-xl">
                Simulasi pesangon yang diterima karyawan setelah dikurangi PPH 21
              </p>
              <p className="text-right text-xl font-bold text-[var(--primary)]">
                {formatCurrency(result.hasilDiterima)}
              </p>
            </div>
          </div>
        ) : null}

        <Button type="button" variant="danger" className="w-full" onClick={onClearData}>
          Clear Data
        </Button>
      </CardContent>
    </Card>
  )
}

function formatDashCurrency(value: number) {
  if (value === 0) {
    return "-"
  }

  return formatCurrency(value)
}
