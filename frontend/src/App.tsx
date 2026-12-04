import { Routes, Route, Navigate } from 'react-router-dom'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { SetPasswordPage } from '@/features/auth/pages/SetPasswordPage'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { PublicOnlyRoute } from '@/routes/PublicOnlyRoute'
import { AppLayout } from '@/components/layout/AppLayout'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { TransactionsPage } from '@/features/transactions/pages/TransactionsPage'
import { CategoriesPage } from '@/features/categories/pages/CategoriesPage'
import { CardsPage } from '@/features/cards/pages/CardsPage'
import { MembersPage } from '@/features/members/pages/MembersPage'
import { FamilyModePage } from '@/features/household/pages/FamilyModePage'
import { ConsolePage } from '@/features/platform/pages/ConsolePage'
import { ReportsPage } from '@/features/reports/pages/ReportsPage'
import { ProfilePage } from '@/features/profile/pages/ProfilePage'
import { MorePage } from '@/features/more/pages/MorePage'
import { UnsubscribePage } from '@/features/notifications/pages/UnsubscribePage'

export default function App() {
  return (
    <Routes>
      <Route path="/definir-senha" element={<SetPasswordPage />} />
      <Route path="/parar-aviso" element={<UnsubscribePage />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/cards" element={<CardsPage />} />
          <Route path="/members" element={<MembersPage />} />
          <Route path="/modo-familia" element={<FamilyModePage />} />
          <Route path="/console" element={<ConsolePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/mais" element={<MorePage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
