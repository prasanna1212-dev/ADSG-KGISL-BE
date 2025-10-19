const express = require('express');
const router = express.Router();
const User = require("../models/User")



// Route to get approved users
router.get('/approved-users', async (req, res) => {
  try {
    const users = await User.find({ isApproved: true }); // Replace with actual DB query
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Error fetching approved users" });
  }
});

// Route to deactivate user
router.post('/remove-permission', async (req, res) => {
  const { username } = req.body;
  try {
    const result = await User.findOneAndUpdate({ domainJoinUPN: username  }, { isApproved: false }); // Replace with actual DB query
    res.json({ message: `${username} has been deactivated successfully` });
  } catch (error) {
    res.status(500).json({ message: "Error deactivating user" });
  }
});

module.exports = router;
