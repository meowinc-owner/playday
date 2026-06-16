const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JSON_FILE_PATH = path.join(__dirname, 'chat.json');

// Middleware 
// CORS is critical here so your GitHub Pages site is allowed to talk to this server
app.use(cors());
app.use(express.json());

// 1. MongoDB Atlas Connection
const mongoURI = process.env.MONGODB_URI || "mongodb+srv://cmpootoobe_db_user:ehyTeieyHbZkhimM@clusterfahh.upitppq.mongodb.net/chat_database?retryWrites=true&w=majority&appName=ClusterFAHH";

mongoose.connect(mongoURI)
  .then(() => console.log('Connected to MongoDB Atlas successfully!'))
  .catch(err => console.error('MongoDB Atlas connection error:', err));

// 2. Mongoose Schema & Model
const messageSchema = new mongoose.Schema({
  username: { type: String, required: true },
  text: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
});

const Message = mongoose.model('Message', messageSchema);

// Helper function to sync cloud data down to the chat.json file
async function syncToJSON() {
  try {
    const allMessages = await Message.find().sort({ timestamp: 1 });
    fs.writeFileSync(JSON_FILE_PATH, JSON.stringify(allMessages, null, 2));
  } catch (err) {
    console.error('Error syncing to JSON file:', err);
  }
}

// 3. API Routes

// GET: Fetch all chat messages
app.get('/api/messages', async (req, res) => {
  try {
    const messages = await Message.find().sort({ timestamp: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// POST: Save a new message and trigger JSON sync
app.post('/api/messages', async (req, res) => {
  try {
    const { username, text } = req.body;
    if (!username || !text) {
      return res.status(400).json({ error: 'Username and text are required' });
    }

    const newMessage = new Message({ username, text });
    await newMessage.save();
    
    // Sync to file system
    await syncToJSON();

    res.status(201).json(newMessage);
  } catch (err) {
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  if (!fs.existsSync(JSON_FILE_PATH)) {
    fs.writeFileSync(JSON_FILE_PATH, JSON.stringify([], null, 2));
  }
});
