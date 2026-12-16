import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import doctorReducer from './slices/doctorSlice'
import appointmentReducer from './slices/appointmentSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    doctor: doctorReducer,
    appointment: appointmentReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
