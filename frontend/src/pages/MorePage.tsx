import { PageHeader } from '@/components/workspace/PageHeader'
import { NavLink } from 'react-router-dom'
import {
  Building2, StickyNote, BookOpen, Calendar, BarChart2, Settings,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

const MORE_ITEMS = [
  { to: '/companies', icon: Building2, label: 'Company library' },
  { to: '/notes', icon: StickyNote, label: 'Notes' },
  { to: '/resources', icon: BookOpen,   label: 'Resources' },
  { to: '/calendar',  icon: Calendar,   label: 'Calendar' },
  { to: '/analytics', icon: BarChart2,  label: 'Progress' },
  { to: '/settings',  icon: Settings,   label: 'Settings' },
]

export default function MorePage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Workspace" description="Your preparation tools and account settings." />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {MORE_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to}>
            <Card className="cursor-pointer hover:border-[var(--text-muted)]">
              <CardContent className="flex items-center gap-3 py-4">
                <div className="h-8 w-8 rounded-lg bg-[var(--accent)]/10 flex items-center justify-center ring-1 ring-[var(--accent)]/20">
                  <Icon className="h-5 w-5 text-[var(--accent)]" />
                </div>
                <span className="text-sm font-medium text-[var(--text-primary)]">{label}</span>
              </CardContent>
            </Card>
          </NavLink>
        ))}
      </div>
    </div>
  )
}
