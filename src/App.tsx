import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { FollowProvider } from './context/FollowContext'
import { GuestOnly, Layout, RequireAuth } from './components/Guards'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Verify from './pages/Verify'
import Profile from './pages/Profile'
import UserProfile from './pages/UserProfile'
import PostPage from './pages/PostPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FollowProvider>
        <Routes>
          <Route element={<GuestOnly />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify" element={<Verify />} />
          </Route>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/u/:username" element={<UserProfile />} />
            <Route path="/post/:id" element={<PostPage />} />
            <Route element={<RequireAuth />}>
              <Route path="/profile" element={<Profile />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </FollowProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}