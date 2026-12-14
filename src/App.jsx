import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import Login from './pages/Login.jsx'
import MemberHome from './pages/MemberHome.jsx'
import NotFound from './pages/NotFound.jsx'
import './App.css'
import Forum from './pages/Forum.jsx'
import ForumTopicSlug from './pages/ForumTopicSlug.jsx'
import AddThread from './pages/AddThread.jsx'
import ViewThread from './pages/ViewThread.jsx'
import ReplyThread from './pages/ReplyThread.jsx'
import BetaRequest from './pages/BetaRequest.jsx'
import Rides from './pages/Rides.jsx'
import CreateRideSlug from './pages/CreateRideSlug.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="forum" element={<Forum />} />
        <Route path="forum/:topicSlug" element={<ForumTopicSlug />} />
        <Route path="add-thread/:topicSlug" element={<AddThread />} />
        <Route path="forum/:topicSlug/:threadId" element={<ViewThread />} />
        <Route path="reply-thread/:topicSlug/:threadId" element={<ReplyThread />} />
        <Route path="about" element={<About />} />
        <Route path="login" element={<Login />} />
        <Route path="rides" element={<Rides />} />
        <Route path="create-ride-slug" element={<CreateRideSlug />} />
        <Route path="beta-request" element={<BetaRequest />} />
        <Route element={<ProtectedRoute />}>
          <Route path="member" element={<MemberHome />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
