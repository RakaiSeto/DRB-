import { useEffect, useMemo, useState } from "react"
import { useForm } from "@tanstack/react-form"
import { createFileRoute } from "@tanstack/react-router"
import { useManulifeRuleApi, usePenghargaanRuleApi, usePesangonRuleApi } from "@/api/rules"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  calculatePesangon,
  formatCurrency,
  getUpah,
} from "@/lib/calculator"
import type { CalculatorResult, RangeRule } from "@/lib/rule-types"

export const Route = createFileRoute("/pesangon")({
  component: PesangonPage,
})

type FormValues = {
  upahPokok: number
  tunjanganJabatan: number
  tunjanganMasaKerja: number
  masaKerja: number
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
  const [submittedValues, setSubmittedValues] = useState<FormValues | null>(null)
  const [selectedManulifeOptionId, setSelectedManulifeOptionId] = useState("")

  const isLoadingRules =
    pesangonRuleApi.isLoading || penghargaanRuleApi.isLoading || manulifeRuleApi.isLoading

  const form = useForm({
    defaultValues: {
      upahPokok: 0,
      tunjanganJabatan: 0,
      tunjanganMasaKerja: 0,
      masaKerja: 4,
    },
    onSubmit: ({ value }) => {
      setSubmittedValues(value)
      setSelectedManulifeOptionId("")
    },
  })

  useEffect(() => {
    if (submittedValues === null) {
      return
    }

    setResult(
      calculatePesangon(
        submittedValues,
        pesangonRules,
        penghargaanRules,
        manulifeRules,
        selectedManulifeOptionId,
      ),
    )
  }, [
    manulifeRules,
    penghargaanRules,
    pesangonRules,
    selectedManulifeOptionId,
    submittedValues,
  ])

  const values = form.useStore((state) => state.values)
  const upahPreview = getUpah(values)

  const pesangonRulePreview = useMemo(
    () => getRangeRuleByMasaKerja(pesangonRules, values.masaKerja),
    [pesangonRules, values.masaKerja],
  )

  const penghargaanRulePreview = useMemo(
    () => getRangeRuleByMasaKerja(penghargaanRules, values.masaKerja),
    [penghargaanRules, values.masaKerja],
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
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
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
              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <FormNumberField form={form} name="upahPokok" label="Upah Pokok" format="rupiah" />
                </div>
                <FormNumberField
                  form={form}
                  name="tunjanganJabatan"
                  label="Tunjangan Jabatan (Subordinat)"
                  format="rupiah"
                />
                <FormNumberField
                  form={form}
                  name="tunjanganMasaKerja"
                  label="Tunjangan Masa Kerja"
                  format="rupiah"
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
                <FormNumberField form={form} name="masaKerja" label="Masa Kerja (tahun)" />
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
          selectedManulifeOptionId={selectedManulifeOptionId}
          onSelectManulifeOption={setSelectedManulifeOptionId}
        />
      ) : null}
    </div>
  )
}

function getRangeRuleByMasaKerja(rules: RangeRule[], masaKerja: number): RangeRule | null {
  return (
    rules.find(
      (rule) => rule.startYear <= masaKerja && masaKerja < rule.endYear,
    ) ?? null
  )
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
}: {
  form: ReturnType<typeof useForm<FormValues>>
  name: keyof FormValues
  label: string
  format?: "number" | "rupiah"
}) {
  return (
    <form.Field name={name}>
      {(field) => (
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-slate-700">{label}</span>
          {format === "rupiah" ? (
            <CurrencyInput
              value={Number(field.state.value) || 0}
              onValueChange={(nextValue) => field.handleChange(nextValue)}
            />
          ) : (
            <NumberInput
              value={Number(field.state.value) || 0}
              onValueChange={(nextValue) => field.handleChange(nextValue)}
            />
          )}
        </label>
      )}
    </form.Field>
  )
}

function NumberInput({ value, onValueChange }: { value: number; onValueChange: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value))

  useEffect(() => {
    if (draft === "") {
      return
    }

    setDraft(String(value))
  }, [draft, value])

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
          onValueChange(0)
          return
        }

        const nextValue = Number(nextDraft)
        setDraft(nextDraft)
        onValueChange(Number.isNaN(nextValue) ? 0 : nextValue)
      }}
      onBlur={() => {
        if (draft === "") {
          onValueChange(0)
          setDraft("0")
        }
      }}
    />
  )
}

function CurrencyInput({ value, onValueChange }: { value: number; onValueChange: (value: number) => void }) {
  const [draft, setDraft] = useState(value === 0 ? "" : formatRupiahInput(value))

  useEffect(() => {
    setDraft(value === 0 ? "" : formatRupiahInput(value))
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
          onValueChange(0)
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
  selectedManulifeOptionId,
  onSelectManulifeOption,
}: {
  result: CalculatorResult
  selectedManulifeOptionId: string
  onSelectManulifeOption: (value: string) => void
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

  const hasManulifeSelection =
    selectedManulifeOptionId !== "" &&
    result.manulifeOptions.some((option) => option.optionId === selectedManulifeOptionId)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Perhitungan</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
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
          <div className="rounded-lg border border-[var(--border)] bg-white p-4">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-slate-700">Pilih Opsi Iuran Manulife</span>
              <select
                className="h-10 w-full rounded-md border border-[var(--input)] bg-white px-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)] focus:ring-2 focus:ring-[var(--ring)]/20 disabled:bg-slate-100"
                value={selectedManulifeOptionId}
                onChange={(event) => onSelectManulifeOption(event.target.value)}
                disabled={result.manulifeOptions.length === 0}
              >
                <option value="">Pilih opsi iuran Manulife</option>
                {result.manulifeOptions.map((option) => (
                  <option key={option.optionId} value={option.optionId}>
                    {option.optionName} - {formatCurrency(option.contributionNominal)}
                  </option>
                ))}
              </select>
            </label>
            {!hasManulifeSelection ? (
              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                Pilih opsi iuran Manulife untuk menampilkan pengurang, pajak PPh21, dan hasil diterima.
              </p>
            ) : null}
          </div>
        </div>

        {hasManulifeSelection ? (
          <div className="space-y-2">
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

        {hasManulifeSelection ? (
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

        {hasManulifeSelection ? (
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
