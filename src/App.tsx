import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { PasswordGate } from "./components/auth/PasswordGate";
import { RouteSeo } from "./components/seo/RouteSeo";

import AdminLayout from "./components/layout/AdminLayout";
import Index from "./pages/Index";
import Standings from "./pages/Standings";
import Stats from "./pages/Stats";
import Salaries from "./pages/Salaries";
import Recaps from "./pages/Recaps";
import Constitution from "./pages/Constitution";
import TeamCaptains from "./pages/TeamCaptains";
import PracticeSquad from "./pages/PracticeSquad";
import CoachingCarousel from "./pages/CoachingCarousel";
import MeetTheLeague from "./pages/MeetTheLeague";
import GovernorProfile from "./pages/GovernorProfile";
import Lore from "./pages/Lore";
import HistoricAnalytics from "./pages/HistoricAnalytics";
import Pantheon from "./pages/Pantheon";
import Manifesto from "./pages/Manifesto";
import Season2025 from "./pages/Season2025";
import Season2026 from "./pages/Season2026";
import FinancialPlanning from "./pages/FinancialPlanning";
import PlayoffSimulator, { ToiletBowlSimulator } from "./pages/PlayoffSimulator";
import LivePlayoffs, { ToiletBowlLive } from "./pages/LivePlayoffs";
import RivalryWeek from "./pages/RivalryWeek";
import RookieDraft from "./pages/RookieDraft";
import OfficialRosters2026 from "./pages/OfficialRosters2026";
import TradeAnalyzer from "./pages/TradeAnalyzer";
import TradeFinder from "./pages/TradeFinder";
import WaiverWire from "./pages/WaiverWire";
import PowerRanks from "./pages/PowerRanks";
import TradeValueChart from "./pages/TradeValueChart";
import NotFound from "./pages/NotFound";

// Admin pages
import AdminLogin from "./pages/admin/Login";
import AdminResetPassword from "./pages/admin/ResetPassword";
import AdminProfileSetup from "./pages/admin/ProfileSetup";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminTeams from "./pages/admin/Teams";
import AdminSeasons from "./pages/admin/Seasons";
import AdminStandings from "./pages/admin/Standings";
import AdminPlayoffs from "./pages/admin/Playoffs";
import AdminPlayerSalaries from "./pages/admin/PlayerSalaries";
import AdminWeeklyRecaps from "./pages/admin/WeeklyRecaps";
import AdminMedia from "./pages/admin/Media";
import AdminPageContent from "./pages/admin/PageContent";
import AdminPantheon from "./pages/admin/PantheonAdmin";
import AdminCoaches from "./pages/admin/Coaches";
import AdminRosters from "./pages/admin/Rosters";
import AdminInjuries from "./pages/admin/Injuries";
import AdminWeeklyScores from "./pages/admin/WeeklyScores";
import AdminEspnSync from "./pages/admin/EspnSync";
import DynamicPage from "./pages/DynamicPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <PasswordGate>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <RouteSeo />
            <Routes>

              {/* Public routes */}
              <Route path="/" element={<Index />} />
              <Route path="/standings" element={<Standings />} />
              <Route path="/stats" element={<Stats />} />
              <Route path="/salaries" element={<Salaries />} />
              <Route path="/recaps" element={<Recaps />} />
              <Route path="/constitution" element={<Constitution />} />
              <Route path="/team-captains" element={<TeamCaptains />} />
              <Route path="/practice-squad" element={<PracticeSquad />} />
              <Route path="/coaching-carousel" element={<CoachingCarousel />} />
              <Route path="/meet-the-league" element={<MeetTheLeague />} />
              <Route path="/meet-the-league/:slug" element={<GovernorProfile />} />
              <Route path="/lore" element={<Lore />} />
              <Route path="/historic-analytics" element={<HistoricAnalytics />} />
              <Route path="/pantheon" element={<Pantheon />} />
              <Route path="/manifesto" element={<Manifesto />} />
              <Route path="/season-2025" element={<Season2025 />} />
              <Route path="/season-2026" element={<Season2026 />} />
              <Route path="/financial-planning" element={<FinancialPlanning />} />
              <Route path="/the-actual-playoffs" element={<LivePlayoffs />} />
              <Route path="/toilet-bowl" element={<ToiletBowlLive />} />
              <Route path="/playoff-simulator" element={<PlayoffSimulator />} />
              <Route path="/toilet-bowl-simulator" element={<ToiletBowlSimulator />} />
              <Route path="/rivalry-week" element={<RivalryWeek />} />
              <Route path="/rookie-draft" element={<RookieDraft />} />
              <Route path="/official-rosters-2026" element={<OfficialRosters2026 />} />
              {/* GM tools paused for the rest of the 2026 season: unlisted, obscure URLs, no nav links. */}
              <Route path="/gm-trade-analyzer" element={<TradeAnalyzer />} />
              <Route path="/gm-trade-finder" element={<TradeFinder />} />
              <Route path="/gm-waiver-wire" element={<WaiverWire />} />
              <Route path="/power-ranks" element={<PowerRanks />} />
              <Route path="/trade-value-chart" element={<TradeValueChart />} />

              {/* Dynamic pages route */}
              <Route path="/pages/:slug" element={<DynamicPage />} />

              {/* Admin routes */}
<Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/reset-password" element={<AdminResetPassword />} />
              <Route path="/admin/profile-setup" element={<AdminProfileSetup />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="teams" element={<AdminTeams />} />
                <Route path="seasons" element={<AdminSeasons />} />
                <Route path="standings" element={<AdminStandings />} />
                <Route path="playoffs" element={<AdminPlayoffs />} />
                <Route path="salaries" element={<AdminPlayerSalaries />} />
                <Route path="weekly-recaps" element={<AdminWeeklyRecaps />} />
                <Route path="media" element={<AdminMedia />} />
                <Route path="page-content" element={<AdminPageContent />} />
                <Route path="pantheon" element={<AdminPantheon />} />
                <Route path="coaches" element={<AdminCoaches />} />
                <Route path="rosters" element={<AdminRosters />} />
                <Route path="injuries" element={<AdminInjuries />} />
                <Route path="weekly-scores" element={<AdminWeeklyScores />} />
                <Route path="espn-sync" element={<AdminEspnSync />} />
              </Route>

              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </PasswordGate>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
