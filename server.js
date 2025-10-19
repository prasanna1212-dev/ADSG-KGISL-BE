const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dns = require("dns");
const bodyParser = require("body-parser");
require("dotenv").config();
const AdRoutes = require("./routes/AdUsers");
const OtpRoutes = require("./routes/OtpVerify");
const authRoutes = require("./routes/auth");
const approvalRoutes = require("./routes/approval");
const reportRoutes = require("./routes/reports")
const approvedRoutes = require("./routes/approved");
const faqroutes = require("./routes/faq");
const ldap = require("ldapjs");

const corsOptions = {
  origin: ["http://172.30.6.12:3012"], // Restrict to your frontend domain
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
};
 
const app = express();
app.use(cors(corsOptions));
app.use(express.json());
app.use(bodyParser.json());

const config1 = {
  url: "ldap://DC01.kggroup.com",
  baseDN: "dc=kggroup,dc=com",
  username: "dev-ldap@kggroup.com",
  password: `CoxatLb2S6gN#i`,
  bindDN: "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com",
};

const config2 = {
  url: "ldap://kgn-dc01",
  baseDN: "dc=kgnext,dc=in",
  username: "appsupport@kgnext.in",
  password: `P@ssw0rd`,
  bindDN: "CN=appsupport,OU=Service Account,DC=kgnext,DC=in",
};


mongoose
    .connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log("Connected to MongoDB"))
    .catch((err) => console.error("Failed to connect to MongoDB:", err));
 

app.use("/api/AD",AdRoutes);
app.use("/api/OTP",OtpRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/approval", approvalRoutes);
app.use("/api/approved", approvedRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/chatbot", faqroutes);


// Network status endpoint
app.get("/api/network-status", (req, res) => {
    dns.lookup("google.com", (err) => {
      if (err && err.code === "ENOTFOUND") {
        return res.status(503).json({ message: "Network connection lost" });
      }
      res.json({ message: "Network is up and running" });
    });
  });

  app.get('/api/domains/:adname', (req, res) => {
    const { adname } = req.params;
    let client;
    let baseDN, bindDN, bindPassword;
   
    // Determine which LDAP configuration to use based on the AD name
    if (adname === "DC01.kggroup.com") {
      client = ldap.createClient({ url: config1.url, reconnect: true });
      baseDN = config1.baseDN;
      bindDN = config1.bindDN;
      bindPassword = config1.password;
    } else {
      return res.status(400).json({ error: 'Invalid AD name specified' });
    }
   
    // Bind (authenticate) the client
    client.bind(bindDN, bindPassword, (err) => {
      if (err) {
        console.error('Failed to bind to LDAP:', err);
        return res.status(500).json({ error: 'Failed to bind to LDAP', details: err });
      }
   
      console.log('Successfully bound to LDAP');
   
      // Search for domains in AD
      const opts = {
        filter: '(objectClass=domainDNS)',  // You can adjust the filter to match your search
        scope: 'sub',  // Search the entire directory
        attributes: ['dc', 'name', 'distinguishedName'],  // You can adjust the attributes based on what you need
      };
   
      client.search(baseDN, opts, (err, searchRes) => {
        if (err) {
          console.error('Search failed:', err);
          return res.status(500).json({ error: 'Search failed', details: err });
        }
   
        const domains = [];
       
        searchRes.on('searchEntry', (entry) => {
          const domainInfo = {};
   
          // Collect domain information from the entry's attributes
          entry.attributes.forEach((attribute) => {
            domainInfo[attribute.type] = attribute.values.join(', ');
          });
   
          domains.push(domainInfo);
        });
   
        searchRes.on('error', (err) => {
          console.error('Search error:', err);
          res.status(500).json({ error: 'Search error', details: err });
        });
   
        searchRes.on('end', (result) => {
          console.log('Search completed:', result.status);
          client.unbind();  // Unbind from the server after the search is complete
          res.json(domains);  // Send the domains as JSON response
        });
      });
    });
  });


  
app.get("/api/ad-config", (req, res) => {
  const adConfigs = []
  adConfigs.push(config1);adConfigs.push(config2)
  res.status(200).json({adConfigs});
});


const CryptoJS = require('crypto-js');
const encryptUrl = (url) => {
  const encrypted = CryptoJS.AES.encrypt(url, 'your-secret-key').toString();
  return encodeURIComponent(encrypted);  // Encode to make it URL-safe
};
 
app.get('/api/encrypt-url', (req, res) => {
  const urlToEncrypt = req.query.url;
  const encryptedUrl = encryptUrl(urlToEncrypt);
  res.json({ encryptedUrl });
});

// Start the server
const port = process.env.PORT || 5012;
 
app.listen(port, () => {
    console.log(`Server running at http://172.30.6.12:${port}`);
});
 