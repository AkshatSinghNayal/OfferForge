import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { dsaApi, type DsaStats, type ProblemList, type ProblemPublic } from '@/api/dsa'

type QuickPatch = Partial<Pick<ProblemPublic, 'status' | 'revision_status' | 'completed_at'>>

/** Per-row optimistic writes: unrelated rows remain usable and roll back independently. */
export function usePracticeQuickUpdate() {
  const client = useQueryClient()
  const inFlight = useRef(new Set<string>())
  const [saving, setSaving] = useState<Set<string>>(new Set())

  const patchRow = (id: string, patch: QuickPatch) => {
    client.setQueriesData<ProblemList>({ queryKey: ['dsa-problems'] }, old => old ? {
      ...old, items: old.items.map(row => row.id === id ? { ...row, ...patch } : row),
    } : old)
  }
  const adjustStats = (problem: ProblemPublic, delta: number) => {
    if (!delta) return
    client.setQueryData<DsaStats>(['dsa-stats'], old => {
      if (!old) return old
      const update = <T extends { solved: number; total: number; pct: number }>(row: T): T => {
        const solved = Math.max(0, Math.min(row.total, row.solved + delta))
        return { ...row, solved, pct: row.total ? solved / row.total * 100 : 0 }
      }
      const solved = Math.max(0, Math.min(old.overall_total, old.overall_solved + delta))
      return { ...old, overall_solved: solved, overall_pct: old.overall_total ? solved / old.overall_total * 100 : 0,
        topic_wise: old.topic_wise.map(row => problem.tags.some(tag => tag.name === row.tag) ? update(row) : row),
        difficulty_wise: old.difficulty_wise.map(row => row.difficulty === problem.difficulty ? update(row) : row),
      }
    })
  }

  const update = async (problem: ProblemPublic, field: 'status' | 'revision_status') => {
    if (inFlight.current.has(problem.id)) return
    inFlight.current.add(problem.id)
    setSaving(new Set(inFlight.current))
    const patch: QuickPatch = field === 'status'
      ? { status: problem.status === 'Solved' ? 'Not Started' : 'Solved', completed_at: problem.status === 'Solved' ? null : new Date().toISOString() }
      : { revision_status: problem.revision_status === 'None' ? 'Due' : problem.revision_status === 'Due' ? 'Done' : 'None' }
    const previous: QuickPatch = field === 'status' ? { status: problem.status, completed_at: problem.completed_at } : { revision_status: problem.revision_status }
    const delta = field === 'status' ? (patch.status === 'Solved' ? 1 : -1) : 0
    // Cancel old reads before writing so a late response cannot erase the click.
    await Promise.all([client.cancelQueries({ queryKey: ['dsa-problems'] }), client.cancelQueries({ queryKey: ['dsa-stats'] })])
    patchRow(problem.id, patch)
    adjustStats(problem, delta)
    try {
      const result = await dsaApi.updateProblem(problem.id, field === 'status' ? { status: patch.status } : { revision_status: patch.revision_status })
      patchRow(problem.id, { status: result.status, completed_at: result.completed_at, revision_status: result.revision_status })
    } catch {
      patchRow(problem.id, previous)
      adjustStats(problem, -delta)
      toast.error(`Couldn’t save “${problem.title}”. Your change was reverted. Try again.`)
    } finally {
      inFlight.current.delete(problem.id)
      setSaving(new Set(inFlight.current))
      // Wait for all quick writes before refreshing shared counts and filtered lists.
      if (inFlight.current.size === 0) {
        void client.invalidateQueries({ queryKey: ['dsa-problems'] })
        void client.invalidateQueries({ queryKey: ['dsa-stats'] })
        void client.invalidateQueries({ queryKey: ['dashboard-summary'] })
        void client.invalidateQueries({ queryKey: ['dashboard-streak'] })
      }
    }
  }
  return { update, saving }
}
