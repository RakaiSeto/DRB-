import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import {
  initialManulifeRules,
  initialPenghargaanRules,
  initialPesangonRules,
} from "@/api/mock-db"
import type {
  EditableManulifeRule,
  EditableRangeRule,
  ManulifeRule,
  RangeRule,
  RuleId,
} from "@/lib/rule-types"

type RulesStoreValue = {
  pesangonRules: RangeRule[]
  penghargaanRules: RangeRule[]
  manulifeRules: ManulifeRule[]
  addPesangonRule: (payload: EditableRangeRule) => void
  updatePesangonRule: (id: RuleId, payload: EditableRangeRule) => void
  deletePesangonRule: (id: RuleId) => void
  addPenghargaanRule: (payload: EditableRangeRule) => void
  updatePenghargaanRule: (id: RuleId, payload: EditableRangeRule) => void
  deletePenghargaanRule: (id: RuleId) => void
  addManulifeRule: (payload: EditableManulifeRule) => void
  updateManulifeRule: (id: RuleId, payload: EditableManulifeRule) => void
  deleteManulifeRule: (id: RuleId) => void
}

const RulesStoreContext = createContext<RulesStoreValue | null>(null)

function createId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }

  return `${prefix}-${Date.now()}-${Math.round(Math.random() * 10000)}`
}

export function RulesStoreProvider({ children }: { children: ReactNode }) {
  const [pesangonRules, setPesangonRules] = useState(initialPesangonRules)
  const [penghargaanRules, setPenghargaanRules] = useState(initialPenghargaanRules)
  const [manulifeRules, setManulifeRules] = useState(initialManulifeRules)

  const addPesangonRule = useCallback((payload: EditableRangeRule) => {
    setPesangonRules((prev) => [...prev, { id: createId("pes"), ...payload }])
  }, [])

  const updatePesangonRule = useCallback(
    (id: RuleId, payload: EditableRangeRule) => {
      setPesangonRules((prev) =>
        prev.map((rule) => (rule.id === id ? { ...rule, ...payload } : rule)),
      )
    },
    [],
  )

  const deletePesangonRule = useCallback((id: RuleId) => {
    setPesangonRules((prev) => prev.filter((rule) => rule.id !== id))
  }, [])

  const addPenghargaanRule = useCallback((payload: EditableRangeRule) => {
    setPenghargaanRules((prev) => [...prev, { id: createId("peng"), ...payload }])
  }, [])

  const updatePenghargaanRule = useCallback(
    (id: RuleId, payload: EditableRangeRule) => {
      setPenghargaanRules((prev) =>
        prev.map((rule) => (rule.id === id ? { ...rule, ...payload } : rule)),
      )
    },
    [],
  )

  const deletePenghargaanRule = useCallback((id: RuleId) => {
    setPenghargaanRules((prev) => prev.filter((rule) => rule.id !== id))
  }, [])

  const addManulifeRule = useCallback((payload: EditableManulifeRule) => {
    setManulifeRules((prev) => [...prev, { id: createId("man"), ...payload }])
  }, [])

  const updateManulifeRule = useCallback(
    (id: RuleId, payload: EditableManulifeRule) => {
      setManulifeRules((prev) =>
        prev.map((rule) => (rule.id === id ? { ...rule, ...payload } : rule)),
      )
    },
    [],
  )

  const deleteManulifeRule = useCallback((id: RuleId) => {
    setManulifeRules((prev) => prev.filter((rule) => rule.id !== id))
  }, [])

  const value = useMemo<RulesStoreValue>(
    () => ({
      pesangonRules,
      penghargaanRules,
      manulifeRules,
      addPesangonRule,
      updatePesangonRule,
      deletePesangonRule,
      addPenghargaanRule,
      updatePenghargaanRule,
      deletePenghargaanRule,
      addManulifeRule,
      updateManulifeRule,
      deleteManulifeRule,
    }),
    [
      pesangonRules,
      penghargaanRules,
      manulifeRules,
      addPesangonRule,
      updatePesangonRule,
      deletePesangonRule,
      addPenghargaanRule,
      updatePenghargaanRule,
      deletePenghargaanRule,
      addManulifeRule,
      updateManulifeRule,
      deleteManulifeRule,
    ],
  )

  return (
    <RulesStoreContext.Provider value={value}>{children}</RulesStoreContext.Provider>
  )
}

export function useRulesStore() {
  const context = useContext(RulesStoreContext)

  if (!context) {
    throw new Error("useRulesStore must be used within RulesStoreProvider")
  }

  return context
}
