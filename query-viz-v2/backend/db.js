const mongoose = require('mongoose');

const MONGO_URI = 'mongodb://localhost:27017/queryviz';

const connectDB = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('MongoDB connected successfully');
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    console.log('Running without database (history feature disabled)');
  }
};

module.exports = connectDB;