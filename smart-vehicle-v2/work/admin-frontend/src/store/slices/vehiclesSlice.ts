import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { Vehicle } from '../../types'
import { mockVehicles } from '../../services/mockData'

interface VehiclesState { items: Vehicle[]; loading: boolean; search: string; statusFilter: string }
const initialState: VehiclesState = { items: mockVehicles, loading: false, search: '', statusFilter: 'all' }

const vehiclesSlice = createSlice({
  name: 'vehicles',
  initialState,
  reducers: {
    setSearch: (state, action: PayloadAction<string>) => { state.search = action.payload },
    setStatusFilter: (state, action: PayloadAction<string>) => { state.statusFilter = action.payload },
  },
})

export const { setSearch, setStatusFilter } = vehiclesSlice.actions
export default vehiclesSlice.reducer
