import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Avatar,
  Chip,
  Button,
  Rating,
  Divider,
  Card,
  CardContent,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  CalendarMonth,
  School,
  Work,
  LocationOn,
  Language
} from '@mui/icons-material';
import api from '../../services/api';
import { DoctorProfile as DoctorProfileType } from '../../types';

const DoctorProfile: React.FC = () => {
  const { doctorId, id } = useParams<{ doctorId?: string; id?: string }>();
  const resolvedId = doctorId || id;
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState<DoctorProfileType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (resolvedId) {
      fetchDoctorProfile(resolvedId);
    }
  }, [resolvedId]);

  const fetchDoctorProfile = async (targetId: string) => {
    try {
      setLoading(true);
      const response = await api.get(`/doctors/${targetId}`);
      setDoctor(response.data.data);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load doctor profile');
    } finally {
      setLoading(false);
    }
  };

  const handleBookAppointment = () => {
    navigate(`/patient/book-appointment/${resolvedId}`);
  };

  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error || !doctor) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">{error || 'Doctor not found'}</Alert>
      </Container>
    );
  }

  const doctorName = doctor.userId?.name || 'Doctor';
  const ratingAvg = doctor.rating?.average ?? 0;
  const ratingCount = doctor.rating?.count ?? 0;
  const modes = doctor.consultationMode?.length ? doctor.consultationMode : ['video', 'in-person'];

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Grid container spacing={3}>
        {/* Doctor Header */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 3 }}>
            <Grid container spacing={3} sx={{ alignItems: 'center' }}>
              <Grid size="auto">
                <Avatar
                  src={doctor.userId?.avatar}
                  sx={{ width: 110, height: 110, bgcolor: 'primary.main', fontSize: 40 }}
                >
                  {doctorName[0]?.toUpperCase() || 'D'}
                </Avatar>
              </Grid>
              <Grid size="grow">
                <Typography variant="h4" gutterBottom>
                  Dr. {doctorName}
                </Typography>
                <Typography variant="h6" color="primary" gutterBottom>
                  {doctor.specializations?.join(', ') || 'General Physician'}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <Rating value={ratingAvg} precision={0.5} readOnly />
                  <Typography variant="body2" color="text.secondary">
                    {ratingAvg.toFixed(1)} ({ratingCount} reviews)
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {modes.map((mode) => (
                    <Chip
                      key={mode}
                      label={mode}
                      color="primary"
                      variant="outlined"
                      size="small"
                      sx={{ textTransform: 'capitalize' }}
                    />
                  ))}
                  {doctor.registrationNumber && (
                    <Chip label={`Reg: ${doctor.registrationNumber}`} size="small" variant="outlined" />
                  )}
                </Box>
              </Grid>
              <Grid size="auto">
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<CalendarMonth />}
                  onClick={handleBookAppointment}
                  sx={{ mb: 1, display: 'flex' }}
                >
                  Book Appointment
                </Button>
                <Typography variant="h6" color="primary">
                  ₹{doctor.consultationFee}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Consultation Fee
                </Typography>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* About */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              About
            </Typography>
            <Typography variant="body1" sx={{ mb: 2 }}>
              {doctor.bio || `Dr. ${doctorName} is a dedicated specialist offering online and in-person consultations.`}
            </Typography>
            <Divider sx={{ my: 2 }} />

            {doctor.qualifications && doctor.qualifications.length > 0 && (
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <School /> Education & Qualifications
                </Typography>
                {doctor.qualifications.map((qual, index) => (
                  <Chip
                    key={index}
                    label={`${qual.degree}${qual.institution ? ` - ${qual.institution}` : ''}${qual.year ? ` (${qual.year})` : ''}`}
                    sx={{ mr: 1, mb: 1 }}
                  />
                ))}
              </Box>
            )}

            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Work /> Experience
              </Typography>
              <Typography variant="body1">
                {doctor.experience || 0} years of medical practice
              </Typography>
            </Box>

            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Language /> Languages
              </Typography>
              {(doctor.languages?.length ? doctor.languages : ['English']).map((lang, index) => (
                <Chip key={index} label={lang} sx={{ mr: 1, mb: 1 }} variant="outlined" />
              ))}
            </Box>

            <Box>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <LocationOn /> Location
              </Typography>
              <Typography variant="body1">
                {[doctor.address, doctor.city].filter(Boolean).join(', ') || 'Online'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {[doctor.state, doctor.country || 'India'].filter(Boolean).join(', ')}
              </Typography>
            </Box>
          </Paper>
        </Grid>

        {/* Availability */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Weekly Availability
            </Typography>
            {doctor.availability && doctor.availability.length > 0 ? (
              doctor.availability.map((avail, index) => (
                <Card key={index} sx={{ mb: 1.5 }}>
                  <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Typography variant="subtitle1" color="primary" sx={{ textTransform: 'capitalize' }}>
                      {avail.dayOfWeek}
                    </Typography>
                    <Typography variant="body2">
                      {avail.startTime} - {avail.endTime} ({avail.slotDurationMinutes} min slots)
                    </Typography>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Typography variant="body2" color="text.secondary">
                Availability schedule not configured yet.
              </Typography>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default DoctorProfile;
