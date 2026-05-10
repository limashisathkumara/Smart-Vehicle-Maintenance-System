import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import uiReducer from './slices/uiSlice'
import usersReducer from './slices/usersSlice'
import serviceCentersReducer from './slices/serviceCentersSlice'
import servicesReducer from './slices/servicesSlice'
import vehiclesReducer from './slices/vehiclesSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
    users: usersReducer,
    serviceCenters: serviceCentersReducer,
    services: servicesReducer,
    vehicles: vehiclesReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
