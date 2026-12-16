import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { Appointment, ApiResponse } from '../../types'
import api from '../../services/api'

interface AppointmentState {
  appointments: Appointment[]
  selectedAppointment: Appointment | null
  loading: boolean
  error: string | null
}

const initialState: AppointmentState = {
  appointments: [],
  selectedAppointment: null,
  loading: false,
  error: null,
}

// Get my appointments
export const getMyAppointments = createAsyncThunk<Appointment[]>(
  'appointment/getMyAppointments',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get<ApiResponse<Appointment[]>>('/appointments/me')
      return response.data.data!
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch appointments')
    }
  }
)

// Get appointment by ID
export const getAppointmentById = createAsyncThunk<Appointment, string>(
  'appointment/getAppointmentById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await api.get<ApiResponse<Appointment>>(`/appointments/${id}`)
      return response.data.data!
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch appointment')
    }
  }
)

const appointmentSlice = createSlice({
  name: 'appointment',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Get My Appointments
      .addCase(getMyAppointments.pending, (state) => {
        state.loading = true
      })
      .addCase(getMyAppointments.fulfilled, (state, action) => {
        state.loading = false
        state.appointments = action.payload
      })
      .addCase(getMyAppointments.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      // Get Appointment By ID
      .addCase(getAppointmentById.pending, (state) => {
        state.loading = true
      })
      .addCase(getAppointmentById.fulfilled, (state, action) => {
        state.loading = false
        state.selectedAppointment = action.payload
      })
      .addCase(getAppointmentById.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
  },
})

export const { clearError } = appointmentSlice.actions
export default appointmentSlice.reducer
