import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { AuthState } from '../../types'

const savedToken = localStorage.getItem('sv_token') || localStorage.getItem('admin_token')
const savedUserRaw = localStorage.getItem('sv_user') || localStorage.getItem('admin_user')
let savedUser: any = null
try { savedUser = savedUserRaw ? JSON.parse(savedUserRaw) : null } catch { savedUser = null }

// Security: if restored user is not system_admin, clear session on load
if (savedUser && savedUser.role !== 'system_admin') {
  savedUser = null
  ;['sv_token','sv_user','admin_token','admin_user'].forEach(k => localStorage.removeItem(k))
}

const initialState: AuthState = {
  isAuthenticated: !!(savedToken && savedUser),
  token: savedToken,
  user:  savedUser,
  loading: false,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart:   (state) => { state.loading = true },
    loginSuccess: (state, action: PayloadAction<{ token: string; user: AuthState['user'] }>) => {
      state.isAuthenticated = true
      state.token  = action.payload.token
      state.user   = action.payload.user
      state.loading = false
      // Store under both key names so API interceptor and old pages both find it
      localStorage.setItem('sv_token',    action.payload.token)
      localStorage.setItem('sv_user',     JSON.stringify(action.payload.user))
      localStorage.setItem('admin_token', action.payload.token)
      localStorage.setItem('admin_user',  JSON.stringify(action.payload.user))
    },
    loginFailure: (state) => { state.loading = false },
    logout: (state) => {
      state.isAuthenticated = false
      state.token = null
      state.user  = null
      ;['sv_token','sv_user','admin_token','admin_user'].forEach(k => localStorage.removeItem(k))
    },
  },
})

export const { loginStart, loginSuccess, loginFailure, logout } = authSlice.actions
export default authSlice.reducer
