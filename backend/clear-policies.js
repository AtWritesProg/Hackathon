/**
 * Quick script to clear all policies from the database
 * Run this to test fresh uploads
 */
require('dotenv').config();
const mongoose = require('mongoose');

const PolicyDocument = require('./src/models/PolicyDocument');
const AnalysisResult = require('./src/models/AnalysisResult');

async function clearPolicies() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Delete all policies and analyses
    const policiesDeleted = await PolicyDocument.deleteMany({});
    const analysesDeleted = await AnalysisResult.deleteMany({});

    console.log(`🗑️  Deleted ${policiesDeleted.deletedCount} policies`);
    console.log(`🗑️  Deleted ${analysesDeleted.deletedCount} analyses`);

    await mongoose.connection.close();
    console.log('✅ Done');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

clearPolicies();
