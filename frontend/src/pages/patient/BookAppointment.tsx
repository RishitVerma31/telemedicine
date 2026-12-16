import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Button,
  TextField,
  FormControl,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  Alert,
  CircularProgress,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent,
  CardActionArea,
  Chip,
  Avatar
} from '@mui/material';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { Dayjs } from 'dayjs';
import { VideoCall, LocationOn, CheckCircle } from '@mui/icons-material';
import api from '../../services/api';
import { DoctorProfile, Slot } from '../../types';

const steps = ['Select Date & Time', 'Choose Mode', 'Confirm Details'];

const BookAppointment: React.FC = () => {
  const { doctorId } = useParams<{ doctorId: string }>();
  const navigate = useNavigate();

  const [activeStep, setActiveStep] = useState(0);
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());
  const [availableSlots, setAvailableSlots] = useState<Slot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [consultationMode, setConsultationMode] = useState('video');
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (doctorId) {
      fetchDoctorProfile();
    }
  }, [doctorId]);

  useEffect(() => {
    if (doctorId && selectedDate) {
      fetchAvailableSlots();
    }
  }, [doctorId, selectedDate]);

  const fetchDoctorProfile = async () => {
    try {
      const response = await api.get(`/doctors/${doctorId}`);
      const doc: DoctorProfile = response.data.data;
      setDoctor(doc);
      const modes = doc.consultationMode?.length ? doc.consultationMode : ['video', 'in-person'];
      setConsultationMode(modes[0]);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load doctor profile');
    }
  };

  const fetchAvailableSlots = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/doctors/${doctorId}/slots`, {
        params: { date: selectedDate.format('YYYY-MM-DD') }
      });
      setAvailableSlots(response.data.data || []);
      setSelectedSlot(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load available slots');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (activeStep === 0 && !selectedSlot) {
      setError('Please select a time slot');
      return;
    }
    if (activeStep === 1 && !consultationMode) {
      setError('Please select consultation mode');
      return;
    }
    setError('');
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBack = () => {
    setError('');
    setActiveStep((prevStep) => prevStep - 1);
  };

  const handleBookAppointment = async () => {
    if (!selectedSlot) return;
    try {
      setLoading(true);
      setError('');

      await api.post('/appointments', {
        slotId: selectedSlot._id,
        consultationMode,
        chiefComplaint: symptoms.trim() || 'General consultation',
        symptoms
      });

      setSuccess(true);
      setTimeout(() => {
        navigate('/patient/appointments');
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to book appointment');
    } finally {
      setLoading(false);
    }
  };

  if (!doctor) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        {error ? <Alert severity="error">{error}</Alert> : <CircularProgress />}
      </Container>
    );
  }

  if (success) {
    return (
      <Container maxWidth="sm" sx={{ mt: 4 }}>
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <CheckCircle color="success" sx={{ fontSize: 80, mb: 2 }} />
          <Typography variant="h4" gutterBottom>
            Appointment Booked!
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Your appointment has been confirmed. Redirecting to your appointments...
          </Typography>
        </Paper>
      </Container>
    );
  }

  const doctorName = doctor.userId?.name || 'Doctor';
  const modes = doctor.consultationMode?.length ? doctor.consultationMode : ['video', 'in-person'];

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3 }}>
        {/* Doctor Info Header */}
        <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar
            src={doctor.userId?.avatar}
            sx={{ width: 60, height: 60, bgcolor: 'primary.main' }}
          >
            {doctorName[0]?.toUpperCase() || 'D'}
          </Avatar>
          <Box>
            <Typography variant="h5">Dr. {doctorName}</Typography>
            <Typography variant="body2" color="text.secondary">
              {doctor.specializations?.join(', ') || 'General Physician'}
            </Typography>
            <Typography variant="h6" color="primary">
              ₹{doctor.consultationFee}
            </Typography>
          </Box>
        </Box>

        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {/* Step 1: Date & Time Selection */}
        {activeStep === 0 && (
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 6 }}>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DateCalendar
                  value={selectedDate}
                  onChange={(newValue) => setSelectedDate(newValue || dayjs())}
                  minDate={dayjs()}
                  maxDate={dayjs().add(30, 'day')}
                />
              </LocalizationProvider>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="h6" gutterBottom>
                Available Time Slots
              </Typography>
              {loading ? (
                <CircularProgress />
              ) : availableSlots.length === 0 ? (
                <Alert severity="info">
                  No open slots available for {selectedDate.format('MMM D, YYYY')}. Try selecting another date.
                </Alert>
              ) : (
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 1, maxHeight: 340, overflowY: 'auto' }}>
                  {availableSlots.map((slot) => {
                    const isUnavailable = slot.status !== 'open';
                    return (
                      <Card
                        key={slot._id}
                        sx={{
                          border: selectedSlot?._id === slot._id ? 2 : 1,
                          borderColor: selectedSlot?._id === slot._id ? 'primary.main' : 'divider'
                        }}
                      >
                        <CardActionArea
                          onClick={() => setSelectedSlot(slot)}
                          disabled={isUnavailable}
                        >
                          <CardContent sx={{ py: 1.5, textAlign: 'center' }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {dayjs(slot.startAt).format('h:mm A')} - {dayjs(slot.endAt).format('h:mm A')}
                            </Typography>
                            {isUnavailable && (
                              <Chip label={slot.status} size="small" color="default" sx={{ mt: 0.5 }} />
                            )}
                          </CardContent>
                        </CardActionArea>
                      </Card>
                    );
                  })}
                </Box>
              )}
            </Grid>
          </Grid>
        )}

        {/* Step 2: Consultation Mode */}
        {activeStep === 1 && (
          <Box>
            <FormControl component="fieldset" fullWidth>
              <FormLabel component="legend">
                <Typography variant="h6" gutterBottom>
                  Select Consultation Mode
                </Typography>
              </FormLabel>
              <RadioGroup
                value={consultationMode}
                onChange={(e) => setConsultationMode(e.target.value)}
              >
                {modes.map((mode) => (
                  <Card key={mode} sx={{ mb: 2 }}>
                    <CardContent>
                      <FormControlLabel
                        value={mode}
                        control={<Radio />}
                        label={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {mode === 'video' ? <VideoCall /> : <LocationOn />}
                            <Typography variant="body1">
                              {mode === 'video' ? 'Video Consultation' : 'In-Person Consultation'}
                            </Typography>
                          </Box>
                        }
                      />
                    </CardContent>
                  </Card>
                ))}
              </RadioGroup>
            </FormControl>

            <TextField
              fullWidth
              multiline
              rows={4}
              label="Describe your symptoms or reason for visit"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              sx={{ mt: 3 }}
            />
          </Box>
        )}

        {/* Step 3: Confirmation */}
        {activeStep === 2 && (
          <Box>
            <Typography variant="h6" gutterBottom>
              Confirm Appointment Details
            </Typography>
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      Date
                    </Typography>
                    <Typography variant="body1">
                      {selectedSlot ? dayjs(selectedSlot.startAt).format('MMMM D, YYYY') : selectedDate.format('MMMM D, YYYY')}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      Time
                    </Typography>
                    <Typography variant="body1">
                      {selectedSlot ? `${dayjs(selectedSlot.startAt).format('h:mm A')} - ${dayjs(selectedSlot.endAt).format('h:mm A')}` : '-'}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      Consultation Mode
                    </Typography>
                    <Typography variant="body1" sx={{ textTransform: 'capitalize' }}>
                      {consultationMode}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      Consultation Fee
                    </Typography>
                    <Typography variant="body1">
                      ₹{doctor.consultationFee}
                    </Typography>
                  </Grid>
                  {symptoms && (
                    <Grid size={{ xs: 12 }}>
                      <Typography variant="body2" color="text.secondary">
                        Symptoms / Chief Complaint
                      </Typography>
                      <Typography variant="body1">{symptoms}</Typography>
                    </Grid>
                  )}
                </Grid>
              </CardContent>
            </Card>
          </Box>
        )}

        {/* Navigation Buttons */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
          <Button disabled={activeStep === 0} onClick={handleBack}>
            Back
          </Button>
          <Button
            variant="contained"
            onClick={activeStep === steps.length - 1 ? handleBookAppointment : handleNext}
            disabled={loading}
          >
            {loading ? (
              <CircularProgress size={24} />
            ) : activeStep === steps.length - 1 ? (
              'Confirm & Book'
            ) : (
              'Next'
            )}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default BookAppointment;
