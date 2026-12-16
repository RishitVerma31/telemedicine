import React, { useState, useEffect } from 'react';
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
  CircularProgress,
  Alert,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  List,
  ListItem,
  ListItemText,
  Divider
} from '@mui/material';
import {
  Description,
  Download,
  Add,
  LocalHospital,
  Medication,
  Visibility,
  CloudUpload,
  Delete
} from '@mui/icons-material';
import dayjs from 'dayjs';
import api from '../../services/api';

interface HealthRecordItem {
  _id: string;
  type: string;
  title: string;
  description?: string;
  uploadedBy?: {
    name: string;
  };
  fileUrl?: string;
  fileName?: string;
  createdAt: string;
}

interface PrescriptionItem {
  _id: string;
  doctorId?: {
    userId?: {
      name: string;
    };
    specializations?: string[];
  };
  medicines: Array<{
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
  }>;
  diagnosis: string;
  advice?: string;
  createdAt: string;
}

const BACKEND_ORIGIN =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/api$/, '') : 'http://localhost:5001');

const HealthRecords: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [records, setRecords] = useState<HealthRecordItem[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [recordTitle, setRecordTitle] = useState('');
  const [recordType, setRecordType] = useState('lab_report');
  const [recordDescription, setRecordDescription] = useState('');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState<PrescriptionItem | null>(null);

  useEffect(() => {
    fetchData();
  }, [tabValue]);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (tabValue === 0) {
        const response = await api.get('/prescriptions/my-prescriptions');
        setPrescriptions(response.data.data || []);
      } else {
        const response = await api.get('/health-records');
        setRecords(response.data.data || []);
      }
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const handleUploadRecord = async () => {
    if (!selectedFile || !recordTitle.trim()) {
      setError('Please provide title and file');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('recordType', recordType);
      formData.append('title', recordTitle.trim());
      formData.append('description', recordDescription);

      await api.post('/health-records', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setUploadDialogOpen(false);
      setSelectedFile(null);
      setRecordTitle('');
      setRecordDescription('');
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to upload record');
    }
  };

  const handleDeleteRecord = async (recordId: string) => {
    try {
      await api.delete(`/health-records/${recordId}`);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete record');
    }
  };

  const handleDownloadPrescription = async (prescriptionId: string) => {
    try {
      const response = await api.get(`/prescriptions/${prescriptionId}/download`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `prescription-${prescriptionId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setError('Failed to download prescription');
    }
  };

  const resolveFileUrl = (url?: string) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `${BACKEND_ORIGIN}${url}`;
  };

  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          Health Records
        </Typography>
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
          <Tab icon={<Medication />} label="Prescriptions" />
          <Tab icon={<Description />} label="Medical Records" />
        </Tabs>
      </Paper>

      {tabValue === 1 && (
        <Box sx={{ mb: 3 }}>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setUploadDialogOpen(true)}
          >
            Upload Record
          </Button>
        </Box>
      )}

      {/* Prescriptions Tab */}
      {tabValue === 0 && (
        <Grid container spacing={3}>
          {prescriptions.length === 0 ? (
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="h6" color="text.secondary">
                  No prescriptions found
                </Typography>
              </Paper>
            </Grid>
          ) : (
            prescriptions.map((prescription) => (
              <Grid size={{ xs: 12, md: 6 }} key={prescription._id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                      <Box>
                        <Typography variant="h6">
                          Dr. {prescription.doctorId?.userId?.name || 'Doctor'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {prescription.doctorId?.specializations?.join(', ') || 'General Physician'}
                        </Typography>
                      </Box>
                      <Chip
                        label={dayjs(prescription.createdAt).format('MMM D, YYYY')}
                        size="small"
                      />
                    </Box>

                    <Typography variant="subtitle1" gutterBottom>
                      <strong>Diagnosis:</strong> {prescription.diagnosis}
                    </Typography>

                    <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
                      Medicines:
                    </Typography>
                    <List dense>
                      {(prescription.medicines || []).map((med, index) => (
                        <ListItem key={index}>
                          <ListItemText
                            primary={med.name}
                            secondary={`${med.dosage} - ${med.frequency} for ${med.duration}`}
                          />
                        </ListItem>
                      ))}
                    </List>

                    {prescription.advice && (
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="body2" color="text.secondary">
                          <strong>Advice:</strong> {prescription.advice}
                        </Typography>
                      </Box>
                    )}

                    <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                      <Button
                        size="small"
                        startIcon={<Visibility />}
                        onClick={() => {
                          setSelectedPrescription(prescription);
                          setViewDialogOpen(true);
                        }}
                      >
                        View Details
                      </Button>
                      <Button
                        size="small"
                        startIcon={<Download />}
                        onClick={() => handleDownloadPrescription(prescription._id)}
                      >
                        Download PDF
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))
          )}
        </Grid>
      )}

      {/* Medical Records Tab */}
      {tabValue === 1 && (
        <Grid container spacing={3}>
          {records.length === 0 ? (
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="h6" color="text.secondary">
                  No medical records found
                </Typography>
              </Paper>
            </Grid>
          ) : (
            records.map((record) => (
              <Grid size={{ xs: 12, md: 6 }} key={record._id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LocalHospital color="primary" />
                        <Typography variant="h6">{record.title}</Typography>
                      </Box>
                      <Chip
                        label={(record.type || 'other').replace('_', ' ')}
                        size="small"
                        sx={{ textTransform: 'capitalize' }}
                      />
                    </Box>

                    {record.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {record.description}
                      </Typography>
                    )}

                    <Divider sx={{ my: 1 }} />

                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      Uploaded by: {record.uploadedBy?.name || 'You'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      Date: {dayjs(record.createdAt).format('MMM D, YYYY')}
                    </Typography>

                    <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                      {record.fileUrl && (
                        <Button
                          size="small"
                          startIcon={<Download />}
                          href={resolveFileUrl(record.fileUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View / Download
                        </Button>
                      )}
                      <Button
                        size="small"
                        color="error"
                        startIcon={<Delete />}
                        onClick={() => handleDeleteRecord(record._id)}
                      >
                        Delete
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))
          )}
        </Grid>
      )}

      {/* Upload Record Dialog */}
      <Dialog
        open={uploadDialogOpen}
        onClose={() => setUploadDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Upload Medical Record</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Title"
            value={recordTitle}
            onChange={(e) => setRecordTitle(e.target.value)}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            select
            label="Record Type"
            value={recordType}
            onChange={(e) => setRecordType(e.target.value)}
            margin="normal"
          >
            <MenuItem value="lab_report">Lab Report</MenuItem>
            <MenuItem value="imaging">Imaging (X-Ray, MRI, CT)</MenuItem>
            <MenuItem value="prescription">Prescription</MenuItem>
            <MenuItem value="discharge_summary">Discharge Summary</MenuItem>
            <MenuItem value="medical_certificate">Medical Certificate</MenuItem>
            <MenuItem value="other">Other</MenuItem>
          </TextField>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Description"
            value={recordDescription}
            onChange={(e) => setRecordDescription(e.target.value)}
            margin="normal"
          />
          <Button
            variant="outlined"
            component="label"
            startIcon={<CloudUpload />}
            sx={{ mt: 2 }}
            fullWidth
          >
            {selectedFile ? selectedFile.name : 'Choose File'}
            <input type="file" hidden onChange={handleFileChange} accept=".pdf,.jpg,.jpeg,.png" />
          </Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleUploadRecord}
            variant="contained"
            disabled={!selectedFile || !recordTitle.trim()}
          >
            Upload
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Prescription Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Prescription Details</DialogTitle>
        <DialogContent>
          {selectedPrescription && (
            <Box>
              <Typography variant="h6" gutterBottom>
                Dr. {selectedPrescription.doctorId?.userId?.name || 'Doctor'}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                {selectedPrescription.doctorId?.specializations?.join(', ') || 'General Physician'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                Date: {dayjs(selectedPrescription.createdAt).format('MMMM D, YYYY')}
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Typography variant="subtitle1" gutterBottom>
                <strong>Diagnosis:</strong> {selectedPrescription.diagnosis}
              </Typography>

              <Typography variant="h6" sx={{ mt: 3, mb: 2 }}>
                Medicines
              </Typography>
              {(selectedPrescription.medicines || []).map((med, index) => (
                <Card key={index} sx={{ mb: 2 }}>
                  <CardContent>
                    <Typography variant="subtitle1">{med.name}</Typography>
                    <Typography variant="body2">Dosage: {med.dosage}</Typography>
                    <Typography variant="body2">Frequency: {med.frequency}</Typography>
                    <Typography variant="body2">Duration: {med.duration}</Typography>
                  </CardContent>
                </Card>
              ))}

              {selectedPrescription.advice && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    <strong>Advice:</strong>
                  </Typography>
                  <Typography variant="body2">{selectedPrescription.advice}</Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
          {selectedPrescription && (
            <Button
              variant="contained"
              startIcon={<Download />}
              onClick={() => handleDownloadPrescription(selectedPrescription._id)}
            >
              Download PDF
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default HealthRecords;
