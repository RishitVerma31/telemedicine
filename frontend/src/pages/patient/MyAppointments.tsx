import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  Chip,
  Avatar,
  CircularProgress,
  Alert,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  VideoCall,
  Cancel,
  CheckCircle,
  Schedule,
  LocationOn,
  CalendarMonth
} from '@mui/icons-material';
import dayjs from 'dayjs';
import api from '../../services/api';
import { useAppSelector } from '../../hooks/useRedux';
import { Appointment } from '../../types';

const MyAppointments: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<string | null>(null);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const response = await api.get('/appointments/me');
      setAppointments(response.data.data || []);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async () => {
    if (!selectedAppointment) return;

    try {
      await api.patch(`/appointments/${selectedAppointment}/cancel`, {
        reason: 'Cancelled by user'
      });
      fetchAppointments();
      setCancelDialogOpen(false);
      setSelectedAppointment(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to cancel appointment');
    }
  };

  const handleJoinConsultation = (appointmentId: string) => {
    navigate(`/patient/consultation/${appointmentId}`);
  };

  const getStatusColor = (status: string): 'info' | 'success' | 'error' | 'warning' | 'default' => {
    switch (status) {
      case 'confirmed':
      case 'pending':
        return 'info';
      case 'completed':
        return 'success';
      case 'cancelled':
      case 'no_show':
        return 'error';
      case 'in_progress':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle />;
      case 'cancelled':
      case 'no_show':
        return <Cancel />;
      default:
        return <Schedule />;
    }
  };

  const filterAppointments = (list: Appointment[]) => {
    const cutoff = dayjs().subtract(1, 'hour');

    switch (tabValue) {
      case 0: // Upcoming
        return list.filter(
          (apt) =>
            ['pending', 'confirmed', 'in_progress'].includes(apt.status) &&
            dayjs(apt.scheduledAt).isAfter(cutoff)
        );
      case 1: // Past
        return list.filter(
          (apt) =>
            apt.status === 'completed' ||
            (['pending', 'confirmed'].includes(apt.status) && dayjs(apt.scheduledAt).isBefore(cutoff))
        );
      case 2: // Cancelled
        return list.filter((apt) => ['cancelled', 'no_show'].includes(apt.status));
      default:
        return list;
    }
  };

  const canJoinConsultation = (appointment: Appointment) => {
    const mode = appointment.consultationMode || 'video';
    if (mode !== 'video') return false;
    return ['confirmed', 'in_progress'].includes(appointment.status);
  };

  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Container>
    );
  }

  const filteredAppointments = filterAppointments(appointments);

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4">
          {user?.role === 'doctor' ? 'Patient Appointments' : 'My Appointments'}
        </Typography>
        {user?.role !== 'doctor' && (
          <Button
            variant="contained"
            startIcon={<CalendarMonth />}
            onClick={() => navigate('/doctors')}
          >
            Book New Appointment
          </Button>
        )}
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={tabValue}
          onChange={(_, newValue) => setTabValue(newValue)}
          variant="fullWidth"
        >
          <Tab label="Upcoming" />
          <Tab label="Past" />
          <Tab label="Cancelled" />
        </Tabs>
      </Paper>

      {filteredAppointments.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            No appointments found
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {filteredAppointments.map((appointment) => {
            const isDoctorView = user?.role === 'doctor';
            const counterpartName = isDoctorView
              ? appointment.patientName || appointment.patientId?.name || 'Patient'
              : `Dr. ${appointment.doctorId?.userId?.name || 'Doctor'}`;
            const avatarSrc = isDoctorView
              ? appointment.patientId?.avatar
              : appointment.doctorId?.userId?.avatar;
            const subtitle = isDoctorView
              ? appointment.patientPhone || appointment.patientId?.phone || ''
              : appointment.doctorId?.specializations?.join(', ') || 'General Physician';
            const mode = appointment.consultationMode || 'video';

            return (
              <Grid size={{ xs: 12 }} key={appointment._id}>
                <Card>
                  <CardContent>
                    <Grid container spacing={2} sx={{ alignItems: 'center' }}>
                      <Grid size="auto">
                        <Avatar src={avatarSrc} sx={{ width: 60, height: 60, bgcolor: 'primary.main' }}>
                          {counterpartName[0]?.toUpperCase() || 'A'}
                        </Avatar>
                      </Grid>
                      <Grid size="grow">
                        <Typography variant="h6">{counterpartName}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {subtitle}
                        </Typography>
                        <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                          <Chip
                            icon={<CalendarMonth />}
                            label={dayjs(appointment.scheduledAt).format('MMM D, YYYY')}
                            size="small"
                          />
                          <Chip
                            icon={<Schedule />}
                            label={`${dayjs(appointment.scheduledAt).format('h:mm A')} (${appointment.duration} min)`}
                            size="small"
                          />
                          <Chip
                            icon={mode === 'video' ? <VideoCall /> : <LocationOn />}
                            label={mode}
                            size="small"
                            sx={{ textTransform: 'capitalize' }}
                          />
                          <Chip
                            icon={getStatusIcon(appointment.status)}
                            label={appointment.status.replace('_', ' ')}
                            size="small"
                            color={getStatusColor(appointment.status)}
                            sx={{ textTransform: 'capitalize' }}
                          />
                        </Box>
                        {appointment.chiefComplaint && (
                          <Typography variant="body2" sx={{ mt: 1 }}>
                            <strong>Reason:</strong> {appointment.chiefComplaint}
                          </Typography>
                        )}
                      </Grid>
                      <Grid size="auto">
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {canJoinConsultation(appointment) && (
                            <Button
                              variant="contained"
                              color="success"
                              startIcon={<VideoCall />}
                              onClick={() => handleJoinConsultation(appointment._id)}
                            >
                              Join Consultation
                            </Button>
                          )}
                          {['pending', 'confirmed'].includes(appointment.status) && (
                            <Button
                              variant="outlined"
                              color="error"
                              onClick={() => {
                                setSelectedAppointment(appointment._id);
                                setCancelDialogOpen(true);
                              }}
                            >
                              Cancel
                            </Button>
                          )}
                          <Typography variant="body2" color="text.secondary" align="center">
                            ₹{appointment.amount}
                          </Typography>
                        </Box>
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Cancel Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onClose={() => setCancelDialogOpen(false)}>
        <DialogTitle>Cancel Appointment</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to cancel this appointment? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelDialogOpen(false)}>No, Keep It</Button>
          <Button onClick={handleCancelAppointment} color="error" variant="contained">
            Yes, Cancel Appointment
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default MyAppointments;
