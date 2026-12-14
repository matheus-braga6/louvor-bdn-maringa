import { createBrowserRouter } from 'react-router'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { PageLoader } from '@/components/ui/Spinner'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireAdmin } from '@/features/auth/RequireAdmin'
import { PublicSchedulesPage } from '@/features/schedules/PublicSchedulesPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

export const router = createBrowserRouter([
  // Área pública: consulta de escalas, ferramentas e login
  {
    element: <PublicLayout />,
    HydrateFallback: PageLoader,
    children: [
      { index: true, element: <PublicSchedulesPage /> },
      { path: 'login', element: <LoginPage /> },
      {
        path: 'equipes',
        lazy: () => import('@/features/teams/TeamsPage').then((m) => ({ Component: m.TeamsPage })),
      },
      {
        path: 'recados',
        lazy: () =>
          import('@/features/announcements/AnnouncementsPage').then((m) => ({
            Component: m.AnnouncementsPage,
          })),
      },
      {
        path: 'estudio',
        lazy: () =>
          import('@/features/studio/StudioPage').then((m) => ({ Component: m.StudioPage })),
      },
      {
        path: 'ferramentas/worship-live',
        lazy: () =>
          import('@/features/worship-live/WorshipLivePage').then((m) => ({
            Component: m.WorshipLivePage,
          })),
      },
      {
        path: 'ferramentas/afinador',
        lazy: () => import('@/features/tuner/TunerPage').then((m) => ({ Component: m.TunerPage })),
      },
    ],
  },

  // Área administrativa (exige login de admin). As telas são carregadas sob demanda,
  // para a consulta pública abrir mais rápido.
  {
    path: 'admin',
    element: (
      <RequireAdmin>
        <AdminLayout />
      </RequireAdmin>
    ),
    HydrateFallback: PageLoader,
    children: [
      {
        index: true,
        lazy: () =>
          import('@/features/dashboard/DashboardPage').then((m) => ({
            Component: m.DashboardPage,
          })),
      },
      {
        path: 'escalas',
        lazy: () =>
          import('@/features/schedules/SchedulesPage').then((m) => ({
            Component: m.SchedulesPage,
          })),
      },
      {
        path: 'escalas/:scheduleId',
        lazy: () =>
          import('@/features/schedules/ScheduleEditorPage').then((m) => ({
            Component: m.ScheduleEditorPage,
          })),
      },
      {
        path: 'membros',
        lazy: () =>
          import('@/features/members/MembersPage').then((m) => ({ Component: m.MembersPage })),
      },
      {
        path: 'frentes',
        lazy: () =>
          import('@/features/ministry/MinistryPage').then((m) => ({ Component: m.MinistryPage })),
      },
      {
        path: 'estudio',
        lazy: () =>
          import('@/features/studio/StudioAdminPage').then((m) => ({
            Component: m.StudioAdminPage,
          })),
      },
    ],
  },

  { path: '*', element: <NotFoundPage /> },
])
