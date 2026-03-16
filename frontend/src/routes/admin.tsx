import { useEffect, useMemo, useState, type FormEvent } from "react"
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
  const isLoadingRules = pesangon.isLoading || penghargaan.isLoading || manulife.isLoading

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
        <ManulifeRuleSection rules={manulife.data} actions={manulife.actions} />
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
}: {
  rules: ManulifeRule[]
  actions: RuleActions<EditableManulifeRule>
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<RuleId | null>(null)
  const editingRule = rules.find((rule) => rule.id === editingId) ?? null
  const sortedRules = useMemo(
    () =>
      [...rules].sort((a, b) => {
        if (a.startYear !== b.startYear) {
          return a.startYear - b.startYear
        }

        if (a.endYear !== b.endYear) {
          return a.endYear - b.endYear
        }

        return a.optionName.localeCompare(b.optionName)
      }),
    [rules],
  )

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
          Tambah Opsi
        </Button>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="min-w-full divide-y divide-[var(--border)] text-sm">
            <thead className="bg-[var(--muted)] text-left text-slate-700">
              <tr>
                <th className="px-4 py-3 font-semibold">Start Year</th>
                <th className="px-4 py-3 font-semibold">End Year</th>
                <th className="px-4 py-3 font-semibold">Option Name</th>
                <th className="px-4 py-3 font-semibold">Contribution Nominal</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] bg-white">
              {sortedRules.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-4 py-3">{rule.startYear}</td>
                  <td className="px-4 py-3">{rule.endYear}</td>
                  <td className="px-4 py-3">{rule.optionName}</td>
                  <td className="px-4 py-3">{formatCurrency(rule.contributionNominal)}</td>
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

      <ManulifeRuleModal
        open={modalOpen}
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
    startYear: String(initialRule?.startYear ?? 0),
    endYear: String(initialRule?.endYear ?? 1),
    optionName: initialRule?.optionName ?? "",
    contributionNominal: String(initialRule?.contributionNominal ?? 0),
  })
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    setFormData({
      startYear: String(initialRule?.startYear ?? 0),
      endYear: String(initialRule?.endYear ?? 1),
      optionName: initialRule?.optionName ?? "",
      contributionNominal: String(initialRule?.contributionNominal ?? 0),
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
            formData.startYear.trim() === "" ||
            formData.endYear.trim() === "" ||
            formData.contributionNominal.trim() === ""
          ) {
            setFormError("Semua field angka wajib diisi.")
            return
          }

          const startYear = Number(formData.startYear)
          const endYear = Number(formData.endYear)
          const contributionNominal = Number(formData.contributionNominal)

          if (
            Number.isNaN(startYear) ||
            Number.isNaN(endYear) ||
            Number.isNaN(contributionNominal)
          ) {
            setFormError("Nilai angka tidak valid.")
            return
          }

          setFormError(null)
          onSubmit({
            startYear,
            endYear,
            optionName: formData.optionName,
            contributionNominal,
          })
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
          <span className="text-sm font-medium">Option Name</span>
          <Input
            value={formData.optionName}
            onChange={(event) => {
              setFormError(null)
              setFormData((prev) => ({ ...prev, optionName: event.target.value }))
            }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Contribution Nominal (Rp)</span>
          <Input
            type="number"
            min={0}
            step="any"
            value={formData.contributionNominal}
            onChange={(event) => {
              setFormError(null)
              setFormData((prev) => ({
                ...prev,
                contributionNominal: event.target.value,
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
