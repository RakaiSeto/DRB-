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
  getManulifeOptionsByMasaKerja,
  getMultiplierByMasaKerja,
  getUpah,
} from "@/lib/calculator"
import type { CalculatorResult } from "@/lib/rule-types"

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
  const [selectedManulifeOptionId, setSelectedManulifeOptionId] = useState("")

  const isLoadingRules =
    pesangonRuleApi.isLoading || penghargaanRuleApi.isLoading || manulifeRuleApi.isLoading

  const form = useForm({
    defaultValues: {
      upahPokok: 5000000,
      tunjanganJabatan: 1000000,
      tunjanganMasaKerja: 500000,
      masaKerja: 4,
    },
    onSubmit: ({ value }) => {
      setResult(
        calculatePesangon(
          value,
          pesangonRules,
          penghargaanRules,
          manulifeRules,
          selectedManulifeOptionId,
        ),
      )
    },
  })

  const values = form.useStore((state) => state.values)
  const upahPreview = getUpah(values)

  const pesangonMultiplierPreview = useMemo(
    () => getMultiplierByMasaKerja(pesangonRules, values.masaKerja),
    [pesangonRules, values.masaKerja],
  )

  const penghargaanMultiplierPreview = useMemo(
    () => getMultiplierByMasaKerja(penghargaanRules, values.masaKerja),
    [penghargaanRules, values.masaKerja],
  )

  const manulifeOptionsPreview = useMemo(
    () => getManulifeOptionsByMasaKerja(manulifeRules, values.masaKerja),
    [manulifeRules, values.masaKerja],
  )

  useEffect(() => {
    if (manulifeOptionsPreview.length === 0) {
      setSelectedManulifeOptionId("")
      return
    }

    const isCurrentOptionStillValid = manulifeOptionsPreview.some(
      (option) => option.optionId === selectedManulifeOptionId,
    )

    if (!isCurrentOptionStillValid) {
      setSelectedManulifeOptionId(manulifeOptionsPreview[0].optionId)
    }
  }, [manulifeOptionsPreview, selectedManulifeOptionId])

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
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault()
              event.stopPropagation()
              void form.handleSubmit()
            }}
          >
            <FormNumberField form={form} name="upahPokok" label="Upah Pokok" format="rupiah" />
            <FormNumberField
              form={form}
              name="tunjanganJabatan"
              label="Tunjangan Jabatan"
              format="rupiah"
            />
            <FormNumberField
              form={form}
              name="tunjanganMasaKerja"
              label="Tunjangan Masa Kerja"
              format="rupiah"
            />
            <FormNumberField
              form={form}
              name="masaKerja"
              label="Masa Kerja (tahun)"
            />

            <ReadOnlyField label="Upah (Total)" value={formatCurrency(upahPreview)} />
            <ReadOnlyField
              label="Pengali Pesangon"
              value={`${pesangonMultiplierPreview.toFixed(2)}x`}
            />
            <ReadOnlyField
              label="Pengali Penghargaan Masa Kerja"
              value={`${penghargaanMultiplierPreview.toFixed(2)}x`}
            />

            <div className="flex flex-col gap-2 md:col-span-2">
              <span className="text-sm font-medium text-slate-700">
                Opsi Manulife (nominal tetap)
              </span>
              <select
                className="h-10 w-full rounded-md border border-[var(--input)] bg-white px-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)] focus:ring-2 focus:ring-[var(--ring)]/20 disabled:bg-slate-100"
                value={selectedManulifeOptionId}
                onChange={(event) => setSelectedManulifeOptionId(event.target.value)}
                disabled={manulifeOptionsPreview.length === 0}
              >
                {manulifeOptionsPreview.length === 0 ? (
                  <option value="">Tidak ada opsi tersedia</option>
                ) : (
                  manulifeOptionsPreview.map((option) => (
                    <option key={option.optionId} value={option.optionId}>
                      {option.optionName} - {formatCurrency(option.contributionNominal)}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="md:col-span-2">
              <Button type="submit" disabled={isLoadingRules}>
                Hitung Pesangon
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {result ? <ResultSection result={result} /> : null}
    </div>
  )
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
            <Input
              type="number"
              min={0}
              step="any"
              value={field.state.value}
              onChange={(event) => {
                const nextValue = Number(event.target.value)
                field.handleChange(Number.isNaN(nextValue) ? 0 : nextValue)
              }}
            />
          )}
        </label>
      )}
    </form.Field>
  )
}

