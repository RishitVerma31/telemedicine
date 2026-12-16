import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { User, ApiResponse } from '../../types'
import api from '../../services/api'

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  loading: boolean
  error: string | null
}

const initialState: AuthState = {
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: false,
  loading: false,
  error: null,
}

// Load user from token
export const loadUser = createAsyncThunk<User>(
  'auth/loadUser',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get<ApiResponse<User>>('/auth/me')
      return response.data.data!
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load user')
    }
  }
)

// Register user
export interface RegisterPayload {
  name: string
  email: string
  phone: string
  password: string
  role?: string
  specialization?: string
  specializations?: string[]
  registrationNumber?: string
  experience?: number
  consultationFee?: number
  city?: string
  state?: string
  bio?: string
  languages?: string[]
  consultationMode?: string[]
}

export const register = createAsyncThunk<
  { user: User; token: string },
  RegisterPayload
>('auth/register', async (credentials, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<{ user: User; token: string }>>(
      '/auth/register',
      credentials
    )
    return response.data.data!
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'Registration failed')
  }
})

// Login user
export const login = createAsyncThunk<
  { user: User; token: string },
  { email: string; password: string }
>('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const response = await api.post<ApiResponse<{ user: User; token: string }>>(
      '/auth/login',
      credentials
    )
    return response.data.data!
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || 'Login failed')
  }
})

// Logout user
export const logout = createAsyncThunk('auth/logout', async () => {
  localStorage.removeItem('token')
  await api.get('/auth/logout')
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Load User
      .addCase(loadUser.pending, (state) => {
        state.loading = true
      })
      .addCase(loadUser.fulfilled, (state, action: PayloadAction<User>) => {
        state.loading = false
        state.isAuthenticated = true
        state.user = action.payload
      })
      .addCase(loadUser.rejected, (state) => {
        state.loading = false
        state.isAuthenticated = false
        state.user = null
        state.token = null
        localStorage.removeItem('token')
      })
      // Register
      .addCase(register.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false
        state.isAuthenticated = true
        state.user = action.payload.user
        state.token = action.payload.token
        localStorage.setItem('token', action.payload.token)
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      // Login
      .addCase(login.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false
        state.isAuthenticated = true
        state.user = action.payload.user
        state.token = action.payload.token
        localStorage.setItem('token', action.payload.token)
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      // Logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null
        state.token = null
        state.isAuthenticated = false
      })
  },
})

export const { clearError } = authSlice.actions
export default authSlice.reducer
