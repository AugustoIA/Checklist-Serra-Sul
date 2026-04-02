const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: '.env.local' });

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('GEMINI_API_KEY not found in .env.local');
    return;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    console.log('Testing gemini-1.5-flash...');
    // We can't easily list models with the standard SDK without an authenticated client,
    // but we can try a simple generation.
    const result = await model.generateContent('hi');
    console.log('gemini-1.5-flash is WORKING');
  } catch (e) {
    console.error('gemini-1.5-flash FAILED:', e.message);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });
    console.log('Testing gemini-1.5-pro...');
    const result = await model.generateContent('hi');
    console.log('gemini-1.5-pro is WORKING');
  } catch (e) {
    console.error('gemini-1.5-pro FAILED:', e.message);
  }
}

listModels();
