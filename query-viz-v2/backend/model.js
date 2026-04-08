const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);

const SchemaHistorySchema = new mongoose.Schema({
  sqlInput: { type: String, required: true },
  parsedSchema: { type: Object, required: true },
  createdAt: { type: Date, default: Date.now }
});

const SchemaHistory = mongoose.model('SchemaHistory', SchemaHistorySchema);

module.exports = { User, SchemaHistory };