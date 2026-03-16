import type { ManulifeRule, RangeRule } from "@/lib/rule-types"

export const initialPesangonRules: RangeRule[] = [
  { id: "pes-1", startYear: 0, endYear: 1, multiplier: 1 },
  { id: "pes-2", startYear: 1, endYear: 2, multiplier: 2 },
  { id: "pes-3", startYear: 2, endYear: 3, multiplier: 3 },
  { id: "pes-4", startYear: 3, endYear: 4, multiplier: 4 },
  { id: "pes-5", startYear: 4, endYear: 5, multiplier: 5 },
  { id: "pes-6", startYear: 5, endYear: 6, multiplier: 6 },
  { id: "pes-7", startYear: 6, endYear: 7, multiplier: 7 },
  { id: "pes-8", startYear: 7, endYear: 8, multiplier: 8 },
  { id: "pes-9", startYear: 8, endYear: 999, multiplier: 9 },
]

export const initialPenghargaanRules: RangeRule[] = [
  { id: "peng-1", startYear: 3, endYear: 6, multiplier: 2 },
  { id: "peng-2", startYear: 6, endYear: 9, multiplier: 3 },
  { id: "peng-3", startYear: 9, endYear: 12, multiplier: 4 },
  { id: "peng-4", startYear: 12, endYear: 15, multiplier: 5 },
  { id: "peng-5", startYear: 15, endYear: 18, multiplier: 6 },
  { id: "peng-6", startYear: 18, endYear: 21, multiplier: 7 },
  { id: "peng-7", startYear: 21, endYear: 24, multiplier: 8 },
  { id: "peng-8", startYear: 24, endYear: 999, multiplier: 10 },
]

export const initialManulifeRules: ManulifeRule[] = [
  {
    id: "man-1",
    startYear: 0,
    endYear: 3,
    optionName: "Opsi Dasar",
    contributionNominal: 4_000_000,
  },
  {
    id: "man-2",
    startYear: 3,
    endYear: 5,
    optionName: "Opsi A",
    contributionNominal: 6_000_000,
  },
  {
    id: "man-3",
    startYear: 3,
    endYear: 5,
    optionName: "Opsi B",
    contributionNominal: 8_000_000,
  },
  {
    id: "man-4",
    startYear: 3,
    endYear: 5,
    optionName: "Opsi C",
    contributionNominal: 10_000_000,
  },
  {
    id: "man-5",
    startYear: 5,
    endYear: 10,
    optionName: "Opsi Stabil",
    contributionNominal: 14_000_000,
  },
  {
    id: "man-6",
    startYear: 5,
    endYear: 10,
    optionName: "Opsi Plus",
    contributionNominal: 18_000_000,
  },
  {
    id: "man-7",
    startYear: 10,
    endYear: 999,
    optionName: "Opsi Premium",
    contributionNominal: 25_000_000,
  },
]
