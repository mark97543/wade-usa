/**
 * Root router configuration.
 * All pages sit inside <Layout />, which renders the persistent header/footer
 * and injects the active child route via <Outlet />.
 *
 * Routes inside <ProtectedRoute /> automatically redirect unauthenticated
 * visitors to /login and return them to their original target after sign-in.
 */
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import NotFound from './pages/NotFound.jsx'
import Login from './pages/auth/Login.jsx'
import MemberHome from './pages/auth/MemberHome.jsx'
import BetaRequest from './pages/auth/BetaRequest.jsx'
import Forum from './pages/forum/Forum.jsx'
import ForumTopicSlug from './pages/forum/ForumTopicSlug.jsx'
import AddThread from './pages/forum/AddThread.jsx'
import ViewThread from './pages/forum/ViewThread.jsx'
import ReplyThread from './pages/forum/ReplyThread.jsx'
import Rides from './pages/rides/Rides.jsx'
import CreateRideSlug from './pages/rides/CreateRideSlug.jsx'
import RideSlug from './pages/rides/RideSlug.jsx'
import EditRideSlug from './pages/rides/EditRideSlug.jsx'
import './App.css'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        {/* Public pages */}
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="login" element={<Login />} />
        <Route path="beta-request" element={<BetaRequest />} />

        {/* Public Forum & Rides browsing */}
        <Route path="forum" element={<Forum />} />
        <Route path="forum/:topicSlug" element={<ForumTopicSlug />} />
        <Route path="forum/:topicSlug/:threadId" element={<ViewThread />} />
        <Route path="rides" element={<Rides />} />
        <Route path="rides/:rideSlug" element={<RideSlug />} />

        {/* Authenticated-only routes (redirects signed-out visitors to /login) */}
        <Route element={<ProtectedRoute />}>
          <Route path="member" element={<MemberHome />} />
          <Route path="add-thread/:topicSlug" element={<AddThread />} />
          <Route path="reply-thread/:topicSlug/:threadId" element={<ReplyThread />} />
          <Route path="create-ride-slug" element={<CreateRideSlug />} />
          <Route path="edit-ride-slug/:rideSlug" element={<EditRideSlug />} />
        </Route>

        {/* Catch-all 404 */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
