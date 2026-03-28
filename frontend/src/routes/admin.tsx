import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { createFileRoute } from "@tanstack/react-router"
import axios from "axios"
import { api } from "@/api/client"
import {
  useManulifeRuleApi,
  usePenghargaanRuleApi,
  usePesangonRuleApi,
  type RuleActions,
} from "@/api/rules"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Modal } from "@/components/ui/modal"
import { formatCurrency } from "@/lib/calculator"
import type {
  EditableManulifeRule,
  EditableRangeRule,
  ManulifeRule,
  RangeRule,
  RuleId,
} from "@/lib/rule-types"

export const Route = createFileRoute("/admin")({
  component: AdminPage,
})

type AdminAuthState = "checking" | "unauthenticated" | "authenticated"
type AdminTab = "pesangon" | "penghargaan" | "manulife"

function AdminPage() {
  const pesangon = usePesangonRuleApi()
  const penghargaan = usePenghargaanRuleApi()
  const manulife = useManulifeRuleApi()
  const [authState, setAuthState] = useState<AdminAuthState>("checking")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [authError, setAuthError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState<AdminTab>("pesangon")
  const isLoadingRules =
    pesangon.isLoading ||
    penghargaan.isLoading ||
    manulife.isLoading

  useEffect(() => {
    let isMounted = true

    async function checkSession() {
      try {
        const response = await api.get<{ authenticated: boolean }>("/api/admin/session")
        if (!isMounted) {
          return
        }
        setAuthState(response.data.authenticated ? "authenticated" : "unauthenticated")
      } catch {
        if (!isMounted) {
          return
        }
        setAuthState("unauthenticated")
        setAuthError("Gagal memeriksa sesi admin. Silakan coba login ulang.")
      }
    }

    void checkSession()

    return () => {
      isMounted = false
    }
  }, [])

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!username.trim() || !password) {
      setAuthError("Username dan password wajib diisi.")
      return
    }

    setIsSubmitting(true)
    setAuthError(null)

    try {
      await api.post("/api/admin/login", {
        username: username.trim(),
        password,
      })
      setAuthState("authenticated")
      setPassword("")
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message
        setAuthError(typeof message === "string" ? message : "Login admin gagal.")
      } else {
        setAuthError("Login admin gagal.")
      }
      setAuthState("unauthenticated")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleLogout() {
    try {
      await api.post("/api/admin/logout")
    } finally {
      setAuthState("unauthenticated")
      setUsername("")
      setPassword("")
      setAuthError(null)
    }
  }

  function handleUnauthorized() {
    setAuthState("unauthenticated")
    setAuthError("Sesi admin habis. Silakan login ulang.")
    setPassword("")
  }

  if (authState === "checking") {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-[var(--muted-foreground)]">
          Memeriksa akses admin...
        </CardContent>
      </Card>
    )
  }

  if (authState === "unauthenticated") {
    return (
      <AdminLoginWall
        username={username}
        password={password}
        error={authError}
        isSubmitting={isSubmitting}
        onUsernameChange={setUsername}
        onPasswordChange={setPassword}
        onSubmit={handleLogin}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Rule Management Panel</h2>
          <p className="text-sm text-[var(--muted-foreground)]">
            Semua perubahan rule tersimpan di backend.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={handleLogout}>
          Logout
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 rounded-lg border border-[var(--border)] bg-[var(--muted)] p-2">
        <Button
          type="button"
          variant={activeTab === "pesangon" ? "primary" : "outline"}
          onClick={() => setActiveTab("pesangon")}
        >
          UP
        </Button>
        <Button
          type="button"
          variant={activeTab === "penghargaan" ? "primary" : "outline"}
          onClick={() => setActiveTab("penghargaan")}
        >
          UPMK
        </Button>
        <Button
          type="button"
          variant={activeTab === "manulife" ? "primary" : "outline"}
          onClick={() => setActiveTab("manulife")}
        >
          Manulife Contribution
        </Button>
      </div>

      {activeTab === "pesangon" ? (
        <RangeRuleSection title="Upah Pesangon" rules={pesangon.data} actions={pesangon.actions} />
      ) : null}

      {activeTab === "penghargaan" ? (
        <RangeRuleSection 
          title="Upah Penghargaan Masa Kerja (UPMK)"
          rules={penghargaan.data}
          actions={penghargaan.actions}
        />
      ) : null}

      {activeTab === "manulife" ? (
        <ManulifeRuleSection
          rules={manulife.data}
          actions={manulife.actions}
          importExcel={manulife.importExcel}
          downloadTemplate={manulife.downloadTemplate}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}

      {isLoadingRules ? (
        <p className="text-sm text-[var(--muted-foreground)]">Memuat rule dari backend...</p>
      ) : null}
    </div>
  )
}

function AdminLoginWall({
  username,
  password,
  error,
  isSubmitting,
  onUsernameChange,
  onPasswordChange,
  onSubmit,
}: {
  username: string
  password: string
  error: string | null
  isSubmitting: boolean
  onUsernameChange: (value: string) => void
  onPasswordChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}) {
  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle>Admin Login</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit}>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Username</span>
            <Input
              autoComplete="username"
              value={username}
              onChange={(event) => onUsernameChange(event.target.value)}
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Password</span>
            <Input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => onPasswordChange(event.target.value)}
            />
          </label>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Memproses..." : "Masuk Admin"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function isUnauthorizedError(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 401
}

