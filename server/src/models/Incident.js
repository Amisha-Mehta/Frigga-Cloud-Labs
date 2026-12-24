import mongoose from 'mongoose';

export const incidentFields = {
  title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 4, maxlength: 100 },
  service: { type: String, required: [true, 'Service is required'], trim: true, maxlength: 80 },
  severity: { type: String, enum: ['Critical', 'High', 'Medium', 'Low'], default: 'Medium' },
  status: { type: String, enum: ['Investigating', 'Identified', 'Monitoring', 'Resolved'], default: 'Investigating' },
  owner: { type: String, required: [true, 'Incident owner is required'], trim: true, maxlength: 60 },
  summary: { type: String, required: [true, 'Summary is required'], trim: true, minlength: 10, maxlength: 1000 },
  updates: [{ message: { type: String, required: true, trim: true, maxlength: 500 }, at: { type: Date, default: Date.now } }]
};

const incidentSchema = new mongoose.Schema(incidentFields, { timestamps: true, versionKey: false });
incidentSchema.index({ status: 1, severity: 1, updatedAt: -1 });
export default mongoose.model('Incident', incidentSchema);
