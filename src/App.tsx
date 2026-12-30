import Loader from './components/Loader'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { FollowProvider } from './context/FollowContext'
import { GuestOnly, Layout, RequireAuth } from './components/Guards'
import Home from './pages/Home'
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Verify = lazy(() => import('./pages/Verify'))
const Profile = lazy(() => import('./pages/Profile'))
const UserProfile = lazy(() => import('./pages/UserProfile'))
const PostPage = lazy(() => import('./pages/PostPage'))
const Search = lazy(() => import('./pages/Search'))
const Notifications = lazy(() => import('./pages/Notifications'))
const ChangePassword = lazy(() => import('./pages/ChangePassword'))

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FollowProvider>
        <Suspense fallback={<Loader />}>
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
            <Route path="/search" element={<Search />} />
            <Route element={<RequireAuth />}>
              <Route path="/profile" element={<Profile />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/password" element={<ChangePassword />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
        </FollowProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}