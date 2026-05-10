import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { Service } from '../../types'
import { mockServices } from '../../services/mockData'

interface ServicesState { items: Service[]; loading: boolean; search: string; statusFilter: string; typeFilter: string }
const initialState: ServicesState = { items: mockServices, loading: false, search: '', statusFilter: 'all', typeFilter: 'all' }

const servicesSlice = createSlice({
  name: 'services',
  initialState,
  reducers: {
    setSearch: (state, action: PayloadAction<string>) => { state.search = action.payload },
    setStatusFilter: (state, action: PayloadAction<string>) => { state.statusFilter = action.payload },
    setTypeFilter: (state, action: PayloadAction<string>) => { state.typeFilter = action.payload },
  },
})

export const { setSearch, setStatusFilter, setTypeFilter } = servicesSlice.actions
export default servicesSlice.reducer
