import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Tabs,
  Tab,
  Card,
  CardContent,
  Button,
  Chip,
  TextField,
  Switch,
  FormControlLabel,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  IconButton,
  Divider
} from '@mui/material'
import {
  CalendarMonth,
  VideoCall,
  CheckCircle,
  Medication,
  Add,
  Delete,
  Download,
  Person,
  Schedule
} from '@mui/icons-material'
import dayjs from 'dayjs'
import api from '../services/api'
import { useAppSelector } from '../hooks/useRedux'
import { Appointment, DoctorProfile, Prescription } from '../types'

const SPECIALIZATIONS = [
  'General Physician',
  'Cardiologist',
  'Dermatologist',
  'Pediatrician',
  'Gynecologist',
  'Orthopedic',
  'Psychiatrist',
  'ENT Specialist',
  'Ophthalmologist',
  'Dentist',
  'Neurologist',
  'Gastroenterologist',
  'Urologist',
  'Endocrinologist',
  'Nephrologist',
  'Pulmonologist',
  'Oncologist',
  'Rheumatologist'
]

const DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday'
]

interface AvailabilityRow {
  dayOfWeek: string
  enabled: boolean
  startTime: string
  endTime: string
  slotDurationMinutes: number
}

interface MedicineDraft {
  name: string
  dosage: string
  frequency: string
  duration: string
  instructions: string
}

