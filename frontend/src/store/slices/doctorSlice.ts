import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { DoctorProfile, ApiResponse, PaginatedResponse } from '../../types'
import api from '../../services/api'

interface DoctorState {
  doctors: DoctorProfile[]
  selectedDoctor: DoctorProfile | null
  loading: boolean
  error: string | null
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  } | null
}

const initialState: DoctorState = {
  doctors: [],
  selectedDoctor: null,
  loading: false,
  error: null,
  pagination: null,
}

// Get all doctors with filters
export const getDoctors = createAsyncThunk<
  PaginatedResponse<DoctorProfile>,
  { specialization?: string; city?: string; page?: number }
>('doctor/getDoctors', async (filters, { rejectWithValue }) => {
  try {
    const params = new URLSearchParams()
    if (filters.specialization) params.append('specialization', filters.specialization)
    if (filters.city) params.append('city', filters.city)
    if (filters.page) params.append('page', filters.page.toString())

    const response = await api.get<PaginatedResponse<DoctorProfile>>(
      `/doctors?${params.toString()}`
    )
    return response.data
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch doctors')
  }
})

// Get doctor by ID
export const getDoctorById = createAsyncThunk<DoctorProfile, string>(
  'doctor/getDoctorById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await api.get<ApiResponse<DoctorProfile>>(`/doctors/${id}`)
      return response.data.data!
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch doctor')
    }
  }
)

const doctorSlice = createSlice({
  name: 'doctor',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    clearSelectedDoctor: (state) => {
      state.selectedDoctor = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Get Doctors
      .addCase(getDoctors.pending, (state) => {
        state.loading = true
      })
      .addCase(getDoctors.fulfilled, (state, action) => {
        state.loading = false
        state.doctors = action.payload.data
        state.pagination = action.payload.pagination
      })
      .addCase(getDoctors.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      // Get Doctor By ID
      .addCase(getDoctorById.pending, (state) => {
        state.loading = true
      })
      .addCase(getDoctorById.fulfilled, (state, action) => {
        state.loading = false
        state.selectedDoctor = action.payload
      })
      .addCase(getDoctorById.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
  },
})

export const { clearError, clearSelectedDoctor } = doctorSlice.actions
export default doctorSlice.reducer
