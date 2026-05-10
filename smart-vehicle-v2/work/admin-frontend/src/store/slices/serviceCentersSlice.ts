import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { ServiceCenter } from '../../types'
import { mockServiceCenters } from '../../services/mockData'

interface ServiceCentersState { items: ServiceCenter[]; loading: boolean; search: string; statusFilter: string }
const initialState: ServiceCentersState = { items: mockServiceCenters, loading: false, search: '', statusFilter: 'all' }

const serviceCentersSlice = createSlice({
  name: 'serviceCenters',
  initialState,
  reducers: {
    setSearch: (state, action: PayloadAction<string>) => { state.search = action.payload },
    setStatusFilter: (state, action: PayloadAction<string>) => { state.statusFilter = action.payload },
    approveCenter: (state, action: PayloadAction<string>) => {
      const c = state.items.find(c => c.id === action.payload)
      if (c) c.status = 'active'
    },
    rejectCenter: (state, action: PayloadAction<string>) => {
      const c = state.items.find(c => c.id === action.payload)
      if (c) c.status = 'inactive'
    },
  },
})

export const { setSearch, setStatusFilter, approveCenter, rejectCenter } = serviceCentersSlice.actions
export default serviceCentersSlice.reducer