const DoctorDashboard: React.FC = () => {
  const navigate = useNavigate()
  const { user } = useAppSelector((state) => state.auth)

  const [tab, setTab] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState<DoctorProfile | null>(null)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([])

  // Profile form state
  const [specialization, setSpecialization] = useState('General Physician')
  const [consultationFee, setConsultationFee] = useState('500')
  const [experience, setExperience] = useState('0')
  const [city, setCity] = useState('')
  const [stateName, setStateName] = useState('')
  const [registrationNumber, setRegistrationNumber] = useState('')
  const [languages, setLanguages] = useState('English')
  const [bio, setBio] = useState('')
  const [videoEnabled, setVideoEnabled] = useState(true)
  const [inPersonEnabled, setInPersonEnabled] = useState(true)
  const [isAvailable, setIsAvailable] = useState(true)

  // Availability state
  const [schedule, setSchedule] = useState<AvailabilityRow[]>(
    DAYS.map((day) => ({
      dayOfWeek: day,
      enabled: day !== 'sunday',
      startTime: '09:00',
      endTime: '17:00',
      slotDurationMinutes: 30
    }))
  )

  // Prescription modal state
  const [rxDialogOpen, setRxDialogOpen] = useState(false)
  const [rxAppointment, setRxAppointment] = useState<Appointment | null>(null)
  const [diagnosis, setDiagnosis] = useState('')
  const [advice, setAdvice] = useState('')
  const [medicines, setMedicines] = useState<MedicineDraft[]>([
    { name: '', dosage: '', frequency: '', duration: '', instructions: '' }
  ])

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const [profileRes, aptRes, rxRes] = await Promise.all([
        api.get('/doctors/me/profile'),
        api.get('/appointments/me'),
        api.get('/prescriptions/doctor/prescriptions')
      ])

      const doc: DoctorProfile = profileRes.data.data
      setProfile(doc)
      setSpecialization(doc.specializations?.[0] || 'General Physician')
      setConsultationFee(String(doc.consultationFee ?? 500))
      setExperience(String(doc.experience ?? 0))
      setCity(doc.city || '')
      setStateName(doc.state || '')
      setRegistrationNumber(doc.registrationNumber || '')
      setLanguages((doc.languages || ['English']).join(', '))
      setBio(doc.bio || '')
      const modes = doc.consultationMode || ['video', 'in-person']
      setVideoEnabled(modes.includes('video'))
      setInPersonEnabled(modes.includes('in-person'))
      setIsAvailable(doc.isAvailableForConsultation ?? true)

      if (doc.availability && doc.availability.length > 0) {
        setSchedule(
          DAYS.map((day) => {
            const match = doc.availability.find((a) => a.dayOfWeek === day)
            return match
              ? {
                  dayOfWeek: day,
                  enabled: true,
                  startTime: match.startTime,
                  endTime: match.endTime,
                  slotDurationMinutes: match.slotDurationMinutes || 30
                }
              : {
                  dayOfWeek: day,
                  enabled: false,
                  startTime: '09:00',
                  endTime: '17:00',
                  slotDurationMinutes: 30
                }
          })
        )
      }

      setAppointments(aptRes.data.data || [])
      setPrescriptions(rxRes.data.data || [])
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to load doctor dashboard')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSaving(true)
      const consultationMode: string[] = []
      if (videoEnabled) consultationMode.push('video')
      if (inPersonEnabled) consultationMode.push('in-person')

      const res = await api.put('/doctors/profile', {
        specializations: [specialization],
        consultationFee: Number(consultationFee) || 0,
        experience: Number(experience) || 0,
        city: city.trim() || 'Mumbai',
        state: stateName.trim(),
        registrationNumber: registrationNumber.trim(),
        languages: languages.split(',').map((l) => l.trim()).filter(Boolean),
        bio,
        consultationMode: consultationMode.length > 0 ? consultationMode : ['video'],
        isAvailableForConsultation: isAvailable
      })
      setProfile(res.data.data)
      toast.success('Doctor profile updated')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveAvailability = async () => {
    try {
      setSaving(true)
      const availability = schedule
        .filter((row) => row.enabled)
        .map(({ dayOfWeek, startTime, endTime, slotDurationMinutes }) => ({
          dayOfWeek,
          startTime,
          endTime,
          slotDurationMinutes: Number(slotDurationMinutes) || 30
        }))

      if (availability.length === 0) {
        toast.error('Please enable at least one day of the week')
        return
      }

      await api.put('/doctors/availability', { availability })
      toast.success('Availability saved and 30-day slots generated')
      fetchDashboardData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update availability')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateStatus = async (appointmentId: string, status: string) => {
    try {
      await api.patch(`/appointments/${appointmentId}/status`, { status })
      toast.success(`Appointment marked as ${status.replace('_', ' ')}`)
      fetchDashboardData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update status')
    }
  }

  const openPrescriptionDialog = (appointment: Appointment) => {
    setRxAppointment(appointment)
    setDiagnosis('')
    setAdvice('')
    setMedicines([{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }])
    setRxDialogOpen(true)
  }

  const handleCreatePrescription = async () => {
    if (!rxAppointment) return
    const validMeds = medicines.filter((m) => m.name.trim() && m.dosage.trim())
    if (!diagnosis.trim() || validMeds.length === 0) {
      toast.error('Diagnosis and at least one medicine (name & dosage) are required')
      return
    }

    try {
      setSaving(true)
      await api.post('/prescriptions', {
        appointmentId: rxAppointment._id,
        diagnosis,
        advice,
        medicines: validMeds.map((m) => ({
          ...m,
          frequency: m.frequency || 'Twice daily',
          duration: m.duration || '5 days'
        }))
      })
      toast.success('Prescription issued successfully')
      setRxDialogOpen(false)
      fetchDashboardData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to issue prescription')
    } finally {
      setSaving(false)
    }
  }

  const handleDownloadRx = async (prescriptionId: string) => {
    try {
      const response = await api.get(`/prescriptions/${prescriptionId}/download`, {
        responseType: 'blob'
      })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `prescription-${prescriptionId}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch {
      toast.error('Failed to download prescription PDF')
    }
  }

  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Container>
    )
  }

  const upcomingCount = appointments.filter(
    (a) => ['confirmed', 'pending', 'in_progress'].includes(a.status)
  ).length
  const completedCount = appointments.filter((a) => a.status === 'completed').length

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Dr. {user?.name}'s Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {profile?.specializations?.join(', ')} • {profile?.city}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Chip
            label={profile?.isApproved && isAvailable ? 'Listed in Find Doctors' : 'Hidden from Listing'}
            color={profile?.isApproved && isAvailable ? 'success' : 'warning'}
          />
          {profile?._id && (
            <Button variant="outlined" size="small" onClick={() => navigate(`/doctors/${profile._id}`)}>
              View Public Profile
            </Button>
          )}
        </Box>
      </Box>

      {/* Stats */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="body2" color="text.secondary">Upcoming Appointments</Typography>
            <Typography variant="h4" sx={{ fontWeight: 700 }} color="primary">{upcomingCount}</Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="body2" color="text.secondary">Completed Visits</Typography>
            <Typography variant="h4" sx={{ fontWeight: 700 }} color="success.main">{completedCount}</Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="body2" color="text.secondary">Prescriptions Issued</Typography>
            <Typography variant="h4" sx={{ fontWeight: 700 }}>{prescriptions.length}</Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="body2" color="text.secondary">Consultation Fee</Typography>
            <Typography variant="h4" sx={{ fontWeight: 700 }}>₹{profile?.consultationFee ?? 500}</Typography>
          </Paper>
        </Grid>
      </Grid>

      <Paper sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto">
          <Tab icon={<CalendarMonth />} iconPosition="start" label={`Appointments (${appointments.length})`} />
          <Tab icon={<Person />} iconPosition="start" label="Profile Settings" />
          <Tab icon={<Schedule />} iconPosition="start" label="Availability & Slots" />
          <Tab icon={<Medication />} iconPosition="start" label={`Prescriptions (${prescriptions.length})`} />
        </Tabs>
      </Paper>

      {/* Tab 0: Appointments */}
      {tab === 0 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {appointments.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary">No appointments scheduled yet.</Typography>
            </Paper>
          ) : (
            appointments.map((apt) => (
              <Card key={apt._id}>
                <CardContent>
                  <Grid container spacing={2} sx={{ alignItems: 'center' }}>
                    <Grid size={{ xs: 12, md: 7 }}>
                      <Typography variant="h6">
                        {apt.patientName || apt.patientId?.name || 'Patient'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Phone: {apt.patientPhone || apt.patientId?.phone} •{' '}
                        {dayjs(apt.scheduledAt).format('MMM D, YYYY h:mm A')}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                        <Chip size="small" label={apt.status.replace('_', ' ')} color={apt.status === 'completed' ? 'success' : apt.status === 'cancelled' ? 'error' : 'primary'} />
                        <Chip size="small" variant="outlined" label={apt.consultationMode || 'video'} />
                        <Chip size="small" variant="outlined" label={`₹${apt.amount}`} />
                      </Box>
                      {apt.chiefComplaint && (
                        <Typography variant="body2" sx={{ mt: 1 }}>
                          <strong>Complaint:</strong> {apt.chiefComplaint}
                        </Typography>
                      )}
                    </Grid>
                    <Grid size={{ xs: 12, md: 5 }}>
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: { md: 'flex-end' }, flexWrap: 'wrap' }}>
                        {['confirmed', 'in_progress'].includes(apt.status) && (
                          <Button
                            variant="contained"
                            size="small"
                            startIcon={<VideoCall />}
                            onClick={() => navigate(`/patient/consultation/${apt._id}`)}
                          >
                            Join Call
                          </Button>
                        )}
                        {['confirmed', 'in_progress', 'completed'].includes(apt.status) && (
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<Medication />}
                            onClick={() => openPrescriptionDialog(apt)}
                          >
                            Write Rx
                          </Button>
                        )}
                        {['confirmed', 'in_progress'].includes(apt.status) && (
                          <Button
                            variant="outlined"
                            color="success"
                            size="small"
                            startIcon={<CheckCircle />}
                            onClick={() => handleUpdateStatus(apt._id, 'completed')}
                          >
                            Complete
                          </Button>
                        )}
                      </Box>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            ))
          )}
        </Box>
      )}

      {/* Tab 1: Profile Settings */}
      {tab === 1 && (
        <Paper sx={{ p: 3 }}>
          <form onSubmit={handleSaveProfile}>
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  fullWidth
                  label="Primary Specialization"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                >
                  {SPECIALIZATIONS.map((spec) => (
                    <MenuItem key={spec} value={spec}>{spec}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Medical Registration Number"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  type="number"
                  label="Consultation Fee (₹)"
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(e.target.value)}
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  type="number"
                  label="Experience (Years)"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  label="Languages (comma-separated)"
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="State"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControlLabel
                  control={<Switch checked={videoEnabled} onChange={(e) => setVideoEnabled(e.target.checked)} />}
                  label="Video Consultation"
                />
                <FormControlLabel
                  control={<Switch checked={inPersonEnabled} onChange={(e) => setInPersonEnabled(e.target.checked)} />}
                  label="In-Person Consultation"
                />
                <FormControlLabel
                  control={<Switch checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} />}
                  label="Available in Doctor Directory"
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Button type="submit" variant="contained" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Profile'}
                </Button>
              </Grid>
            </Grid>
          </form>
        </Paper>
      )}

      {/* Tab 2: Availability & Slots */}
      {tab === 2 && (
        <Paper sx={{ p: 3 }}>
          <Alert severity="info" sx={{ mb: 2 }}>
            Set your weekly consultation hours and click Save to automatically generate bookable slots for the next 30 days.
          </Alert>
          {schedule.map((row, idx) => (
            <Grid container spacing={2} key={row.dayOfWeek} sx={{ mb: 1.5, alignItems: 'center' }}>
              <Grid size={{ xs: 12, sm: 3 }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={row.enabled}
                      onChange={(e) => {
                        const next = [...schedule]
                        next[idx] = { ...row, enabled: e.target.checked }
                        setSchedule(next)
                      }}
                    />
                  }
                  label={<span className="capitalize font-medium">{row.dayOfWeek}</span>}
                />
              </Grid>
              <Grid size={{ xs: 4, sm: 3 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="time"
                  label="Start"
                  value={row.startTime}
                  disabled={!row.enabled}
                  onChange={(e) => {
                    const next = [...schedule]
                    next[idx] = { ...row, startTime: e.target.value }
                    setSchedule(next)
                  }}
                />
              </Grid>
              <Grid size={{ xs: 4, sm: 3 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="time"
                  label="End"
                  value={row.endTime}
                  disabled={!row.enabled}
                  onChange={(e) => {
                    const next = [...schedule]
                    next[idx] = { ...row, endTime: e.target.value }
                    setSchedule(next)
                  }}
                />
              </Grid>
              <Grid size={{ xs: 4, sm: 3 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Slot Duration"
                  value={row.slotDurationMinutes}
                  disabled={!row.enabled}
                  onChange={(e) => {
                    const next = [...schedule]
                    next[idx] = { ...row, slotDurationMinutes: Number(e.target.value) }
                    setSchedule(next)
                  }}
                >
                  <MenuItem value={15}>15 min</MenuItem>
                  <MenuItem value={30}>30 min</MenuItem>
                  <MenuItem value={45}>45 min</MenuItem>
                  <MenuItem value={60}>60 min</MenuItem>
                </TextField>
              </Grid>
            </Grid>
          ))}
          <Box sx={{ mt: 3 }}>
            <Button variant="contained" onClick={handleSaveAvailability} disabled={saving}>
              {saving ? 'Generating Slots...' : 'Save Availability & Generate Slots'}
            </Button>
          </Box>
        </Paper>
      )}

      {/* Tab 3: Prescriptions Issued */}
      {tab === 3 && (
        <Grid container spacing={2}>
          {prescriptions.length === 0 ? (
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="text.secondary">No prescriptions issued yet.</Typography>
              </Paper>
            </Grid>
          ) : (
            prescriptions.map((rx) => (
              <Grid size={{ xs: 12, md: 6 }} key={rx._id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="h6">
                        {(rx.patientId as any)?.name || 'Patient'}
                      </Typography>
                      <Chip size="small" label={dayjs(rx.createdAt).format('MMM D, YYYY')} />
                    </Box>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Diagnosis:</strong> {rx.diagnosis}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Medicines: {rx.medicines?.map((m) => m.name).join(', ')}
                    </Typography>
                    <Button
                      size="small"
                      startIcon={<Download />}
                      sx={{ mt: 1.5 }}
                      onClick={() => handleDownloadRx(rx._id)}
                    >
                      Download PDF
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))
          )}
        </Grid>
      )}

      {/* Create Prescription Dialog */}
      <Dialog open={rxDialogOpen} onClose={() => setRxDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Write Prescription for {rxAppointment?.patientName || rxAppointment?.patientId?.name}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Diagnosis"
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            margin="normal"
            required
          />
          <Divider sx={{ my: 2 }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Medicines</Typography>
            <Button
              size="small"
              startIcon={<Add />}
              onClick={() =>
                setMedicines([...medicines, { name: '', dosage: '', frequency: '', duration: '', instructions: '' }])
              }
            >
              Add Medicine
            </Button>
          </Box>
          {medicines.map((med, idx) => (
            <Grid container spacing={1.5} key={idx} sx={{ mb: 1.5, alignItems: 'center' }}>
              <Grid size={{ xs: 12, sm: 3 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Medicine Name"
                  value={med.name}
                  onChange={(e) => {
                    const next = [...medicines]
                    next[idx] = { ...med, name: e.target.value }
                    setMedicines(next)
                  }}
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 2 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Dosage"
                  placeholder="500mg"
                  value={med.dosage}
                  onChange={(e) => {
                    const next = [...medicines]
                    next[idx] = { ...med, dosage: e.target.value }
                    setMedicines(next)
                  }}
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Frequency"
                  placeholder="1-0-1"
                  value={med.frequency}
                  onChange={(e) => {
                    const next = [...medicines]
                    next[idx] = { ...med, frequency: e.target.value }
                    setMedicines(next)
                  }}
                />
              </Grid>
              <Grid size={{ xs: 10, sm: 3 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Duration"
                  placeholder="5 days"
                  value={med.duration}
                  onChange={(e) => {
                    const next = [...medicines]
                    next[idx] = { ...med, duration: e.target.value }
                    setMedicines(next)
                  }}
                />
              </Grid>
              <Grid size={{ xs: 2, sm: 1 }}>
                <IconButton
                  color="error"
                  disabled={medicines.length === 1}
                  onClick={() => setMedicines(medicines.filter((_, i) => i !== idx))}
                >
                  <Delete />
                </IconButton>
              </Grid>
            </Grid>
          ))}
          <TextField
            fullWidth
            multiline
            rows={2}
            label="Advice / Notes"
            value={advice}
            onChange={(e) => setAdvice(e.target.value)}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRxDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreatePrescription} disabled={saving}>
            {saving ? 'Saving...' : 'Issue Prescription'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}

export default DoctorDashboard
