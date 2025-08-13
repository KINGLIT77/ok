// backend/src/routes/clearance.js

const express = require('express');
const { Clearance, Student, Department, User } = require('../models');
const authMiddleware = require('../middleware/auth');
const generateReceipt = require('../services/receiptService');

const router = express.Router();

// Get all clearances (for staff and admin)
router.get('/', authMiddleware, async (req, res) => {
  try {
    // Check if user is staff or admin
    if (req.user.role !== 'staff' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Staff or admin role required.' });
    }

    // Get all clearances
    const clearances = await Clearance.findAll({
      include: [
        {
          model: Student,
          include: [
            {
              model: User,
              attributes: { exclude: ['password'] }
            }
          ]
        },
        {
          model: Department
        },
        {
          model: User,
          as: 'Clearer',
          attributes: { exclude: ['password'] }
        }
      ]
    });

    res.status(200).json(clearances);
  } catch (error) {
    console.error('Get all clearances error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new clearance request (student only)
router.post('/', authMiddleware, async (req, res) => {
  try {
    // Check if user is a student
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Access denied. Student role required.' });
    }

    // Get student record
    const student = await Student.findOne({ where: { userId: req.user.id } });
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const { departmentId, documentsSubmitted } = req.body;

    // Check if clearance request already exists for this student and department
    const existingClearance = await Clearance.findOne({
      where: {
        studentId: student.id,
        departmentId
      }
    });

    if (existingClearance) {
      return res.status(400).json({ message: 'Clearance request already exists for this department' });
    }

    // Create new clearance request
    const clearance = await Clearance.create({
      studentId: student.id,
      departmentId,
      documentsSubmitted: documentsSubmitted || []
    });

    // Get created clearance with details
    const createdClearance = await Clearance.findByPk(clearance.id, {
      include: [
        {
          model: Student,
          include: [
            {
              model: User,
              attributes: { exclude: ['password'] }
            }
          ]
        },
        {
          model: Department
        }
      ]
    });

    res.status(201).json({
      message: 'Clearance request submitted successfully',
      clearance: createdClearance
    });
  } catch (error) {
    console.error('Create clearance request error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Generate clearance receipt (student only)
router.get('/:id/receipt', authMiddleware, async (req, res) => {
  try {
    // Check if user is a student
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Access denied. Student role required.' });
    }

    const { id } = req.params;

    // Get clearance by ID
    const clearance = await Clearance.findByPk(id, {
      include: [
        {
          model: Student,
          include: [
            {
              model: User,
              attributes: { exclude: ['password'] }
            }
          ]
        },
        {
          model: Department
        },
        {
          model: User,
          as: 'Clearer',
          attributes: { exclude: ['password'] }
        }
      ]
    });

    if (!clearance) {
      return res.status(404).json({ message: 'Clearance not found' });
    }

    // Check if user is authorized to view this clearance
    if (clearance.Student.userId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if clearance is approved
    if (clearance.status !== 'approved') {
      return res.status(400).json({ message: 'Clearance must be approved to generate receipt' });
    }

    // Generate PDF receipt
    const pdfBuffer = await generateReceipt(clearance);

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=clearance-receipt-${id}.pdf`);

    // Send PDF
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Generate receipt error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;