function CurrencyInput({ value, onValueChange }: { value: number; onValueChange: (value: number) => void }) {
  const [draft, setDraft] = useState(formatRupiahInput(value))

  useEffect(() => {
    if (draft === "") {
      return
    }

    setDraft(formatRupiahInput(value))
  }, [draft, value])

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
      onBlur={() => {
        if (draft === "") {
          setDraft(formatRupiahInput(0))
        }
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

function ResultSection({ result }: { result: CalculatorResult }) {
  const komponenHakRows = [
    {
      name: "Uang Pesangon",
      detail: `(${formatNumber(result.upah)} x ${result.pesangonMultiplier.toFixed(2)}) x 2`,
      value: result.uangPesangon,
    },
    {
      name: "Uang Penghargaan Masa Kerja",
      detail: `(${formatNumber(result.upah)} x ${result.penghargaanMultiplier.toFixed(2)}) x 1`,
      value: result.uangPenghargaan,
    },
    {
      name: "Penggantian Perumahan/Pengobatan",
      detail: `15% x (${formatNumber(result.uangPesangon)} + ${formatNumber(result.uangPenghargaan)})`,
      value: result.penggantianPerumahanPengobatan,
    },
    {
      name: "Apresiasi Perusahaan",
      detail: `${formatNumber(result.upah)} x 1`,
      value: result.apresiasiPerusahaan,
    },
  ]

  const subtotalHakRow = {
    name: "Subtotal Hak",
    detail: `${formatNumber(result.uangPesangon)} + ${formatNumber(result.uangPenghargaan)} + ${formatNumber(result.penggantianPerumahanPengobatan)} + ${formatNumber(result.apresiasiPerusahaan)}`,
    value: result.subtotalHak,
  }

  const pengurangRows = [
    {
      name: "Pengurang Iuran Manulife",
      detail: result.selectedManulifeOptionName
        ? `${result.selectedManulifeOptionName} (${formatNumber(result.selectedManulifeNominal)})`
        : "Tidak ada opsi",
      value: result.selectedManulifeNominal,
    },
    {
      name: "Setelah Dikurangi Manulife",
      detail: `${formatNumber(result.subtotalHak)} - ${formatNumber(result.selectedManulifeNominal)}`,
      value: result.setelahManulife,
    },
  ]

  const taxRows = result.pph21Breakdown.map((item) => ({
    name: `Pajak ${item.label}`,
    detail: `${formatNumber(item.taxableAmount)} x ${(item.rate * 100).toFixed(0)}%`,
    value: item.taxAmount,
  }))

  const totalPajakRow = {
    name: "Total Pajak PPh21",
    detail: "Akumulasi pajak progresif per lapisan",
    value: result.pph21Value,
  }

  const hasilDiterimaRow = {
    name: "Hasil yang Diterima",
    detail: `${formatNumber(result.setelahManulife)} - ${formatNumber(result.pph21Value)}`,
    value: result.hasilDiterima,
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hasil Perhitungan</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-800">Komponen Hak</p>
          <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
            <table className="min-w-full divide-y divide-[var(--border)] text-sm">
              <thead className="bg-[var(--muted)] text-left text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nama Hitungan</th>
                  <th className="px-4 py-3 font-semibold">Rinci Hitung</th>
                  <th className="px-4 py-3 text-right font-semibold">Hasil Hitung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] bg-white">
                {komponenHakRows.map((row) => (
                  <tr key={row.name}>
                    <td className="px-4 py-3 font-medium text-slate-800">{row.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{row.detail}</td>
                    <td className="px-4 py-3 text-right text-slate-800">
                      {formatCurrency(row.value)}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">{subtotalHakRow.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{subtotalHakRow.detail}</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">
                    {formatCurrency(subtotalHakRow.value)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-800">Pengurang Manulife</p>
          <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
            <table className="min-w-full divide-y divide-[var(--border)] text-sm">
              <thead className="bg-[var(--muted)] text-left text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nama Hitungan</th>
                  <th className="px-4 py-3 font-semibold">Rinci Hitung</th>
                  <th className="px-4 py-3 text-right font-semibold">Hasil Hitung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] bg-white">
                {pengurangRows.map((row) => (
                  <tr key={row.name}>
                    <td className="px-4 py-3 font-medium text-slate-800">{row.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{row.detail}</td>
                    <td className="px-4 py-3 text-right text-slate-800">
                      {formatCurrency(row.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-800">Pajak PPh21 Progresif</p>
          <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
            <table className="min-w-full divide-y divide-[var(--border)] text-sm">
              <thead className="bg-[var(--muted)] text-left text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nama Hitungan</th>
                  <th className="px-4 py-3 font-semibold">Rinci Hitung</th>
                  <th className="px-4 py-3 text-right font-semibold">Hasil Hitung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] bg-white">
                {taxRows.map((row) => (
                  <tr key={row.name}>
                    <td className="px-4 py-3 font-medium text-slate-800">{row.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{row.detail}</td>
                    <td className="px-4 py-3 text-right text-slate-800">
                      {formatCurrency(row.value)}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">{totalPajakRow.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{totalPajakRow.detail}</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">
                    {formatCurrency(totalPajakRow.value)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="min-w-full divide-y divide-[var(--border)] text-sm">
            <thead className="bg-[var(--muted)] text-left text-slate-700">
              <tr>
                <th className="px-4 py-3 font-semibold">Nama Hitungan</th>
                <th className="px-4 py-3 font-semibold">Rinci Hitung</th>
                <th className="px-4 py-3 text-right font-semibold">Hasil Hitung</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] bg-white">
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900">{hasilDiterimaRow.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700">{hasilDiterimaRow.detail}</td>
                <td className="px-4 py-3 text-right text-xl font-bold text-[var(--primary)]">
                  {formatCurrency(hasilDiterimaRow.value)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

      </CardContent>
    </Card>
  )
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(value)
}
