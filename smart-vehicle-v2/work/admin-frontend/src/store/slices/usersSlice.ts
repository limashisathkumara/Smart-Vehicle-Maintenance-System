import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import type { User } from '../../types'
import { usersAPI } from '../../services/api'

interface UsersState {
  items:        User[]
  loading:      boolean
  error:        string | null
  search:       string
  statusFilter: string
  roleFilter:   string
  total:        number
}

const initialState: UsersState = {
  items:        [],
  loading:      false,
  error:        null,
  search:       '',
  statusFilter: 'all',
  roleFilter:   'all',
  total:        0,
}

// ── Async thunks ──────────────────────────────────────────────────
export const fetchUsers = createAsyncThunk(
  'users/fetchAll',
  async (params: { role?: string; status?: string; search?: string } = {}, { rejectWithValue }) => {
    try {
      const res = await usersAPI.getAll(params)
      return res.data.users as User[]
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error || 'Failed to load users.')
    }
  }
)

export const updateUserStatus = createAsyncThunk(
  'users/updateStatus',
  async ({ id, status }: { id: number; status: string }, { rejectWithValue }) => {
    try {
      await usersAPI.updateStatus(id, status)
      return { id, status }
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error || 'Failed to update status.')
    }
  }
)

export const deleteUser = createAsyncThunk(
  'users/delete',
  async (id: number, { rejectWithValue }) => {
    try {
      await usersAPI.delete(id)
      return id
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error || 'Failed to delete user.')
    }
  }
)

// ── Slice ─────────────────────────────────────────────────────────
const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    setSearch:       (state, action: PayloadAction<string>) => { state.search       = action.payload },
    setStatusFilter: (state, action: PayloadAction<string>) => { state.statusFilter = action.payload },
    setRoleFilter:   (state, action: PayloadAction<string>) => { state.roleFilter   = action.payload },
  },
  extraReducers: (builder) => {
    builder
      // fetchUsers
      .addCase(fetchUsers.pending,   (state) => { state.loading = true;  state.error = null })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false
        state.items   = action.payload
        state.total   = action.payload.length
      })
      .addCase(fetchUsers.rejected,  (state, action) => {
        state.loading = false
        state.error   = action.payload as string
      })
      // updateUserStatus
      .addCase(updateUserStatus.fulfilled, (state, action) => {
        const user = state.items.find(u => u.id === action.payload.id)
        if (user) user.status = action.payload.status as User['status']
      })
      // deleteUser
      .addCase(deleteUser.fulfilled, (state, action) => {
        state.items = state.items.filter(u => u.id !== action.payload)
      })
  },
})

export const { setSearch, setStatusFilter, setRoleFilter } = usersSlice.actions
export default usersSlice.reducer