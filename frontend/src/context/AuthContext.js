// frontend/src/context/AuthContext.js

import React, { createContext, useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [studentDetails, setStudentDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // Set token in axios defaults
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      // Get current user
      api.get('/api/auth/me')
        .then(response => {
          setUser(response.data.user);
          setStudentDetails(response.data.studentDetails);
        })
        .catch(error => {
          console.error('Failed to get current user:', error);
          localStorage.removeItem('token');
          delete api.defaults.headers.common['Authorization'];
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (username, password) => {
    try {
      const response = await api.post('/api/auth/login', { username, password });
      const { token, user } = response.data;
      
      // Save token to localStorage
      localStorage.setItem('token', token);
      
      // Set token in axios defaults
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      // Get student details if user is a student
      if (user.role === 'student') {
        const studentResponse = await api.get('/api/auth/me');
        setStudentDetails(studentResponse.data.studentDetails);
      }
      
      setUser(user);
      
      // Redirect based on role
      if (user.role === 'student') {
        navigate('/clearance-status');
      } else {
        navigate('/students');
      }
      
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const logout = () => {
    // Remove token from localStorage
    localStorage.removeItem('token');
    
    // Remove token from axios defaults
    delete api.defaults.headers.common['Authorization'];
    
    // Reset state
    setUser(null);
    setStudentDetails(null);
    
    // Redirect to login page
    navigate('/login');
  };

  const value = {
    user,
    studentDetails,
    loading,
    login,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};