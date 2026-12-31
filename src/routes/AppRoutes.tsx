import { lazy, Suspense } from 'react';
import { PageLoader } from '@/components/ui/Spinner';
import { Route, Routes } from 'react-router-dom';
import {
  Bell, Award, BarChart3, BookOpenCheck, CalendarDays, Building2, FileClock, GraduationCap, HandCoins, HandHeart,
  LayoutDashboard, Megaphone, Medal, MessageCircle, Mic, Video, Music2, Settings, ShieldCheck, ShoppingBag, User, Users,
  LayoutGrid, FileText, Radio, Headphones, Briefcase, UserRoundPlus, CalendarCheck, Flame,
  ClipboardList, Swords, Gift, Mic2,
} from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { DashboardLayout, type SideItem } from '@/layouts/DashboardLayout';
import { RedirectIfAuthenticated, RequireAuth, RequirePermission } from './guards';
import { useAuth } from '@/features/auth/AuthContext';
import { can, type Permission } from '@/lib/permissions';
import { useUnreadMessages } from '@/features/messages/MessagesUi';
import { useI18n } from '@/i18n';

// Découpage du code par page (chargement différé).
const RadioAppPage = lazy(() => import('@/pages/public/RadioAppPage'));
const VersesByThemePage = lazy(() => import('@/pages/public/VersesByThemePage'));
const StudioAppPage = lazy(() => import('@/pages/public/StudioAppPage'));
const PlateauPage = lazy(() => import('@/pages/public/PlateauPage'));
const InviteDirectPage = lazy(() => import('@/pages/public/InviteDirectPage'));
const HomePage = lazy(() => import('@/pages/public/HomePage'));
const NewYearPage = lazy(() => import('@/pages/public/NewYearPage'));
const BestWishesPage = lazy(() => import('@/pages/public/BestWishesPage'));
const ParishGiftsPage = lazy(() => import('@/pages/public/ParishGiftsPage'));
const ShortWishesRedirect = lazy(() => import('@/pages/public/ParishGiftsPage').then((m) => ({ default: m.ShortWishesRedirect })));
const GiftBoxPage = lazy(() => import('@/pages/public/GiftBoxPage'));
const GiftBoxOfferPage = lazy(() => import('@/pages/public/GiftBoxOfferPage'));
const AboutPage = lazy(() => import('@/pages/public/AboutPage'));
const TeachingsPage = lazy(() => import('@/pages/public/TeachingsPage'));
const AssistantPage = lazy(() => import('@/pages/public/AssistantPage'));
const DoctrinePage = lazy(() => import('@/pages/public/DoctrinePage'));
const HymnalPage = lazy(() => import('@/pages/public/HymnalPage'));
const CatechismPage = lazy(() => import('@/pages/public/CatechismPage'));
const LiturgyPage = lazy(() => import('@/pages/public/LiturgyPage'));
const CallingPage = lazy(() => import('@/pages/public/CallingPage'));
const ProphetWordsPage = lazy(() => import('@/pages/public/ProphetWordsPage'));
const KccismeBookPage = lazy(() => import('@/pages/public/KccismeBookPage'));
const ProtectedDocPage = lazy(() => import('@/pages/public/ProtectedDocPage'));
const CivilRecognitionPage = lazy(() => import('@/pages/public/CivilRecognitionPage'));
const ProphetTourPage = lazy(() => import('@/pages/public/ProphetTourPage'));
const SermonsPage = lazy(() => import('@/pages/public/SermonsPage'));
const GalleryPage = lazy(() => import('@/pages/public/GalleryPage'));
const ApostlesPage = lazy(() => import('@/pages/public/ApostlesPage'));
const ApostleProfilePage = lazy(() => import('@/pages/public/ApostleProfilePage'));
const ApostleBiographiesPage = lazy(() => import('@/pages/public/ApostleBiographiesPage'));
const VideosPage = lazy(() => import('@/pages/public/VideosPage'));
const LivePage = lazy(() => import('@/pages/public/LivePage'));
const RadioPage = lazy(() => import('@/pages/public/RadioPage'));
const RadioRediffusionsPage = lazy(() => import('@/pages/public/RadioRediffusionsPage'));
const RadioHostFormPage = lazy(() => import('@/pages/public/RadioHostFormPage'));
const JobsPage = lazy(() => import('@/pages/public/JobsPage'));
const PushNotificationsPage = lazy(() => import('@/pages/public/PushNotificationsPage'));
const PrivacyPage = lazy(() => import('@/pages/public/PrivacyPage'));
const AppInstallPage = lazy(() => import('@/pages/public/AppInstallPage'));
const OfflinePage = lazy(() => import('@/pages/public/OfflinePage'));
const MatriculePage = lazy(() => import('@/pages/public/MatriculePage'));
const PagnePage = lazy(() => import('@/pages/public/PagnePage'));
const MemorialPage = lazy(() => import('@/pages/public/MemorialPage'));
const CensusPage = lazy(() => import('@/pages/public/CensusPage'));
const WhatsappCensusPage = lazy(() => import('@/pages/public/WhatsappCensusPage'));
const CulteReportPage = lazy(() => import('@/pages/public/CulteReportPage'));
const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage'));
const ForbiddenPage = lazy(() => import('@/pages/public/ForbiddenPage'));
const CommunityPage = lazy(() => import('@/pages/community/CommunityPage'));
const DirectoryPage = lazy(() => import('@/pages/community/DirectoryPage'));
const MemberProfilePage = lazy(() => import('@/pages/community/MemberProfilePage'));
const ParishesPage = lazy(() => import('@/pages/community/ParishesPage'));
const ParishDetailPage = lazy(() => import('@/pages/community/ParishDetailPage'));
const SectionsPage = lazy(() => import('@/pages/community/SectionsPage'));
const ForumPage = lazy(() => import('@/pages/community/ForumPage'));
const ForumTopicPage = lazy(() => import('@/pages/community/ForumTopicPage'));
const MeetingsPage = lazy(() => import('@/pages/community/MeetingsPage'));
const DebatesPage = lazy(() => import('@/pages/community/DebatesPage'));
const DebatePage = lazy(() => import('@/pages/community/DebatePage'));
const ChallengesPage = lazy(() => import('@/pages/community/ChallengesPage'));
const ArtistContestPage = lazy(() => import('@/pages/community/ArtistContestPage'));
const VoiceGroupPage = lazy(() => import('@/pages/community/VoiceGroupPage'));
const SingerRecordPage = lazy(() => import('@/pages/community/SingerRecordPage'));
const SingerHomePage = lazy(() => import('@/pages/community/SingerHomePage'));
const ArtistRegistrationPage = lazy(() => import('@/pages/community/ArtistRegistrationPage'));
const ThreeSignsGamePage = lazy(() => import('@/pages/community/ThreeSignsGamePage'));
const ThreeBallsGamePage = lazy(() => import('@/pages/community/ThreeBallsGamePage'));
const FireworksGamePage = lazy(() => import('@/pages/community/FireworksGamePage'));
const HiddenPhotoGamePage = lazy(() => import('@/pages/community/HiddenPhotoGamePage'));
const ParishDuelGamePage = lazy(() => import('@/pages/community/ParishDuelGamePage'));
const UniciteGamePage = lazy(() => import('@/pages/community/UniciteGamePage'));
const KccCardsGamePage = lazy(() => import('@/pages/community/KccCardsGamePage'));
const MessengerGamePage = lazy(() => import('@/pages/community/MessengerGamePage'));
const FaceAFaceGamePage = lazy(() => import('@/pages/community/FaceAFaceGamePage'));
const GamesPage = lazy(() => import('@/pages/community/GamesPage'));
const ChallengePage = lazy(() => import('@/pages/community/ChallengePage'));
const NewsPage = lazy(() => import('@/pages/events/NewsPage'));
const NewsDetailPage = lazy(() => import('@/pages/events/NewsDetailPage'));
const AgendaPage = lazy(() => import('@/pages/events/AgendaPage'));
const EventDetailPage = lazy(() => import('@/pages/events/EventDetailPage'));
const AcademyPage = lazy(() => import('@/pages/academy/AcademyPage'));
const CatalogPage = lazy(() => import('@/pages/academy/CatalogPage'));
const CourseDetailPage = lazy(() => import('@/pages/academy/CourseDetailPage'));
const ExamPage = lazy(() => import('@/pages/academy/ExamPage'));
const VerifyCertificatePage = lazy(() => import('@/pages/academy/VerifyCertificatePage'));
const NeophyteCoursePage = lazy(() => import('@/pages/academy/NeophyteCoursePage'));
const MusicPage = lazy(() => import('@/pages/music/MusicPage'));
const ArtistsPage = lazy(() => import('@/pages/music/ArtistsPage'));
const LibraryPage = lazy(() => import('@/pages/music/LibraryPage'));
const SolidarityPage = lazy(() => import('@/pages/solidarity/SolidarityPage'));
const DonatePage = lazy(() => import('@/pages/solidarity/DonatePage'));
const ProjectsPage = lazy(() => import('@/pages/solidarity/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('@/pages/solidarity/ProjectDetailPage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const SignupPage = lazy(() => import('@/pages/auth/SignupPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const MemberDashboard = lazy(() => import('@/pages/member/MemberDashboard'));
const MyProfilePage = lazy(() => import('@/pages/member/MyProfilePage'));
const MyParishPage = lazy(() => import('@/pages/member/MyParishPage'));
const MyCoursesPage = lazy(() => import('@/pages/member/MyCoursesPage'));
const MyActivitiesPage = lazy(() => import('@/pages/member/MyActivitiesPage'));
const MyCertificatesPage = lazy(() => import('@/pages/member/MyCertificatesPage'));
const MyContributionsPage = lazy(() => import('@/pages/member/MyContributionsPage'));
const MyCotisationsPage = lazy(() => import('@/pages/member/MyCotisationsPage'));
const MyPurchasesPage = lazy(() => import('@/pages/member/MyPurchasesPage'));
const MessagesPage = lazy(() => import('@/pages/member/MessagesPage'));
const ConversationPage = lazy(() => import('@/pages/member/ConversationPage'));
const NotificationsPage = lazy(() => import('@/pages/member/NotificationsPage'));
const SettingsPage = lazy(() => import('@/pages/member/SettingsPage'));
const AdminOverview = lazy(() => import('@/pages/admin/AdminOverview'));
const AdminMembers = lazy(() => import('@/pages/admin/AdminMembers'));
const AdminRegistrations = lazy(() => import('@/pages/admin/AdminRegistrations'));
const AdminCotisations = lazy(() => import('@/pages/admin/AdminCotisations'));
const AdminParishes = lazy(() => import('@/pages/admin/AdminParishes'));
const AdminEvents = lazy(() => import('@/pages/admin/AdminEvents'));
const AdminAnnouncements = lazy(() => import('@/pages/admin/AdminAnnouncements'));
const AdminCourses = lazy(() => import('@/pages/admin/AdminCourses'));
const AdminCertificates = lazy(() => import('@/pages/admin/AdminCertificates'));
const AdminMedia = lazy(() => import('@/pages/admin/AdminMedia'));
const AdminProjects = lazy(() => import('@/pages/admin/AdminProjects'));
const AdminApostles = lazy(() => import('@/pages/admin/AdminApostles'));
const AdminSermons = lazy(() => import('@/pages/admin/AdminSermons'));
const AdminLivestreams = lazy(() => import('@/pages/admin/AdminLivestreams'));
const AdminRadio = lazy(() => import('@/pages/admin/AdminRadio'));
const AdminRadioAntenne = lazy(() => import('@/pages/admin/AdminRadioAntenne'));
const AdminRadioCandidatures = lazy(() => import('@/pages/admin/AdminRadioCandidatures'));
const AdminJobs = lazy(() => import('@/pages/admin/AdminJobs'));
const AdminNotifications = lazy(() => import('@/pages/admin/AdminNotifications'));
const AdminMemorial = lazy(() => import('@/pages/admin/AdminMemorial'));
const AdminCoffrets = lazy(() => import('@/pages/admin/AdminCoffrets'));
const AdminConcours = lazy(() => import('@/pages/admin/AdminConcours'));
const AdminCensus = lazy(() => import('@/pages/admin/AdminCensus'));
const AdminWhatsappCensus = lazy(() => import('@/pages/admin/AdminWhatsappCensus'));
const AdminCulteReports = lazy(() => import('@/pages/admin/AdminCulteReports'));
const AdminGamePlayers = lazy(() => import('@/pages/admin/AdminGamePlayers'));
const AdminSettings = lazy(() => import('@/pages/admin/AdminSettings'));
const AdminAudit = lazy(() => import('@/pages/admin/AdminAudit'));
const AdminSiteContent = lazy(() => import('@/pages/admin/AdminSiteContent'));
const AdminPageTexts = lazy(() => import('@/pages/admin/AdminPageTexts'));

const MEMBER_MENU: SideItem[] = [
  { to: '/espace', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/espace/profil', label: 'Mon profil', icon: User },
  { to: '/espace/paroisse', label: 'Ma paroisse', icon: Building2 },
  { to: '/espace/formations', label: 'Mes formations', icon: GraduationCap },
  { to: '/espace/activites', label: 'Mes activités', icon: CalendarDays },
  { to: '/espace/certificats', label: 'Mes certificats', icon: Award },
  { to: '/espace/cotisations', label: 'Mes cotisations', icon: CalendarCheck },
  { to: '/espace/contributions', label: 'Mes contributions', icon: HandCoins },
  { to: '/espace/achats', label: 'Mes achats', icon: ShoppingBag },
  { to: '/espace/messages', label: 'Messages', icon: MessageCircle },
  { to: '/espace/notifications', label: 'Notifications', icon: Bell },
  { to: '/espace/parametres', label: 'Paramètres', icon: Settings },
];

const ADMIN_MENU: (SideItem & { permission: Permission })[] = [
  { to: '/admin', label: 'Vue d’ensemble', icon: BarChart3, end: true, permission: 'admin.access' },
  { to: '/admin/contenu', label: 'Contenu du site', icon: LayoutGrid, permission: 'settings.manage' },
  { to: '/admin/textes', label: 'Textes des pages', icon: FileText, permission: 'settings.manage' },
  { to: '/admin/inscriptions', label: 'Inscriptions', icon: UserRoundPlus, permission: 'members.read_private' },
  { to: '/admin/cotisations', label: 'Cotisations mensuelles', icon: CalendarCheck, permission: 'contributions.manage' },
  { to: '/admin/membres', label: 'Membres', icon: Users, permission: 'members.read_private' },
  { to: '/admin/recensement', label: 'Recensement des fidèles', icon: ClipboardList, permission: 'members.read_private' },
  { to: '/admin/recensement-whatsapp', label: 'Recensement WhatsApp', icon: ClipboardList, permission: 'members.read_private' },
  { to: '/admin/comptes-rendus', label: 'Comptes rendus des cultes', icon: ClipboardList, permission: 'members.read_private' },
  { to: '/admin/joueurs-duel', label: 'Joueurs des jeux (WhatsApp)', icon: Swords, permission: 'members.read_private' },
  { to: '/admin/paroisses', label: 'Paroisses et sections', icon: Building2, permission: 'sections.manage' },
  { to: '/admin/annonces', label: 'Annonces', icon: Megaphone, permission: 'announcements.create' },
  { to: '/admin/evenements', label: 'Événements', icon: CalendarDays, permission: 'events.manage' },
  { to: '/admin/formations', label: 'Formations et examens', icon: BookOpenCheck, permission: 'courses.manage_own' },
  { to: '/admin/certificats', label: 'Certificats', icon: Award, permission: 'certificates.manage' },
  { to: '/admin/medias', label: 'Musique : chants et albums', icon: Music2, permission: 'music.manage' },
  { to: '/admin/projets', label: 'Projets et contributions', icon: HandHeart, permission: 'projects.manage' },
  { to: '/admin/apotres', label: 'Révérends Apôtres', icon: Medal, permission: 'settings.manage' },
  { to: '/admin/predications', label: 'Prédications audio', icon: Mic, permission: 'settings.manage' },
  { to: '/admin/directs', label: 'Directs des cultes', icon: Radio, permission: 'settings.manage' },
  { to: '/admin/radio', label: 'Radio Je suis KCCiste', icon: Headphones, permission: 'settings.manage' },
  { to: '/admin/radio/antenne', label: 'Radio : antenne en direct', icon: Radio, permission: 'settings.manage' },
  { to: '/admin/radio/candidatures', label: 'Radio : candidatures animateurs', icon: ClipboardList, permission: 'settings.manage' },
  { to: '/admin/emplois', label: 'Opportunités et emplois', icon: Briefcase, permission: 'settings.manage' },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell, permission: 'settings.manage' },
  { to: '/admin/memorial', label: 'Mémorial', icon: Flame, permission: 'settings.manage' },
  { to: '/admin/coffrets', label: 'Coffrets de l’alliance', icon: Gift, permission: 'settings.manage' },
  { to: '/admin/concours', label: 'La Belle Voix KCC (concours)', icon: Mic2, permission: 'settings.manage' },
  { to: '/reunions', label: 'Réunions en vidéo', icon: Video, permission: 'moderation' },
  { to: '/admin/journaux', label: 'Journaux d’audit', icon: FileClock, permission: 'audit.read' },
  { to: '/admin/parametres', label: 'Paramètres', icon: ShieldCheck, permission: 'settings.manage' },
];

function MemberShell() {
  const { tx } = useI18n();
  const unread = useUnreadMessages();
  const { profile } = useAuth();
  const items = MEMBER_MENU.map((i) => (i.to === '/espace/messages' ? { ...i, label: tx('Messages privés', 'Private messages', 'Mensagens privadas'), badge: unread } : i));
  if (can(profile, 'admin.access')) items.push({ to: '/admin', label: 'Administration', icon: ShieldCheck });
  return <DashboardLayout items={items} title="Mon espace" />;
}

function AdminShell() {
  const { profile } = useAuth();
  const items = ADMIN_MENU.filter((i) => can(profile, i.permission) || (i.permission === 'courses.manage_own' && can(profile, 'courses.manage')) || (i.permission === 'announcements.create' && can(profile, 'announcements.moderate')));
  return <DashboardLayout items={items} title="Administration" variant="admin" />;
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Radio seule, plein écran (application des auditeurs) */}
      <Route path="radio/app" element={<Suspense fallback={<PageLoader />}><RadioAppPage /></Suspense>} />
      {/* Studio de l'animateur, plein écran (application Studio Radio KCC) */}
      <Route path="radio/studio" element={<Suspense fallback={<PageLoader />}><StudioAppPage /></Suspense>} />
      {/* Invités du plateau de la radio (lien envoyé par l'animateur) */}
      <Route path="radio/plateau" element={<Suspense fallback={<PageLoader />}><PlateauPage /></Suspense>} />
      {/* Invité à distance de la régie Studio (lien envoyé par la régie Windows) */}
      <Route path="invite-direct" element={<Suspense fallback={<PageLoader />}><InviteDirectPage /></Suspense>} />
      {/* Versets bibliques par thème et par circonstance, plein écran (aide aux prédicateurs) */}
      <Route path="versets" element={<Suspense fallback={<PageLoader />}><VersesByThemePage /></Suspense>} />
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="a-propos" element={<AboutPage />} />
        <Route path="enseignements" element={<TeachingsPage />} />
        <Route path="assistant" element={<AssistantPage />} />
        <Route path="doctrine" element={<DoctrinePage />} />
        <Route path="cantiques" element={<HymnalPage />} />
        <Route path="catechisme" element={<CatechismPage />} />
        <Route path="liturgie" element={<LiturgyPage />} />
        <Route path="appel-du-prophete" element={<CallingPage />} />
        <Route path="paroles-du-prophete" element={<ProphetWordsPage />} />
        <Route path="livre-kccisme" element={<KccismeBookPage />} />
        <Route path="statuts-eglise" element={<ProtectedDocPage key="statuts" doc="statuts" />} />
        <Route path="reglement-interieur" element={<ProtectedDocPage key="reglement" doc="reglement" />} />
        <Route path="histoire/reconnaissance-juridique" element={<CivilRecognitionPage />} />
        <Route path="predications/tournee-bas-congo-2012" element={<ProphetTourPage />} />
        <Route path="predications" element={<SermonsPage />} />
        <Route path="predications/audio/:id" element={<SermonsPage />} />
        <Route path="galerie" element={<GalleryPage />} />
        <Route path="galerie/photo/:key" element={<GalleryPage />} />
        <Route path="apotres" element={<ApostlesPage />} />
        <Route path="apotres/biographies" element={<ApostleBiographiesPage />} />
        <Route path="apotres/biographies/:slug" element={<ApostleBiographiesPage />} />
        <Route path="apotres/:id" element={<ApostleProfilePage />} />
        <Route path="videos" element={<VideosPage />} />
        <Route path="direct" element={<LivePage />} />
        <Route path="radio" element={<RadioPage />} />
        <Route path="radio/rediffusions" element={<RadioRediffusionsPage />} />
        <Route path="radio/animateurs" element={<RadioHostFormPage />} />
        <Route path="emplois" element={<JobsPage />} />
        <Route path="communaute" element={<CommunityPage />} />
        <Route path="communaute/annuaire" element={<DirectoryPage />} />
        <Route path="communaute/membres/:id" element={<MemberProfilePage />} />
        <Route path="paroisses" element={<ParishesPage />} />
        <Route path="paroisses/:id" element={<ParishDetailPage />} />
        <Route path="sections" element={<SectionsPage />} />
        <Route path="forum" element={<ForumPage />} />
        <Route path="forum/:id" element={<ForumTopicPage />} />
        <Route path="reunions" element={<MeetingsPage />} />
        <Route path="debats" element={<DebatesPage />} />
        <Route path="debats/:id" element={<DebatePage />} />
        <Route path="challenges" element={<ChallengesPage />} />
        <Route path="challenges/:id" element={<ChallengePage />} />
        <Route path="concours" element={<ArtistContestPage />} />
        <Route path="concours/inscription" element={<ArtistRegistrationPage />} />
        <Route path="concours/:id" element={<VoiceGroupPage />} />
        <Route path="concours/:id/chanter/:token" element={<SingerRecordPage />} />
        <Route path="concours/moi/:key" element={<SingerHomePage />} />
        <Route path="jeux/trois-signes" element={<ThreeSignsGamePage />} />
        <Route path="jeux/trois-balles" element={<ThreeBallsGamePage />} />
        <Route path="jeux/feux-unicite" element={<FireworksGamePage />} />
        <Route path="jeux/photo-cachee" element={<HiddenPhotoGamePage />} />
        <Route path="jeux/duel-paroisses" element={<ParishDuelGamePage />} />
        <Route path="jeux/un-seul-dieu" element={<UniciteGamePage />} />
        <Route path="jeux/cartes-kcc" element={<KccCardsGamePage />} />
        <Route path="jeux/aventure-messager" element={<MessengerGamePage />} />
        <Route path="jeux/face-a-face" element={<FaceAFaceGamePage />} />
        <Route path="jeux" element={<GamesPage />} />
        <Route path="bonne-annee" element={<NewYearPage />} />
        <Route path="meilleurs-voeux" element={<BestWishesPage />} />
        <Route path="meilleurs-voeux/paroisses" element={<ParishGiftsPage />} />
        <Route path="v/:code" element={<ShortWishesRedirect />} />
        <Route path="coffret" element={<GiftBoxOfferPage />} />
        <Route path="coffret/:id" element={<GiftBoxPage />} />
        <Route path="actualites" element={<NewsPage />} />
        <Route path="actualites/:id" element={<NewsDetailPage />} />
        <Route path="agenda" element={<AgendaPage />} />
        <Route path="agenda/:id" element={<EventDetailPage />} />
        <Route path="academie" element={<AcademyPage />} />
        <Route path="academie/formations" element={<CatalogPage />} />
        <Route path="academie/formations/:slug" element={<CourseDetailPage />} />
        <Route path="academie/verifier" element={<VerifyCertificatePage />} />
        <Route path="parcours-neophyte" element={<NeophyteCoursePage />} />
        <Route path="parcours-neophyte/lecon/:n" element={<NeophyteCoursePage />} />
        <Route element={<RequireAuth />}>
          <Route path="academie/examens/:quizId" element={<ExamPage />} />
        </Route>
        <Route path="musique" element={<MusicPage />} />
        <Route path="musique/artistes" element={<ArtistsPage />} />
        <Route path="bibliotheque" element={<LibraryPage />} />
        <Route path="don" element={<DonatePage />} />
        <Route path="solidarite" element={<SolidarityPage />} />
        <Route path="solidarite/projets" element={<ProjectsPage />} />
        <Route path="solidarite/projets/:slug" element={<ProjectDetailPage />} />
        <Route path="notifications" element={<PushNotificationsPage />} />
        <Route path="confidentialite" element={<PrivacyPage />} />
        <Route path="application" element={<AppInstallPage />} />
        <Route path="hors-ligne" element={<OfflinePage />} />
        <Route path="matricule" element={<MatriculePage />} />
        <Route path="pagne-kcc" element={<PagnePage />} />
        <Route path="memorial" element={<MemorialPage />} />
        <Route path="memorial/:slug" element={<MemorialPage />} />
        <Route path="recensement" element={<CensusPage />} />
        <Route path="recensement-whatsapp" element={<WhatsappCensusPage />} />
        <Route path="compte-rendu" element={<CulteReportPage />} />
        <Route path="acces-refuse" element={<ForbiddenPage />} />
        <Route element={<RedirectIfAuthenticated />}>
          <Route path="connexion" element={<LoginPage />} />
          <Route path="inscription" element={<SignupPage />} />
        </Route>
        <Route path="mot-de-passe-oublie" element={<ForgotPasswordPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route path="espace" element={<MemberShell />}>
          <Route index element={<MemberDashboard />} />
          <Route path="profil" element={<MyProfilePage />} />
          <Route path="paroisse" element={<MyParishPage />} />
          <Route path="formations" element={<MyCoursesPage />} />
          <Route path="activites" element={<MyActivitiesPage />} />
          <Route path="certificats" element={<MyCertificatesPage />} />
          <Route path="cotisations" element={<MyCotisationsPage />} />
          <Route path="contributions" element={<MyContributionsPage />} />
          <Route path="achats" element={<MyPurchasesPage />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="messages/:id" element={<ConversationPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="parametres" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route element={<RequirePermission permission="admin.access" />}>
        <Route path="admin" element={<AdminShell />}>
          <Route index element={<AdminOverview />} />
          <Route element={<RequirePermission permission="members.read_private" />}><Route path="membres" element={<AdminMembers />} /><Route path="inscriptions" element={<AdminRegistrations />} /><Route path="recensement" element={<AdminCensus />} /><Route path="recensement-whatsapp" element={<AdminWhatsappCensus />} /><Route path="comptes-rendus" element={<AdminCulteReports />} /><Route path="joueurs-duel" element={<AdminGamePlayers />} /></Route>
          <Route element={<RequirePermission permission="contributions.manage" />}><Route path="cotisations" element={<AdminCotisations />} /></Route>
          <Route element={<RequirePermission permission="sections.manage" />}><Route path="paroisses" element={<AdminParishes />} /></Route>
          <Route path="annonces" element={<AdminAnnouncements />} />
          <Route element={<RequirePermission permission="events.manage" />}><Route path="evenements" element={<AdminEvents />} /></Route>
          <Route path="formations" element={<AdminCourses />} />
          <Route element={<RequirePermission permission="certificates.manage" />}><Route path="certificats" element={<AdminCertificates />} /></Route>
          <Route element={<RequirePermission permission="music.manage" />}><Route path="medias" element={<AdminMedia />} /></Route>
          <Route element={<RequirePermission permission="projects.manage" />}><Route path="projets" element={<AdminProjects />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="apotres" element={<AdminApostles />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="predications" element={<AdminSermons />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="directs" element={<AdminLivestreams />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="radio" element={<AdminRadio />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="radio/antenne" element={<AdminRadioAntenne />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="radio/candidatures" element={<AdminRadioCandidatures />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="emplois" element={<AdminJobs />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="notifications" element={<AdminNotifications />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="memorial" element={<AdminMemorial />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="coffrets" element={<AdminCoffrets />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="concours" element={<AdminConcours />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="contenu" element={<AdminSiteContent />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="textes" element={<AdminPageTexts />} /></Route>
          <Route element={<RequirePermission permission="audit.read" />}><Route path="journaux" element={<AdminAudit />} /></Route>
          <Route element={<RequirePermission permission="settings.manage" />}><Route path="parametres" element={<AdminSettings />} /></Route>
        </Route>
      </Route>
    </Routes>
  );
}
