// frontend/src/pages/ClearanceStatusPage.js

import React, { useState, useEffect } from 'react';
import { 
  Grid, 
  Card, 
  CardContent, 
  Typography, 
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Chip
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const ClearanceStatusPage = () => {
  const { user, studentDetails } = useAuth();
  const [clearances, setClearances] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [documents, setDocuments] = useState(['']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [clearancesRes, departmentsRes] = await Promise.all([
          api.get('/api/students/clearance-status'),
          api.get('/api/departments')
        ]);
        
        setClearances(clearancesRes.data.clearances);
        setDepartments(departmentsRes.data);
      } catch (error) {
        console.error('Failed to fetch data:', error);
        setError('Failed to load clearance status. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleOpenDialog = () => {
    setOpenDialog(true);
    setSelectedDepartment('');
    setDocuments(['']);
    setError('');
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
  };

  const handleAddDocument = () => {
    setDocuments([...documents, '']);
  };

  const handleDocumentChange = (index, value) => {
    const newDocuments = [...documents];
    newDocuments[index] = value;
    setDocuments(newDocuments);
  };

  const handleRemoveDocument = (index) => {
    if (documents.length > 1) {
      const newDocuments = [...documents];
      newDocuments.splice(index, 1);
      setDocuments(newDocuments);
    }
  };

  const handleSubmitClearance = async () => {
    if (!selectedDepartment) {
      setError('Please select a department');
      return;
    }

    setSubmitting(true);
    setError('');
    
    try {
      // Filter out empty documents
      const documentsToSubmit = documents.filter(doc => doc.trim() !== '');
      
      await api.post('/api/clearance', {
        departmentId: selectedDepartment,
        documentsSubmitted: documentsToSubmit
      });
      
      // Refresh clearances
      const response = await api.get('/api/students/clearance-status');
      setClearances(response.data.clearances);
      
      setSuccess('Clearance request submitted successfully');
      handleCloseDialog();
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Failed to submit clearance:', error);
      setError(error.response?.data?.message || 'Failed to submit clearance request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadReceipt = async (clearanceId) => {
    try {
      const response = await api.get(`/api/clearance/${clearanceId}/receipt`, {
        responseType: 'blob'
      });
      
      // Create a blob from the response data
      const blob = new Blob([response.data], { type: 'application/pdf' });
      
      // Create a URL for the blob
      const url = window.URL.createObjectURL(blob);
      
      // Create a temporary link to download the file
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `clearance-receipt-${clearanceId}.pdf`);
      
      // Append the link to the body
      document.body.appendChild(link);
      
      // Click the link to trigger the download
      link.click();
      
      // Clean up
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download receipt:', error);
      setError('Failed to download receipt');
    }
  };

  const getDepartmentClearanceStatus = (departmentId) => {
    const clearance = clearances.find(c => c.departmentId === departmentId);
    return clearance ? clearance.status : 'not_started';
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          Clearance Status
        </Typography>
        <Button 
          variant="contained" 
          color="primary"
          onClick={handleOpenDialog}
          disabled={studentDetails?.clearanceStatus === 'completed'}
        >
          Request Clearance
        </Button>
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {success && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {success}
        </Alert>
      )}
      
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Overall Clearance Status
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <Typography variant="body1">
              <strong>Status:</strong> 
            </Typography>
            <Box 
              sx={{ 
                ml: 1, 
                px: 1, 
                py: 0.5, 
                borderRadius: 1,
                backgroundColor: 
                  studentDetails?.clearanceStatus === 'completed' ? 'success.light' :
                  studentDetails?.clearanceStatus === 'in_progress' ? 'warning.light' :
                  studentDetails?.clearanceStatus === 'rejected' ? 'error.light' : 'grey.300',
                color: 
                  studentDetails?.clearanceStatus === 'completed' ? 'success.dark' :
                  studentDetails?.clearanceStatus === 'in_progress' ? 'warning.dark' :
                  studentDetails?.clearanceStatus === 'rejected' ? 'error.dark' : 'grey.700',
              }}
            >
              {studentDetails?.clearanceStatus === 'completed' ? 'Completed' :
               studentDetails?.clearanceStatus === 'in_progress' ? 'In Progress' :
               studentDetails?.clearanceStatus === 'rejected' ? 'Rejected' : 'Not Started'}
            </Box>
          </Box>
          
          <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
            Department Clearance Status
          </Typography>
          <Grid container spacing={2}>
            {departments.map((department) => {
              const status = getDepartmentClearanceStatus(department.id);
              const clearance = clearances.find(c => c.departmentId === department.id);
              
              return (
                <Grid item xs={12} sm={6} md={4} key={department.id}>
                  <Card 
                    sx={{ 
                      backgroundColor: 
                        status === 'approved' ? 'success.light' :
                        status === 'rejected' ? 'error.light' :
                        status === 'pending' ? 'warning.light' : 'grey.100',
                      height: '100%',
                    }}
                  >
                    <CardContent>
                      <Typography variant="subtitle1" gutterBottom>
                        {department.name}
                      </Typography>
                      
                      <Box sx={{ mb: 2 }}>
                        <Chip 
                          label={
                            status === 'approved' ? 'Approved' :
                            status === 'rejected' ? 'Rejected' :
                            status === 'pending' ? 'Pending' : 'Not Started'
                          }
                          color={
                            status === 'approved' ? 'success' :
                            status === 'rejected' ? 'error' :
                            status === 'pending' ? 'warning' : 'default'
                          }
                        />
                      </Box>
                      
                      {clearance && (
                        <Box>
                          {clearance.clearanceDate && (
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              Cleared on: {new Date(clearance.clearanceDate).toLocaleDateString()}
                            </Typography>
                          )}
                          
                          {clearance.comments && (
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              Comments: {clearance.comments}
                            </Typography>
                          )}
                          
                          {clearance.status === 'approved' && (
                            <Button 
                              variant="outlined" 
                              size="small"
                              onClick={() => handleDownloadReceipt(clearance.id)}
                            >
                              Download Receipt
                            </Button>
                          )}
                        </Box>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </CardContent>
      </Card>
      
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>Request Clearance</DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal">
            <InputLabel id="department-label">Department</InputLabel>
            <Select
              labelId="department-label"
              value={selectedDepartment}
              label="Department"
              onChange={(e) => setSelectedDepartment(e.target.value)}
            >
              {departments
                .filter(dept => getDepartmentClearanceStatus(dept.id) === 'not_started')
                .map((department) => (
                <MenuItem key={department.id} value={department.id}>
                  {department.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <Typography variant="subtitle1" gutterBottom sx={{ mt: 2 }}>
            Submitted Documents
          </Typography>
          
          {documents.map((document, index) => (
            <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <TextField
                fullWidth
                label={`Document ${index + 1}`}
                value={document}
                onChange={(e) => handleDocumentChange(index, e.target.value)}
              />
              <Button 
                color="error" 
                onClick={() => handleRemoveDocument(index)}
                disabled={documents.length === 1}
              >
                Remove
              </Button>
            </Box>
          ))}
          
          <Button 
            variant="outlined" 
            onClick={handleAddDocument}
            sx={{ mt: 1 }}
          >
            Add Document
          </Button>
          
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button 
            onClick={handleSubmitClearance} 
            variant="contained"
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit Request'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ClearanceStatusPage;