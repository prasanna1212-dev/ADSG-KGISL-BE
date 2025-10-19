const mongoose = require('mongoose');

const domainSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },
});

const Domains = mongoose.model("domain", domainSchema)

module.exports = Domains;