const express = require('express');
const router = express.Router();
const FAQ = require('../models/FAQ'); 

// POST /api/faq
router.post("/addinfo-faq", async (req, res) => {
    try {
      const faq = new FAQ(req.body);
      await faq.save();
      res.status(201).json({ message: "FAQ saved successfully", faq });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/faq?query=ad self service portal
  router.get("/getinfo-faq", async (req, res) => {
    const { query } = req.query;
    const faqs = await FAQ.find();
    
    const lowerQuery = query.toLowerCase();
  
    for (let faq of faqs) {
      if (faq.questionPatterns.some(pattern => lowerQuery.includes(pattern.toLowerCase()))) {
        return res.json({ answer: faq.answer });
      }
    }
    
    res.json({ answer: "I'm sorry, I don't have information on that topic yet." });
  });
  
// This route retrieves all FAQs to populate the list view in the frontend.
router.get("/faqs", async (req, res) => {
    try {
        const faqs = await FAQ.find();
        res.json(faqs);
    } catch (err) {
        console.error("Error fetching FAQs:", err);
        res.status(500).json({ message: "Failed to retrieve FAQs from the database." });
    }
});
 
module.exports = router;
  