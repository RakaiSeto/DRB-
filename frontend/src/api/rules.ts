import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/api/client"
import type {
  EditableManulifeRule,
  EditableRangeRule,
  ManulifeRule,
  RangeRule,
  RuleId,
} from "@/lib/rule-types"

export type RuleActions<TPayload> = {
  add: (payload: TPayload) => void
  update: (id: RuleId, payload: TPayload) => void
  remove: (id: RuleId) => void
}

function normalizeRangeRules(rules: RangeRule[]): RangeRule[] {
  return rules.map((rule) => ({
    ...rule,
    id: String(rule.id),
    startYear: Number(rule.startYear),
    endYear: Number(rule.endYear),
    multiplier: Number(rule.multiplier),
  }))
}

function normalizeManulifeRules(rules: ManulifeRule[]): ManulifeRule[] {
  return rules.map((rule) => ({
    ...rule,
    id: String(rule.id),
    startYear: Number(rule.startYear),
    endYear: Number(rule.endYear),
    contributionNominal: Number(rule.contributionNominal),
  }))
}

export function usePesangonRuleApi(): {
  data: RangeRule[]
  actions: RuleActions<EditableRangeRule>
  isLoading: boolean
} {
  const queryClient = useQueryClient()
  const queryKey = ["rules", "pesangon"]

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await api.get<RangeRule[]>("/api/rules/pesangon")
      return normalizeRangeRules(response.data)
    },
  })

  const addMutation = useMutation({
    mutationFn: async (payload: EditableRangeRule) => {
      await api.post("/api/rules/pesangon", payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: RuleId; payload: EditableRangeRule }) => {
      await api.put(`/api/rules/pesangon/${id}`, payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: RuleId) => {
      await api.delete(`/api/rules/pesangon/${id}`)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  return {
    data: query.data ?? [],
    isLoading: query.isLoading,
    actions: {
      add: (payload) => addMutation.mutate(payload),
      update: (id, payload) => updateMutation.mutate({ id, payload }),
      remove: (id) => deleteMutation.mutate(id),
    },
  }
}

export function usePenghargaanRuleApi(): {
  data: RangeRule[]
  actions: RuleActions<EditableRangeRule>
  isLoading: boolean
} {
  const queryClient = useQueryClient()
  const queryKey = ["rules", "penghargaan"]

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await api.get<RangeRule[]>("/api/rules/penghargaan")
      return normalizeRangeRules(response.data)
    },
  })

  const addMutation = useMutation({
    mutationFn: async (payload: EditableRangeRule) => {
      await api.post("/api/rules/penghargaan", payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: RuleId; payload: EditableRangeRule }) => {
      await api.put(`/api/rules/penghargaan/${id}`, payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: RuleId) => {
      await api.delete(`/api/rules/penghargaan/${id}`)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  return {
    data: query.data ?? [],
    isLoading: query.isLoading,
    actions: {
      add: (payload) => addMutation.mutate(payload),
      update: (id, payload) => updateMutation.mutate({ id, payload }),
      remove: (id) => deleteMutation.mutate(id),
    },
  }
}

export function useManulifeRuleApi(): {
  data: ManulifeRule[]
  actions: RuleActions<EditableManulifeRule>
  isLoading: boolean
} {
  const queryClient = useQueryClient()
  const queryKey = ["rules", "manulife"]

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await api.get<ManulifeRule[]>("/api/rules/manulife")
      return normalizeManulifeRules(response.data)
    },
  })

  const addMutation = useMutation({
    mutationFn: async (payload: EditableManulifeRule) => {
      await api.post("/api/rules/manulife", payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: RuleId; payload: EditableManulifeRule }) => {
      await api.put(`/api/rules/manulife/${id}`, payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: RuleId) => {
      await api.delete(`/api/rules/manulife/${id}`)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  return {
    data: query.data ?? [],
    isLoading: query.isLoading,
    actions: {
      add: (payload) => addMutation.mutate(payload),
      update: (id, payload) => updateMutation.mutate({ id, payload }),
      remove: (id) => deleteMutation.mutate(id),
    },
  }
}
