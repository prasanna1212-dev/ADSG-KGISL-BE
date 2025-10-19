const mongoose = require('mongoose');

const selectedDomainsSchema = new mongoose.Schema({
    domains: { type: [String], default: [] },
});

const SelectedDomains = mongoose.model("selecteddomain", selectedDomainsSchema)

module.exports = SelectedDomains;