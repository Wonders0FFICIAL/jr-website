import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { Products } from './pages/Products'
import { Pricing } from './pages/Pricing'
import { Waitlist } from './pages/Waitlist'
import { About } from './pages/About'
import { Contact } from './pages/Contact'
import { Privacy } from './pages/Privacy'
import { Terms } from './pages/Terms'
import { NookPrivacy } from './pages/NookPrivacy'
import { NookTerms } from './pages/NookTerms'
import { Updates } from './pages/Updates'
import { BrandKit } from './pages/BrandKit'
import { NotFound } from './pages/NotFound'
import { DashboardRoot } from './dashboard/DashboardRoot'
import { DashboardHome } from './dashboard/DashboardHome'
import { DashboardCallback } from './dashboard/DashboardCallback'
import { DashboardGuild } from './dashboard/DashboardGuild'
import { DashboardLeveling } from './dashboard/DashboardLeveling'
import { DashboardModeration } from './dashboard/DashboardModeration'
import { DashboardModSettings } from './dashboard/DashboardModSettings'
import { DashboardLogging } from './dashboard/DashboardLogging'
import { DashboardAutomod } from './dashboard/DashboardAutomod'
import { DashboardSecurity } from './dashboard/DashboardSecurity'
import { DashboardAppeals } from './dashboard/DashboardAppeals'
import { NookAppeal } from './pages/NookAppeal'
import { DashboardStickers } from './dashboard/DashboardStickers'
import { DashboardTickets } from './dashboard/DashboardTickets'
import { Nook } from './pages/Nook'
import { PublicLeaderboard } from './dashboard/PublicLeaderboard'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="products" element={<Products />} />
        <Route path="pricing" element={<Pricing />} />
        <Route path="waitlist" element={<Waitlist />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="updates" element={<Updates />} />
        <Route path="brand-kit" element={<BrandKit />} />
        <Route path="nook" element={<Nook />} />
        <Route path="nook/appeal" element={<NookAppeal />} />
        <Route path="nook/privacy" element={<NookPrivacy />} />
        <Route path="nook/terms" element={<NookTerms />} />
        <Route path="nook/leaderboard/:slug" element={<PublicLeaderboard />} />
        <Route path="nook/dashboard" element={<DashboardRoot />}>
          <Route index element={<DashboardHome />} />
          <Route path="callback" element={<DashboardCallback />} />
          <Route path="stickers" element={<DashboardStickers />} />
          <Route path=":guildId" element={<DashboardGuild />} />
          <Route path=":guildId/leveling" element={<DashboardLeveling />} />
          <Route path=":guildId/moderation" element={<DashboardModeration />} />
          <Route path=":guildId/tickets" element={<DashboardTickets />} />
          <Route path=":guildId/moderation/settings" element={<DashboardModSettings />} />
          <Route path=":guildId/logging" element={<DashboardLogging />} />
          <Route path=":guildId/automod" element={<DashboardAutomod />} />
          <Route path=":guildId/security" element={<DashboardSecurity />} />
          <Route path=":guildId/appeals" element={<DashboardAppeals />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
