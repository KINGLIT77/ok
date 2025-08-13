// backend/src/models/Student.js

const { DataTypes } = require('sequelize');
const sequelize = require('../utils/database');

const Student = sequelize.define('Student', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  studentId: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  departmentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'departments',
      key: 'id'
    }
  },
  program: {
    type: DataTypes.STRING,
    allowNull: false
  },
  yearOfStudy: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  expectedGraduationYear: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  hasOutstandingFees: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  hasLibraryDues: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  hasReturnedUniversityProperty: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  clearanceStatus: {
    type: DataTypes.ENUM('not_started', 'in_progress', 'completed', 'rejected'),
    defaultValue: 'not_started'
  }
}, {
  timestamps: true,
  tableName: 'students'
});

module.exports = Student;