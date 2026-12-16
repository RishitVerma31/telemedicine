import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Paper,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Card,
  CardContent,
  CardActions,
  Avatar,
  Chip,
  Rating,
  CircularProgress,
  Box,
  Alert
} from '@mui/material';
import { Search, LocationOn, VideoCall, Person } from '@mui/icons-material';
import api from '../../services/api';
import { DoctorProfile } from '../../types';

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
];

const DoctorSearch: React.FC = () => {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [city, setCity] = useState('');
  const [consultationMode, setConsultationMode] = useState('');
  const [minRating, setMinRating] = useState<number>(0);

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async (overrides?: {
    search?: string;
    specialization?: string;
    city?: string;
    consultationMode?: string;
    minRating?: number;
  }) => {
    try {
      setLoading(true);
      setError('');

      const q = overrides?.search ?? searchQuery;
      const spec = overrides?.specialization ?? specialization;
      const cityVal = overrides?.city ?? city;
      const modeVal = overrides?.consultationMode ?? consultationMode;
      const ratingVal = overrides?.minRating ?? minRating;

      const params = new URLSearchParams();
      if (q.trim()) params.append('search', q.trim());
      if (spec) params.append('specialization', spec);
      if (cityVal.trim()) params.append('city', cityVal.trim());
      if (modeVal) params.append('consultationMode', modeVal);
      if (ratingVal > 0) params.append('minRating', ratingVal.toString());

      const response = await api.get(`/doctors?${params.toString()}`);
      setDoctors(response.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load doctors');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchDoctors();
  };

  const handleReset = () => {
    setSearchQuery('');
    setSpecialization('');
    setCity('');
    setConsultationMode('');
    setMinRating(0);
    fetchDoctors({
      search: '',
      specialization: '',
      city: '',
      consultationMode: '',
      minRating: 0
    });
  };

  const handleDoctorClick = (doctorId: string) => {
    navigate(`/doctors/${doctorId}`);
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Find a Doctor
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Search for experienced doctors and book appointments online
          </Typography>
        </Box>
        <Button variant="outlined" onClick={() => navigate('/register')}>
          Join as a Doctor
        </Button>
      </Box>

      {/* Search and Filters */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Grid container spacing={2} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 3 }}>
            <TextField
              fullWidth
              label="Search by name or specialty"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Dr. Krishna..."
            />
          </Grid>
          <Grid size={{ xs: 12, md: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Specialization</InputLabel>
              <Select
                value={specialization}
                label="Specialization"
                onChange={(e) => setSpecialization(e.target.value)}
              >
                <MenuItem value="">All</MenuItem>
                {SPECIALIZATIONS.map((spec) => (
                  <MenuItem key={spec} value={spec}>
                    {spec}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 2 }}>
            <TextField
              fullWidth
              label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Mumbai"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Mode</InputLabel>
              <Select
                value={consultationMode}
                label="Mode"
                onChange={(e) => setConsultationMode(e.target.value)}
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="video">Video</MenuItem>
                <MenuItem value="in-person">In-Person</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 1.5 }}>
            <FormControl fullWidth>
              <InputLabel>Rating</InputLabel>
              <Select
                value={minRating}
                label="Rating"
                onChange={(e) => setMinRating(Number(e.target.value))}
              >
                <MenuItem value={0}>All</MenuItem>
                <MenuItem value={3}>3+ ★</MenuItem>
                <MenuItem value={4}>4+ ★</MenuItem>
                <MenuItem value={4.5}>4.5+ ★</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 1.5 }}>
            <Button
              fullWidth
              variant="contained"
              startIcon={<Search />}
              onClick={handleSearch}
              sx={{ height: 56 }}
            >
              Search
            </Button>
          </Grid>
        </Grid>
        <Box sx={{ mt: 2 }}>
          <Button size="small" onClick={handleReset}>
            Reset Filters
          </Button>
        </Box>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Doctor Cards */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : doctors.length === 0 ? (
        <Paper sx={{ p: 8, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No doctors found matching your criteria
          </Typography>
          <Button variant="outlined" onClick={handleReset} sx={{ mt: 1 }}>
            Show All Doctors
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {doctors.map((doctor) => {
            const doctorName = doctor.userId?.name || 'Doctor';
            const specs = doctor.specializations?.length
              ? doctor.specializations.join(', ')
              : 'General Physician';
            const modes = doctor.consultationMode?.length
              ? doctor.consultationMode
              : ['video', 'in-person'];
            const ratingAvg = doctor.rating?.average ?? 0;
            const ratingCount = doctor.rating?.count ?? 0;

            return (
              <Grid size={{ xs: 12, md: 6 }} key={doctor._id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    '&:hover': {
                      boxShadow: 6,
                      cursor: 'pointer'
                    }
                  }}
                  onClick={() => handleDoctorClick(doctor._id)}
                >
                  <CardContent sx={{ flex: 1 }}>
                    <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                      <Avatar
                        src={doctor.userId?.avatar}
                        sx={{ width: 72, height: 72, bgcolor: 'primary.main', fontSize: 28 }}
                      >
                        {doctorName[0]?.toUpperCase() || 'D'}
                      </Avatar>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="h6">Dr. {doctorName}</Typography>
                        <Typography variant="body2" color="primary" gutterBottom>
                          {specs}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Rating value={ratingAvg} precision={0.5} readOnly size="small" />
                          <Typography variant="caption" color="text.secondary">
                            ({ratingCount} {ratingCount === 1 ? 'review' : 'reviews'})
                          </Typography>
                        </Box>
                      </Box>
                    </Box>

                    {doctor.bio && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }} noWrap>
                        {doctor.bio}
                      </Typography>
                    )}

                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                      <Chip
                        icon={<Person />}
                        label={`${doctor.experience || 0}+ yrs exp`}
                        size="small"
                        variant="outlined"
                      />
                      {modes.map((mode) => (
                        <Chip
                          key={mode}
                          icon={mode === 'video' ? <VideoCall /> : <LocationOn />}
                          label={mode}
                          size="small"
                          color="primary"
                          variant="outlined"
                          sx={{ textTransform: 'capitalize' }}
                        />
                      ))}
                    </Box>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <LocationOn fontSize="small" color="action" />
                        <Typography variant="body2" color="text.secondary">
                          {[doctor.city, doctor.state].filter(Boolean).join(', ') || 'Online'}
                        </Typography>
                      </Box>
                      <Typography variant="h6" color="primary">
                        ₹{doctor.consultationFee}
                      </Typography>
                    </Box>
                  </CardContent>
                  <CardActions sx={{ p: 2, pt: 0, gap: 1 }}>
                    <Button
                      fullWidth
                      variant="outlined"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDoctorClick(doctor._id);
                      }}
                    >
                      View Profile
                    </Button>
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/patient/book-appointment/${doctor._id}`);
                      }}
                    >
                      Book Appointment
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
    </Container>
  );
};

export default DoctorSearch;