function getApiErrorMessage(error: unknown, fallbackMessage: string) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message
    if (typeof message === "string" && message.trim() !== "") {
      return message
    }
  }

  return fallbackMessage
}

function ExcelImportCard({
  title,
  helper,
  isImporting,
  isDownloadingTemplate,
  importError,
  importSummary,
  onImport,
  onDownloadTemplate,
}: {
  title: string
  helper: string
  isImporting: boolean
  isDownloadingTemplate: boolean
  importError: string | null
  importSummary: { successCount: number; errorCount: number; errors: Array<{ row: number; message: string }> } | null
  onImport: (file: File) => void
  onDownloadTemplate: () => void
}) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  function handlePickFile(file: File) {
    setSelectedFileName(file.name)
    setPendingFile(file)
    setConfirmOpen(true)
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) {
      return `${bytes} B`
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-4">
      <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-800">{title}</p>
          <p className="text-xs text-[var(--muted-foreground)]">{helper}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-9 px-3"
          disabled={isDownloadingTemplate}
          onClick={onDownloadTemplate}
        >
          Download Template
        </Button>
      </div>

      <div
        className={`rounded-xl border-2 border-dashed p-6 text-center transition ${
          isDragOver
            ? "border-[var(--primary)] bg-white"
            : "border-[var(--border)] bg-white/70"
        }`}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragOver(true)
        }}
        onDragLeave={(event) => {
          event.preventDefault()
          setIsDragOver(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setIsDragOver(false)
          const file = event.dataTransfer.files?.[0]
          if (!file) {
            return
          }
          handlePickFile(file)
        }}
      >
        <p className="text-sm font-medium text-slate-800">Drag & drop file `.xlsx` di sini</p>
        <p className="mt-1 text-xs text-[var(--muted-foreground)]">atau pilih file dari perangkat</p>
        <div className="mt-3 flex justify-center">
          <Button
            type="button"
            variant="outline"
            className="h-9 px-4"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
          >
            Browse File Excel
          </Button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (!file) {
              return
            }
            handlePickFile(file)
            event.target.value = ""
          }}
        />
        {selectedFileName ? (
          <p className="mt-2 text-xs text-slate-600">
            File dipilih: <span className="font-medium">{selectedFileName}</span>
          </p>
        ) : null}
      </div>

      {importError ? <p className="mt-2 text-sm text-red-600">{importError}</p> : null}
      {importSummary ? (
        <div className="mt-2 space-y-1 text-sm text-slate-700">
          <p>Sukses: {importSummary.successCount}</p>
          <p>Gagal: {importSummary.errorCount}</p>
          {importSummary.errors.slice(0, 5).map((item) => (
            <p key={`${item.row}-${item.message}`} className="text-xs text-red-600">
              Baris {item.row}: {item.message}
            </p>
          ))}
        </div>
      ) : null}

      <Modal
        open={confirmOpen}
        title="Konfirmasi Upload Excel"
        onClose={() => {
          if (isImporting) {
            return
          }
          setConfirmOpen(false)
        }}
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-700">Pastikan file yang dipilih sudah benar sebelum di-upload.</p>
          {pendingFile ? (
            <div className="rounded-lg border border-[var(--border)] bg-slate-50 p-3 text-sm text-slate-700">
              <p>
                Nama file: <span className="font-medium">{pendingFile.name}</span>
              </p>
              <p>Ukuran: {formatFileSize(pendingFile.size)}</p>
            </div>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isImporting}
              onClick={() => setConfirmOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={isImporting || pendingFile === null}
              onClick={() => {
                if (!pendingFile) {
                  return
                }
                onImport(pendingFile)
                setConfirmOpen(false)
              }}
            >
              {isImporting ? "Mengunggah..." : "Ya, Upload"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function RangeRuleSection({
  title,
  rules,
  actions,
}: {
  title: string
  rules: RangeRule[]
  actions: RuleActions<EditableRangeRule>
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<RangeRule | null>(null)
  const sortedRules = useMemo(
    () => [...rules].sort((a, b) => a.startYear - b.startYear),
    [rules],
  )

  function openCreateModal() {
    setEditingRule(null)
    setModalOpen(true)
  }

  function openEditModal(rule: RangeRule) {
    setEditingRule(rule)
    setModalOpen(true)
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <CardTitle>{title}</CardTitle>
        <Button type="button" onClick={openCreateModal}>
          Tambah Rule
        </Button>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="min-w-full divide-y divide-[var(--border)] text-sm">
            <thead className="bg-[var(--muted)] text-left text-slate-700">
              <tr>
                <th className="px-4 py-3 font-semibold">Start Year</th>
                <th className="px-4 py-3 font-semibold">End Year</th>
                <th className="px-4 py-3 font-semibold">Multiplier</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] bg-white">
              {sortedRules.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-3">{rule.startYear}</td>
                  <td className="px-4 py-3">{rule.endYear}</td>
                  <td className="px-4 py-3">{rule.multiplier.toFixed(2)}x</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-8 px-3"
                        onClick={() => openEditModal(rule)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        className="h-8 px-3"
                        onClick={() => actions.remove(rule.id)}
                      >
                        Hapus
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>

      <RangeRuleModal
        open={modalOpen}
        title={editingRule ? `Edit ${title}` : `Tambah ${title}`}
        initialRule={editingRule}
        onClose={() => setModalOpen(false)}
        onSubmit={(payload) => {
          if (editingRule) {
            actions.update(editingRule.id, payload)
          } else {
            actions.add(payload)
          }
          setModalOpen(false)
        }}
      />
    </Card>
  )
}

function RangeRuleModal({
  open,
  title,
  initialRule,
  onClose,
  onSubmit,
}: {
  open: boolean
  title: string
  initialRule: RangeRule | null
  onClose: () => void
  onSubmit: (payload: EditableRangeRule) => void
}) {
  const [formData, setFormData] = useState({
    startYear: String(initialRule?.startYear ?? 0),
    endYear: String(initialRule?.endYear ?? 1),
    multiplier: String(initialRule?.multiplier ?? 1),
  })
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    setFormData({
      startYear: String(initialRule?.startYear ?? 0),
      endYear: String(initialRule?.endYear ?? 1),
      multiplier: String(initialRule?.multiplier ?? 1),
    })
    setFormError(null)
  }, [initialRule, open])

  return (
    <Modal open={open} title={title} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault()

          if (
            formData.startYear.trim() === "" ||
            formData.endYear.trim() === "" ||
            formData.multiplier.trim() === ""
          ) {
            setFormError("Semua field angka wajib diisi.")
            return
          }

          const startYear = Number(formData.startYear)
          const endYear = Number(formData.endYear)
          const multiplier = Number(formData.multiplier)

          if (
            Number.isNaN(startYear) ||
            Number.isNaN(endYear) ||
            Number.isNaN(multiplier)
          ) {
            setFormError("Nilai angka tidak valid.")
            return
          }

          setFormError(null)
          onSubmit({ startYear, endYear, multiplier })
        }}
      >
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Start Year</span>
          <Input
            type="number"
            min={0}
            step="1"
            value={formData.startYear}
            onChange={(event) => {
              setFormError(null)
              setFormData((prev) => ({
                ...prev,
                startYear: event.target.value,
              }))
            }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">End Year</span>
          <Input
            type="number"
            min={0}
            step="1"
            value={formData.endYear}
            onChange={(event) => {
              setFormError(null)
              setFormData((prev) => ({ ...prev, endYear: event.target.value }))
            }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Multiplier</span>
          <Input
            type="number"
            min={0}
            step="any"
            value={formData.multiplier}
            onChange={(event) => {
              setFormError(null)
              setFormData((prev) => ({
                ...prev,
                multiplier: event.target.value,
              }))
            }}
          />
        </label>

        {formError ? <p className="text-sm text-red-600">{formError}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit">Simpan</Button>
        </div>
      </form>
    </Modal>
  )
}

function ManulifeRuleSection({
  rules,
  actions,
  importExcel,
  downloadTemplate,
  onUnauthorized,
}: {
  rules: ManulifeRule[]
  actions: RuleActions<EditableManulifeRule>
  importExcel: (file: File) => Promise<{
    successCount: number
    errorCount: number
    errors: Array<{ row: number; message: string }>
  }>
  downloadTemplate: () => Promise<void>
  onUnauthorized: () => void
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<RuleId | null>(null)
  const [importSummary, setImportSummary] = useState<{
    successCount: number
    errorCount: number
    errors: Array<{ row: number; message: string }>
  } | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const editingRule = rules.find((rule) => rule.id === editingId) ?? null
  const sortedRules = useMemo(
    () =>
      [...rules].sort((a, b) => {
        if (a.positionName !== b.positionName) {
          return a.positionName.localeCompare(b.positionName)
        }

        return a.masaKerja - b.masaKerja
      }),
    [rules],
  )

  async function handleImportFile(file: File) {
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setImportError("Format file harus .xlsx")
      setImportSummary(null)
      return
    }

    setIsImporting(true)
    setImportError(null)

    try {
      const result = await importExcel(file)
      setImportSummary(result)
    } catch (error) {
      if (isUnauthorizedError(error)) {
        onUnauthorized()
        return
      }
      setImportError(getApiErrorMessage(error, "Import gagal. Pastikan file dan format sesuai."))
      setImportSummary(null)
    } finally {
      setIsImporting(false)
    }
  }

  async function handleDownloadTemplate() {
    setIsDownloadingTemplate(true)
    setImportError(null)

    try {
      await downloadTemplate()
    } catch (error) {
      setImportError(getApiErrorMessage(error, "Gagal mengunduh template. Silakan coba lagi."))
    } finally {
      setIsDownloadingTemplate(false)
    }
  }

  async function handleRemoveRule(ruleId: RuleId) {
    setActionError(null)
    try {
      await actions.remove(ruleId)
    } catch (error) {
      if (isUnauthorizedError(error)) {
        onUnauthorized()
        return
      }
      setActionError(getApiErrorMessage(error, "Gagal menghapus rule."))
    }
  }

  async function handleSubmitRule(payload: EditableManulifeRule) {
    setActionError(null)
    try {
      if (editingRule) {
        await actions.update(editingRule.id, payload)
      } else {
        await actions.add(payload)
      }
      setModalOpen(false)
    } catch (error) {
      if (isUnauthorizedError(error)) {
        onUnauthorized()
        return
      }
      setActionError(getApiErrorMessage(error, "Gagal menyimpan rule Manulife."))
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <CardTitle>Manulife Contribution Rules</CardTitle>
        <Button
          type="button"
          onClick={() => {
            setEditingId(null)
            setModalOpen(true)
          }}
        >
          Tambah Rule
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <ExcelImportCard
          title="Import Rule Manulife"
          helper="Gunakan format matrix dari TEMPLATE_MANULIFE.xlsx (POSISI x MASA KERJA Min/Max)."
          isImporting={isImporting}
          isDownloadingTemplate={isDownloadingTemplate}
          importError={importError}
          importSummary={importSummary}
          onImport={(file) => {
            void handleImportFile(file)
          }}
          onDownloadTemplate={() => {
            void handleDownloadTemplate()
          }}
        />

        {actionError ? <p className="text-sm text-red-600">{actionError}</p> : null}

        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="min-w-full divide-y divide-[var(--border)] text-sm">
            <thead className="bg-[var(--muted)] text-left text-slate-700">
              <tr>
                <th className="px-4 py-3 font-semibold">Jabatan</th>
                <th className="px-4 py-3 font-semibold">Masa Kerja</th>
                <th className="px-4 py-3 font-semibold">Min Nominal</th>
                <th className="px-4 py-3 font-semibold">Max Nominal</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] bg-white">
              {sortedRules.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-3">{rule.positionName}</td>
                  <td className="px-4 py-3">{rule.masaKerja}</td>
                  <td className="px-4 py-3">{formatCurrency(rule.minContributionNominal)}</td>
                  <td className="px-4 py-3">{formatCurrency(rule.maxContributionNominal)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-8 px-3"
                        onClick={() => {
                          setEditingId(rule.id)
                          setModalOpen(true)
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        className="h-8 px-3"
                        onClick={() => {
                          void handleRemoveRule(rule.id)
                        }}
                      >
                        Hapus
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>

      <ManulifeRuleModal
        open={modalOpen}
        initialRule={editingRule}
        onClose={() => setModalOpen(false)}
        onSubmit={(payload) => {
          void handleSubmitRule(payload)
        }}
      />
    </Card>
  )
}

function ManulifeRuleModal({
  open,
  initialRule,
  onClose,
  onSubmit,
}: {
  open: boolean
  initialRule: ManulifeRule | null
  onClose: () => void
  onSubmit: (payload: EditableManulifeRule) => void
}) {
  const [formData, setFormData] = useState({
    positionName: initialRule?.positionName ?? "",
    masaKerja: String(initialRule?.masaKerja ?? 0),
    minContributionNominal: String(initialRule?.minContributionNominal ?? 0),
    maxContributionNominal: String(initialRule?.maxContributionNominal ?? 0),
  })
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    setFormData({
      positionName: initialRule?.positionName ?? "",
      masaKerja: String(initialRule?.masaKerja ?? 0),
      minContributionNominal: String(initialRule?.minContributionNominal ?? 0),
      maxContributionNominal: String(initialRule?.maxContributionNominal ?? 0),
    })
    setFormError(null)
  }, [initialRule, open])

  return (
    <Modal
      open={open}
      title={initialRule ? "Edit Manulife Rule" : "Tambah Manulife Rule"}
      onClose={onClose}
    >
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault()

          if (
            formData.positionName.trim() === "" ||
            formData.masaKerja.trim() === "" ||
            formData.minContributionNominal.trim() === "" ||
            formData.maxContributionNominal.trim() === ""
          ) {
            setFormError("Semua field angka wajib diisi.")
            return
          }

          const masaKerja = Number(formData.masaKerja)
          const minContributionNominal = Number(formData.minContributionNominal)
          const maxContributionNominal = Number(formData.maxContributionNominal)

          if (
            Number.isNaN(masaKerja) ||
            Number.isNaN(minContributionNominal) ||
            Number.isNaN(maxContributionNominal)
          ) {
            setFormError("Nilai angka tidak valid.")
            return
          }

          if (minContributionNominal > maxContributionNominal) {
            setFormError("Min nominal tidak boleh lebih besar dari max nominal.")
            return
          }

          setFormError(null)
          onSubmit({
            positionName: formData.positionName.trim(),
            masaKerja,
            minContributionNominal,
            maxContributionNominal,
          })
        }}
      >
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Jabatan</span>
          <Input
            value={formData.positionName}
            onChange={(event) => {
              setFormError(null)
              setFormData((prev) => ({ ...prev, positionName: event.target.value }))
            }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Masa Kerja</span>
          <Input
            type="number"
            min={0}
            step="1"
            value={formData.masaKerja}
            onChange={(event) => {
              setFormError(null)
              setFormData((prev) => ({
                ...prev,
                masaKerja: event.target.value,
              }))
            }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Min Contribution Nominal (Rp)</span>
          <Input
            type="number"
            min={0}
            step="1"
            value={formData.minContributionNominal}
            onChange={(event) => {
              setFormError(null)
              setFormData((prev) => ({ ...prev, minContributionNominal: event.target.value }))
            }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Max Contribution Nominal (Rp)</span>
          <Input
            type="number"
            min={0}
            step="any"
            value={formData.maxContributionNominal}
            onChange={(event) => {
              setFormError(null)
              setFormData((prev) => ({
                ...prev,
                maxContributionNominal: event.target.value,
              }))
            }}
          />
        </label>

        {formError ? <p className="text-sm text-red-600">{formError}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit">Simpan</Button>
        </div>
      </form>
    </Modal>
  )
}
