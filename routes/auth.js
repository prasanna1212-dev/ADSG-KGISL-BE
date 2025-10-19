// // routes/auth.js
// const express = require("express");
// const bcrypt = require("bcrypt");
// const axios = require("axios");
// const User = require("../models/User");
// require("dotenv").config();
// const ldap = require("ldapjs");
// const jwt = require('jsonwebtoken');
// const router = express.Router();
// const nodemailer = require("nodemailer");
// const ActiveDirectory = require("activedirectory2");

// const config = {
//     url: "ldap://DC01.kggroup.com",
//     baseDN: "dc=kggroup,dc=com",
//     username: "dev-ldap@kggroup.com",
//     password: `CoxatLb2S6gN#i`,
//     bindDN: "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com",
//   };
// // Temporary storage for unverified users
// let unverifiedUsers = {};

// // Helper function to generate OTP
// function generateOtp() {
//   return Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
// }

// require("dotenv").config()


// const transporter = nodemailer.createTransport({
//     service: process.env.EMAIL_SERVICE,
//     auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASS,
//     },
// });

// const sendMail = (to, subject, text) => {
//     return new Promise((resolve, reject) => {
//       const mailOptions = {
//         from: "kgnextsde@gmail.com",
//         to,
//         subject,
//         text,
//       };
  
//       transporter.sendMail(mailOptions, (error, info) => {
//         if (error) {
//           console.error("Error sending email:", error);
//           reject(error);
//         } else {
//           console.log("Email sent:", info.response);
//           resolve(info);
//         }
//       });
//     });
//   };

//   const otpService = {}; 

// const createLdapClient = () => {
//     return ldap.createClient({
//       url: 'ldap://DC01.kggroup.com:389',
//       reconnect: true,
//       followReferral: false
//     });
//   };
  
//   // Search for a user by UPN and retrieve their CN
//   const fetchCNByUPN = (upn,client, bindDN, bindPassword) => {
//     return new Promise((resolve, reject) => {
//       // LDAP search filter to find the user by their UPN
//       const searchOptions = {
//         filter: `(userPrincipalName=${upn})`,  // Filter by userPrincipalName (UPN)
//         scope: "sub",                         // Search within subtrees
//         attributes: ["CN"],                   // Only need the CN attribute
//       };
  
//       // Bind to the LDAP server
//       client.bind(bindDN, bindPassword, (err) => {
//         if (err) {
//           console.error("Bind error:", err);
//           return reject(`Bind failed: ${err.message}`);
//         }
  
//         // Perform the LDAP search
//         client.search("dc=kggroup,dc=com", searchOptions, (err, res) => {
//           if (err) {
//             console.error(`Error searching for ${upn}:`, err);  // Log error
//             return reject(`Failed to search for user ${upn}: ${err.message}`);
//           }
  
//           let userCN = null;
          
//           res.on("searchEntry", (entry) => {
//             // Extract the CN (Common Name) from the search result
//             userCN = entry.attributes.find((attr) => attr.type === "cn")?.values[0];
//             console.log("User CN -> ", userCN);  // Log CN value
//           });
  
//           res.on("end", (result) => {
//             if (userCN) {
//               resolve(userCN);  // Resolve with the CN value
//             } else {
//               reject(`User with UPN ${upn} not found or CN not available.`);
//             }
//           });
  
//           res.on("error", (err) => {
//             console.error("Error during search:", err);
//             reject(`Error during LDAP search: ${err.message}`);
//           });
//         });
//       });
//     });
//   };
  
//   // Function to check if user exists in AD
//   const checkUserExistsInAD = async (client, upn, baseDN) => {
//     const searchOptions = {
//       filter: `(userPrincipalName=${upn})`,
//       scope: 'sub',
//       attributes: ['userPrincipalName']
//     };
  
//     return new Promise((resolve, reject) => {
//       client.search(baseDN, searchOptions, (err, res) => {
//         if (err) {
//           return reject('LDAP search error: ' + err.message);
//         }
  
//         let userExists = false;
//         res.on('searchEntry', (entry) => {
//           if (entry) userExists = true;
//         });
  
//         res.on('end', () => resolve(userExists));
//         res.on('error', (err) => reject('LDAP search error: ' + err.message));
//       });
//     });
//   };


//   const getUserDN = async (upn) => {
//     const ad = new ActiveDirectory(config)
//     return new Promise((resolve, reject) => {
//       ad.findUser(upn, (err, user) => {
//         if (err) {
//           console.error('Error finding user:', err);
//           return reject(new Error('Error searching for user in Active Directory.'));
//         }
  
//         if (!user) {
//           console.log(`User with UPN ${upn} not found.`);
//           return resolve(null);
//         }
  
//         console.log(`User DN for UPN ${upn}:`, user.dn);
//         resolve(user.dn);
//       });
//     });
//   };
  

//   router.post("/signup", async (req, res) => {
//     const { domainJoinUPN, password, email, employeeNumber, specifyDomainOrUnit } = req.body;
//     const client = createLdapClient();


//     const bindDN = "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com"; // Replace with actual bindDN
//     const bindPassword = "CoxatLb2S6gN#i"; 
  
//     try {
      
  
//       const userDN = await getUserDN(domainJoinUPN); // Adjust DN structure as needed
//       console.log("Binding DN: ", userDN);
  
//       // Step 2: Bind with user credentials
//       await new Promise((resolve, reject) => {
//         client.bind(userDN, password, (err) => {
//           if (err) {
//             client.unbind();
//             return reject("Invalid password");
//           }
//           resolve();
//         });
//       });
  
//       // Step 3: Search for the user to validate if they exist in AD
//       const baseDN = specifyDomainOrUnit === 'Yes' ? organizationalUnitPath : 'DC=kggroup,DC=com';
//       const userExistsInAD = await checkUserExistsInAD(client, domainJoinUPN, baseDN);
//       if (!userExistsInAD) {
//         client.unbind();
//         return res.status(400).json({ message: "User does not exist in Active Directory" });
//       }
  
//       // Step 4: Check if user already exists in the database
//       const emailExists = await User.findOne({ email });
//       const domainJoinUPNExists = await User.findOne({ domainJoinUPN });
//       const employeeNumberExists = await User.findOne({ employeeNumber });
  
//       if (emailExists) {
//         client.unbind();
//         return res.status(400).json({ message: "User with this email is already registered!" });
//       } else if (domainJoinUPNExists) {
//         client.unbind();
//         return res.status(400).json({ message: "User with this domainJoinUPN is already registered!" });
//       } else if (employeeNumberExists) {
//         client.unbind();
//         return res.status(400).json({ message: "User with this employee number is already registered!" });
//       }
  
//       // Step 5: Generate OTP and send via email
//       const otp = Math.floor(100000 + Math.random() * 900000); // Generate 6-digit OTP
//       otpService[email] = { otp, expires: Date.now() + 1 * 60 * 1000 }; // OTP expires in 10 minutes
  
//       // Send OTP email
//       await sendMail(email, "OTP Verification for Admin Account Creation - AD Service Portal KGGROUP", `Hello, ${domainJoinUPN}. Your OTP for KGGROUP AD Service Portal registration is ${otp}. It will expire within a minutes.`);
  
//       res.json({ message: "User exists in AD. OTP sent to email for verification." });
//     } catch (error) {
//       console.error("Unexpected error:", error);
//       res.status(500).json({ error: "Unexpected error occurred" });
//     } finally {
//       client.unbind(); // Ensure client is unbound after operation
//     }
//   });

  
//  // Route to verify OTP and finalize user registration in the database
// router.post("/verify-otp", async (req, res) => {
//     const { email, otp } = req.body;
  
//     // Check if OTP exists and is valid
//     const otpEntry = otpService[email];
//     if (!otpEntry) {
//       return res.status(400).json({ message: "No OTP found. Please request a new one." });
//     }
  
//     // Validate OTP and check expiry
//     if (otpEntry.otp === parseInt(otp) && Date.now() <= otpEntry.expires) {
//       // OTP is valid, proceed with registration or approval
//       delete otpService[email]; // Clear OTP after successful verification
  
//       res.json({ success: true, message: "OTP verified successfully." });
//     } else {
//       res.status(400).json({ success: false, message: "Invalid or expired OTP" });
//     }
//   });


//   // Endpoint to create the user after OTP verification
// router.post("/create-user", async (req, res) => {
//     const { domainJoinUPN, password, email, employeeNumber, domainToJoin, organizationalUnitPath } = req.body;
  
//     // Hash the password
//     const hashedPassword = await bcrypt.hash(password, 10);
  
//     // Save the user to the database
//     const user = new User({
//       domainJoinUPN,
//       password: hashedPassword,
//       email,
//       employeeNumber,
//       domainToJoin,
//       organizationalUnitPath,
//       isApproved: false, // Adjust this based on your approval process
//     });
  
//     try {
//       await user.save();
//       await sendMail(
//         email,
//         "Domain Account Creation Status - AD Service Portal KGGROUP",
//         `Hello, ${domainJoinUPN}. Your Account has been created successfully! Please wait for the Admin Approval to Login.`
//       );
//       res.json({ message: "User created successfully and pending approval." });
//     } catch (error) {
//       console.error("Error creating user:", error);
//       res.status(500).json({ message: "Failed to create user" });
//     }
//   });

//   // Function to authenticate the user against Active Directory
// // const authenticateWithAD = async (upn, password) => {
// //   const client = createLdapClient();
// //   const bindDN = "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com"; // Your bind DN
// //   const bindPassword = "CoxatLb2S6gN#i";  // Your bind password

// //   return new Promise((resolve, reject) => {
// //     // Bind to the LDAP server using the service account
// //     client.bind(bindDN, bindPassword, (err) => {
// //       if (err) {
// //         client.unbind();
// //         return reject('Failed to bind to LDAP server: ' + err.message);
// //       }

// //       // Search for the user by their UPN
// //       const searchOptions = {
// //         filter: `(userPrincipalName=${upn})`,
// //         scope: 'sub',
// //         attributes: ['cn'], // Only need the DN of the user to bind with their credentials
// //       };

// //       client.search('dc=kggroup,dc=com', searchOptions, (err, res) => {
// //         if (err) {
// //           client.unbind();
// //           return reject('LDAP search error: ' + err.message);
// //         }

// //         let userDN = null;
// //         res.on('searchEntry', (entry) => {
// //           userDN = entry.attributes.find((attr) => attr.type === "cn")?.values[0];
// //         });

// //         res.on('end', (result) => {
// //           if (!userDN) {
// //             client.unbind();
// //             return reject('User not found in Active Directory');
// //           }

// //           // Attempt to bind with the user DN and password
// //           client.bind(userDN, password, (err) => {
// //             if (err) {
// //               client.unbind();
// //               console.log("error",err)
// //               return reject('Invalid credentials');
// //             }
// //             client.unbind();
// //             resolve(true); // Credentials are valid
// //           });
// //         });

// //         res.on('error', (err) => {
// //           client.unbind();
// //           reject('Error during search: ' + err.message);
// //         });
// //       });
// //     });
// //   });
// // };

// async function authenticateWithAD(domain_join_upn, password) {
//   return new Promise((resolve, reject) => {
//     const client = ldap.createClient({
//       url: 'ldap://DC01.kggroup.com'
//     });
 
//     // Attempt to bind using the UPN directly.
//     client.bind(domain_join_upn, password, (err) => {
//       if (err) {
//         // Log full error details for debugging.
//         console.error('AD bind error:', err.message || err);
//         client.unbind();
//         return resolve(false);
//       }
//       console.log('AD bind successful for', domain_join_upn);
//       client.unbind();
//       return resolve(true);
//     });
//   });
// }


// router.post("/login", async (req, res) => {
//   const { domainJoinUPN, email, password } = req.body;
 
//   console.log("Received request body:", req.body);
 
//   try {
//     let user;
 
//     // Authenticate using Active Directory (domainJoinUPN)
//     if (domainJoinUPN) {
//       console.log("Attempting login with domainJoinUPN:", domainJoinUPN);
 
//       // Step 1: Authenticate with AD
//       const isAuthenticated = await authenticateWithAD(domainJoinUPN, password);
//       if (!isAuthenticated) {
//         return res.status(401).json({ message: "Invalid username or password" });
//       }
 
//       // Step 2: Fetch user info from MongoDB
//       user = await User.findOne({ domainJoinUPN });
//       if (!user) {
//         return res.status(404).json({ message: "User not found in database" });
//       }
 
//       // Check approval status
//       if (!user.isApproved) {
//         return res.status(403).json({ message: "User account is in pending approval for Admin" });
//       }
 
//     // } else if (email) {
//     //   // Login for Admin users using email
//     //   console.log("Attempting login with email:", email);
 
//     //   user = await Admin.findOne({ email });
//     //   if (!user) {
//     //     return res.status(404).json({ message: "Invalid username or password" });
//     //   }
 
//     //   // Validate password for Admin users
//     //   const isPasswordValid = await bcrypt.compare(password, user.password);
//     //   if (!isPasswordValid) {
//     //     return res.status(401).json({ message: "Invalid username or password" });
//     //   }
//     } else {
//       return res.status(400).json({ message: "Invalid input" });
//     }
 
//     // Generate Access Token
//     const accessToken = jwt.sign(
//       { id: user._id, role: user.role || "user" }, // Payload with user ID and role
//       process.env.ACCESS_TOKEN_SECRET,            // Secret key
//       { expiresIn: "20s" }                        // Token expiration time
//     );
 
//     // Generate Refresh Token
//     const refreshToken = jwt.sign(
//       { id: user._id },                           // Payload with user ID
//       process.env.REFRESH_TOKEN_SECRET,           // Refresh secret key
//       { expiresIn: "1d" }                         // Refresh token expiration
//     );
 
//     // Save refresh token securely in the database
//     user.refreshToken = refreshToken;
//     await user.save();
 
//     // Send response
//     const role = user.role || "user"; // Default role
//     console.log("Login successful, returning user role:", role);

//     // console.log("user login --> ",user)
 
//     res.json({
//       message: "Login successful",
//       accessToken,  // Short-lived token
//       refreshToken, // Long-lived token
//       user // Mask sensitive info
//     });
 
//   } catch (error) {
//     console.error("Login error:", error);
//     res.status(500).json({ message: "Invalid Username or Password" });
//   }
// });
 
 
// // Middleware for Authenticating Access Token
// const authenticateToken = (req, res, next) => {
//   const authHeader = req.headers["authorization"];
//   const token = authHeader && authHeader.split(" ")[1];
//   if (!token) return res.status(401).json({ message: "Access token required" });
 
//   jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, user) => {
//     if (err) {
//       if (err.name === "TokenExpiredError") {
//         return res.status(403).json({ message: "Token expired" }); // Token has expired
//       }
//       return res.status(403).json({ message: "Invalid token" }); // Other errors
//     }
//     req.user = user;
//     next();
//   });
// };
 
// // Protected Route
// router.get("/protected", authenticateToken, (req, res) => {
//   res.json({ message: `Welcome, user ID: ${req.user.id}!`, user: req.user });
// });
 
// // Route for Refreshing Access Tokens
// router.post("/token", async (req, res) => {
//   const { refreshToken } = req.body;
 
//   if (!refreshToken) {
//     return res.status(401).json({ message: "Refresh token required" });
//   }
 
//   try {
//     // Verify refresh token
//     const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
 
//     // Check if the refresh token matches the one stored in the database
//     const user = await User.findById(decoded.id);
//     if (!user || user.refreshToken !== refreshToken) {
//       return res.status(403).json({ message: "Invalid refresh token" });
//     }
 
//     // Generate a new access token
//     const newAccessToken = jwt.sign(
//       { id: user._id, role: user.role || "user" },
//       process.env.ACCESS_TOKEN_SECRET,
//       { expiresIn: "20s" }
//     );
 
//     res.json({ accessToken: newAccessToken });
//   } catch (error) {
//     console.error("Refresh token error:", error);
//     return res.status(403).json({ message: "Invalid or expired refresh token" });
//   }
// });
  


// //checking AD, if user is registered
// router.post("/check-ad", async (req, res) => {
//     const { username } = req.body;
  
//     // LDAP client configuration with referral handling disabled
//     const client = ldap.createClient({
//       url: "ldap://DC01.kggroup.com:389",
//       followReferrals: false, // Disable referral handling
//       reconnect: true,
//     });
  
//     client.bind(
//       "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com",
//       "CoxatLb2S6gN#i",
//       (err) => {
//         if (err) {
//           console.error("Failed to bind to AD:", err);
//           return res.status(500).json({ message: "Failed to connect to AD" });
//         }
  
//         const searchOptions = {
//           filter: `(userPrincipalName=${username})`,
//           scope: "sub",
//         };
  
//         // Use the correct base DN for your AD environment
//         client.search("dc=kggroup,dc=com", searchOptions, (err, search) => {
//           if (err) {
//             console.error("Error searching AD:", err);
//             return res.status(500).json({ message: "Error searching AD" });
//           }
  
//           let userExists = false;
//           search.on("searchEntry", () => {
//             userExists = true;
//           });
  
//           search.on("end", () => {
//             client.unbind();
//             res.json({ exists: userExists });
//           });
  
//           search.on("error", (searchErr) => {
//             console.error("Search error:", searchErr);
//             client.unbind();
//             res.status(500).json({ message: "Error during AD search" });
//           });
//         });
//       }
//     );
//   });



// // Route: General Login (for both Admin and Tech Admin)
// router.post("/admin/login", async (req, res) => {
//     const { email, password } = req.body;
  
//     try {
//       // Find the admin or tech-admin by email
//       const user = await Admin.findOne({ email });
//       if (!user) {
//         return res.status(400).json({ message: "Invalid email or password" });
//       }
  
//       // Compare the password
//       const isPasswordValid = await bcrypt.compare(password, user.password);
//       if (!isPasswordValid) {
//         return res.status(400).json({ message: "Invalid email or password" });
//       }
  
//       // If login is successful, send back the user role
//       console.log("user",user)
//       const role = user.role;
//        // Assuming 'role' is either 'admin' or 'tech-admin'
//       res.status(200).json({
//         message: "Login successful",
//         role: user.role,
//         user: { email: user.email },
//       });
//     } catch (error) {
//       console.error("Login error:", error);
//       res.status(500).json({ message: "Internal server error" });
//     }
//   });
  
//   module.exports = router;


// //route to get OU details
// router.get("/ad-OUdetails", (req, res) => {
//     const opts = {
//       filter: "(objectClass=organizationalUnit)", // Filter for OUs
//       scope: "sub", // Search the entire subtree
//       attributes: ["ou", "distinguishedName"], // Fetch 'ou' and 'distinguishedName' attributes
//     };
  
//     const baseDN = "dc=kggroup,dc=com";
//     const client = ldap.createClient({ url: "ldap://DC01.kggroup.com", reconnect: true });
  
//     client.bind(
//       "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com",
//       "CoxatLb2S6gN#i",
//       (err) => {
//         if (err) {
//           console.error("Failed to bind to AD:", err);
//           return res.status(500).json({ error: "Failed to bind to AD" });
//         }
  
//         client.search(baseDN, opts, (err, searchRes) => {
//           if (err) {
//             console.error("Failed to fetch OUs:", err);
//             return res.status(500).json({ error: "Failed to fetch OUs" });
//           }
  
//           const organizationalUnits = [];
//           searchRes.on("searchEntry", (entry) => {
//             // Extract 'ou' and 'distinguishedName' attributes
//             const ouAttribute = entry.attributes.find((attr) => attr.type === "ou");
//             const dnAttribute = entry.attributes.find((attr) => attr.type === "distinguishedName");
  
//             // Ensure both attributes are present before adding them to the result
//             if (ouAttribute && dnAttribute) {
//               organizationalUnits.push({
//                 ou: ouAttribute.values[0], // Get the OU name
//                 distinguishedName: dnAttribute.values[0], // Get the full distinguished name (DN)
//               });
//             }
//           });
  
//           searchRes.on("end", () => {
//             res.status(200).json({
//               serverName: "DC01.kggroup.com.kgnext.in",
//               serverIP: "DC01.kggroup.com",
//               port: 389,
//               organizationalUnits,
//             });
//           });
  
//           searchRes.on("error", (err) => {
//             console.error("LDAP search stream error:", err);
//             res.status(500).json({ error: "Error during LDAP search stream" });
//           });
//         });
//       }
//     );
//   });
  

//   //API routes for the sending the auto gensrated Pssword reset report mail

//   // ✅ Function to Convert 12-hour Time to 24-hour Format
// const convertTo24HourFormat = (time12h) => {
//   const [time, modifier] = time12h.split(" ");
//   let [hours, minutes] = time.split(":").map(Number);

//   if (modifier.toLowerCase() === "pm" && hours !== 12) {
//       hours += 12;
//   }
//   if (modifier.toLowerCase() === "am" && hours === 12) {
//       hours = 0;
//   }

//   return { hours, minutes };
// };

// // ✅ Function to Send Email with an Attachment
// const sendEmailReport = async (email, subject, message) => {
//   const mailOptions = {
//       from: 'kgnextsde@gmail.com',
//       to: email, // Recipient email
//       subject: subject,
//       text: message, // Email body
//       attachments: [
//           {
//               filename: "Report.pdf",
//               content: "This is the PDF content.", // You can replace this with your generated PDF
//               contentType: "application/pdf"
//           }
//       ]
//   };

//   try {
//       await transporter.sendMail(mailOptions);
//       console.log(`✅ Email sent successfully to ${email}`);
//   } catch (error) {
//       console.error("❌ Error sending email:", error);
//   }
// };


// router.post("/generate-token", async (req, res) => {
//     try {
//       const { domain_join_upn, role = "user" } = req.body;
  
//       if (!domain_join_upn) {
//         return res.status(400).json({ message: "Missing domain_join_upn" });
//       }
  
//       const accessToken = jwt.sign(
//         { domain_join_upn, role },
//         process.env.ACCESS_TOKEN_SECRET,
//         { expiresIn: "20s" }
//       );
  
//       const refreshToken = jwt.sign(
//         { domain_join_upn },
//         process.env.REFRESH_TOKEN_SECRET,
//         { expiresIn: "1d" }
//       );
  
  
  
//       res.json({
//         accessToken,
//         refreshToken,
//       });
//     } catch (error) {
//       console.error("Token generation error:", error);
//       res.status(500).json({ message: "Failed to generate tokens" });
//     }
//   });

// //data send message token validate api route
// router.post("/validate-message-token", (req, res) => {
//   const { token } = req.body;

//   // console.log("token",token)

//   // console.log("Shared secret at token validate:", process.env.SHARED_SECRET);

//   try {
//     const decoded = jwt.verify(token, process.env.SHARED_SECRET);

//     res.json({
//       user: {
//         domain_upn: decoded.domain_upn,
//         origin: decoded.origin, // 👈 this is what you asked for!
//       },
//     });
//   } catch (error) {
//     res.status(401).json({ message: "Invalid or expired token" });
//   }
// });


// module.exports = router;


// routes/auth.js
// routes/auth.js
const express = require("express");
const bcrypt = require("bcrypt");
const axios = require("axios");
const User = require("../models/User");
require("dotenv").config();
const ldap = require("ldapjs");
const jwt = require('jsonwebtoken');
const router = express.Router();
const nodemailer = require("nodemailer");
const ActiveDirectory = require("activedirectory2");

const config = {
    url: "ldap://DC01.kggroup.com",
    baseDN: "dc=kggroup,dc=com",
    username: "dev-ldap@kggroup.com",
    password: `CoxatLb2S6gN#i`,
    bindDN: "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com",
  };
// Temporary storage for unverified users
let unverifiedUsers = {};

// Helper function to generate OTP
function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
}

require("dotenv").config()


const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

const sendMail = (to, subject, html) => {
    return new Promise((resolve, reject) => {
      const mailOptions = {
        from: "kgnextsde@gmail.com",
        to,
        subject,
        html,
        attachments: [
        {
          filename: 'kgisl_logo.png',              // Name shown in email header
          path: './assets/kgisl_logo.png',         // Adjust this path as needed
          cid: 'kgisl_logo'                        // Used as src="cid:kgisl_logo" in HTML
        }
      ]
      };
  
      transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
          console.error("Error sending email:", error);
          reject(error);
        } else {
          console.log("Email sent:", info.response);
          resolve(info);
        }
      });
    });
  };

  const otpService = {}; 

const createLdapClient = () => {
    return ldap.createClient({
      url: 'ldap://DC01.kggroup.com:389',
      reconnect: true,
      followReferral: false
    });
  };
  
  // Search for a user by UPN and retrieve their CN
  const fetchCNByUPN = (upn,client, bindDN, bindPassword) => {
    return new Promise((resolve, reject) => {
      // LDAP search filter to find the user by their UPN
      const searchOptions = {
        filter: `(userPrincipalName=${upn})`,  // Filter by userPrincipalName (UPN)
        scope: "sub",                         // Search within subtrees
        attributes: ["CN"],                   // Only need the CN attribute
      };
  
      // Bind to the LDAP server
      client.bind(bindDN, bindPassword, (err) => {
        if (err) {
          console.error("Bind error:", err);
          return reject(`Bind failed: ${err.message}`);
        }
  
        // Perform the LDAP search
        client.search("dc=kggroup,dc=com", searchOptions, (err, res) => {
          if (err) {
            console.error(`Error searching for ${upn}:`, err);  // Log error
            return reject(`Failed to search for user ${upn}: ${err.message}`);
          }
  
          let userCN = null;
          
          res.on("searchEntry", (entry) => {
            // Extract the CN (Common Name) from the search result
            userCN = entry.attributes.find((attr) => attr.type === "cn")?.values[0];
            console.log("User CN -> ", userCN);  // Log CN value
          });
  
          res.on("end", (result) => {
            if (userCN) {
              resolve(userCN);  // Resolve with the CN value
            } else {
              reject(`User with UPN ${upn} not found or CN not available.`);
            }
          });
  
          res.on("error", (err) => {
            console.error("Error during search:", err);
            reject(`Error during LDAP search: ${err.message}`);
          });
        });
      });
    });
  };
  
  // Function to check if user exists in AD
  const checkUserExistsInAD = async (client, upn, baseDN) => {
    const searchOptions = {
      filter: `(userPrincipalName=${upn})`,
      scope: 'sub',
      attributes: ['userPrincipalName']
    };
  
    return new Promise((resolve, reject) => {
      client.search(baseDN, searchOptions, (err, res) => {
        if (err) {
          return reject('LDAP search error: ' + err.message);
        }
  
        let userExists = false;
        res.on('searchEntry', (entry) => {
          if (entry) userExists = true;
        });
  
        res.on('end', () => resolve(userExists));
        res.on('error', (err) => reject('LDAP search error: ' + err.message));
      });
    });
  };


  const getUserDN = async (upn) => {
    const ad = new ActiveDirectory(config)
    return new Promise((resolve, reject) => {
      ad.findUser(upn, (err, user) => {
        if (err) {
          console.error('Error finding user:', err);
          return reject(new Error('Error searching for user in Active Directory.'));
        }
  
        if (!user) {
          console.log(`User with UPN ${upn} not found.`);
          return resolve(null);
        }
  
        console.log(`User DN for UPN ${upn}:`, user.dn);
        resolve(user.dn);
      });
    });
  };
  

  router.post("/signup", async (req, res) => {
    const { domainJoinUPN, password, email, employeeNumber, specifyDomainOrUnit } = req.body;
    const client = createLdapClient();


    const bindDN = "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com"; // Replace with actual bindDN
    const bindPassword = "CoxatLb2S6gN#i"; 
  
    try {
      
  
      const userDN = await getUserDN(domainJoinUPN); // Adjust DN structure as needed
      console.log("Binding DN: ", userDN);
  
      // Step 2: Bind with user credentials
      await new Promise((resolve, reject) => {
        client.bind(userDN, password, (err) => {
          if (err) {
            client.unbind();
            return reject("Invalid password");
          }
          resolve();
        });
      });
  
      // Step 3: Search for the user to validate if they exist in AD
      const baseDN = specifyDomainOrUnit === 'Yes' ? organizationalUnitPath : 'DC=kggroup,DC=com';
      const userExistsInAD = await checkUserExistsInAD(client, domainJoinUPN, baseDN);
      if (!userExistsInAD) {
        client.unbind();
        return res.status(400).json({ message: "User does not exist in Active Directory" });
      }
  
      // Step 4: Check if user already exists in the database
      const emailExists = await User.findOne({ email });
      const domainJoinUPNExists = await User.findOne({ domainJoinUPN });
      const employeeNumberExists = await User.findOne({ employeeNumber });
  
      if (emailExists) {
        client.unbind();
        return res.status(400).json({ message: "User with this email is already registered!" });
      } else if (domainJoinUPNExists) {
        client.unbind();
        return res.status(400).json({ message: "User with this domainJoinUPN is already registered!" });
      } else if (employeeNumberExists) {
        client.unbind();
        return res.status(400).json({ message: "User with this employee number is already registered!" });
      }
  
      // Step 5: Generate OTP and send via email
      const otp = Math.floor(100000 + Math.random() * 900000); // Generate 6-digit OTP
      otpService[email] = { otp, expires: Date.now() + 1 * 60 * 1000 }; // OTP expires in 10 minutes
  
      // Send OTP email
      await sendMail(email,
         "OTP Verification for Admin Account Creation - AD Service Portal KGGROUP",
         `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Account Verification - KGGROUP</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background-color: #f0f2f5;
      margin: 0;
      padding: 40px 20px;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .email-container {
      max-width: 580px;
      width: 100%;
      background: white;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }

    .header {
      background: linear-gradient(180deg, #c2e3f9 0%, #b1d8f3 100%);
  background-color: #b1d8f3;
      padding: 40px 25px 20px;
      text-align: center;
      position: relative;
      min-height: 70px;
    }


    .logo-only-container {
      text-align: center;
      margin-bottom: 10px;
    }

    .logo-only-img {
      height: 45px;
      width: auto;
      display: inline-block;
    }

    .header-title {
      color: #2c3e50;
    font-size: 18px;
    font-weight: 600;
      margin: 0;
      line-height: 1.4;
    }

    .content {
      padding: 20px 25px;
      text-align: center;
    }

    .icon-container {
      background: #f1f5f9;
      width: 100px;
      height: 100px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 25px;
    }

    .emoji-icon {
      font-size: 36px;
    }

    .title {
      font-size: 28px;
      font-weight: 400;
      color: #374151;
      margin: 0 0 20px;
      letter-spacing: -0.5px;
    }

    .user-greeting {
      color: #4b5563;
      font-size: 16px;
      margin-bottom: 20px;
    }

    .user-greeting strong {
      font-weight: 600;
      color: #1f2937;
    }

    .description {
      color: #4b5563;
      font-size: 15px;
      line-height: 1.5;
      margin-bottom: 25px;
    }

    .otp-section {
      background: #f8fafc;
      border: 2px solid #e2e8f0;
      border-radius: 8px;
      padding: 20px 15px;
      margin: 25px 0;
      text-align: center;
    }

    .otp-label {
      font-size: 14px;
      font-weight: 500;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 15px;
    }

    .otp-code {
      font-size: 28px;
      font-weight: 700;
      color: #1e293b;
      font-family: 'Courier New', monospace;
      background: white;
      padding: 15px 25px;
      border-radius: 6px;
      border: 1px solid #cbd5e1;
      margin: 15px 0 20px;
      letter-spacing: 3px;
      display: inline-block;
      min-width: 200px;
    }

    .timer-warning {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      color: #ef4444;
      font-weight: 500;
      font-size: 13px;
    }

    .footer {
      background-color: #2c3e50;
      color: #bdc3c7;
      padding: 20px 30px;
      text-align: center;
      font-size: 11px;
      line-height: 1.4;
    }

    .footer .company-name {
      color: #ecf0f1;
      font-weight: 600;
      font-size: 14px;
      margin-bottom: 10px;
    }

    .footer .no-reply {
      margin-top: 15px;
      padding-top: 15px;
      border-top: 1px solid #34495e;
      color: #95a5a6;
    }

    @media (max-width: 600px) {
      .content {
        padding: 60px 40px 40px;
      }
      .icon-container {
        width: 120px;
        height: 120px;
      }
      .emoji-icon {
        font-size: 48px;
      }
      .title {
        font-size: 26px;
      }
      .footer {
        padding: 25px 20px;
      }
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="header">
      <div class="logo-only-container">
        <!-- Replace cid with actual image URL or base64 if testing -->
        <img src="cid:kgisl_logo" alt="KGISL Logo" class="logo-only-img" />
      </div>
      <h1 class="header-title">AD Service Portal</h1>
    </div>

    <div class="content">
      <div class="icon-container">
        <div class="emoji-icon">🔒</div>
      </div>

      <h1 class="title">Account Verification</h1>

      <div class="user-greeting">
        Hello <strong id="username">${domainJoinUPN}</strong>,
      </div>

      <p class="description">
       Complete your admin account registration by entering the verification code below. This ensures secure access to your portal.
      </p>

      <div class="otp-section">
        <div class="otp-label">Verification Code</div>
        <div class="otp-code" id="otpDisplay">${otp}</div>
        <div class="timer-warning">
          <span class="timer-icon">⏱️</span>
          Expires in 3 minute
        </div>
      </div>
    </div>

    <div class="footer">
      <div class="company-name">KGGROUP AD Service Portal</div>
      <p>This is an automated message. Please do not reply to this email.</p>
      <div class="no-reply">
        © 2024 KGNext. All rights reserved.<br/>
        Secure access management solutions.
      </div>
    </div>
  </div>
</body>
</html>
`
        
        
        );
  
      res.json({ message: "User exists in AD. OTP sent to email for verification." });
    } catch (error) {
      console.error("Unexpected error:", error);
      res.status(500).json({ error: "Unexpected error occurred" });
    } finally {
      client.unbind(); // Ensure client is unbound after operation
    }
  });

  
 // Route to verify OTP and finalize user registration in the database
router.post("/verify-otp", async (req, res) => {
    const { email, otp } = req.body;
  
    // Check if OTP exists and is valid
    const otpEntry = otpService[email];
    if (!otpEntry) {
      return res.status(400).json({ message: "No OTP found. Please request a new one." });
    }
  
    // Validate OTP and check expiry
    if (otpEntry.otp === parseInt(otp) && Date.now() <= otpEntry.expires) {
      // OTP is valid, proceed with registration or approval
      delete otpService[email]; // Clear OTP after successful verification
  
      res.json({ success: true, message: "OTP verified successfully." });
    } else {
      res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }
  });


  // Endpoint to create the user after OTP verification
router.post("/create-user", async (req, res) => {
    const { domainJoinUPN, password, email, employeeNumber, domainToJoin, organizationalUnitPath } = req.body;
  
    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);
  
    // Save the user to the database
    const user = new User({
      domainJoinUPN,
      password: hashedPassword,
      email,
      employeeNumber,
      domainToJoin,
      organizationalUnitPath,
      isApproved: false, // Adjust this based on your approval process
    });
  
    try {
      await user.save();
      await sendMail(
        email,
        "Domain Account Creation Status - AD Service Portal KGGROUP",
        
        `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AD Service Portal KGGROUP - Account Creation</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background-color: #f8fafc;
            padding: 20px;
            line-height: 1.6;
        }
        
        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }
        
        .header {
            background: #10b981; /* Fallback solid color */
            background: -webkit-linear-gradient(135deg, #10b981 0%, #059669 100%);
            background: -moz-linear-gradient(135deg, #10b981 0%, #059669 100%);
            background: -o-linear-gradient(135deg, #10b981 0%, #059669 100%);
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            padding: 40px 30px;
            text-align: center;
            position: relative;
            min-height: 160px; /* Ensure minimum height */
        }
        
        .header::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background-color: rgba(255, 255, 255, 0.05);
            pointer-events: none;
        }
        
        .header-new {
            position: relative;
            z-index: 2;
            margin-bottom: 20px;
        }
        
        .logo-img-centered {
          width: 100px;            /* Increased size from 60px to 100px */
          height: auto;
          margin: 0 auto 8px;      /* Reduced bottom margin to tighten space */
          display: block;
        }

        
        .logo-placeholder {
            width: 80px;
            height: 60px;
            background: rgba(255, 255, 255, 0.2);
            border: 2px dashed rgba(255, 255, 255, 0.5);
            border-radius: 12px;
            margin: 0 auto;
            display: flex;
            align-items: center;
            justify-content: center;
            color: rgba(255, 255, 255, 0.8);
            font-size: 12px;
            text-align: center;
            line-height: 1.2;
        }
        
        .welcome-title {
            color: white !important;
            font-size: 28px;
            font-weight: 700;
            margin-bottom: 8px;
            position: relative;
            z-index: 2;
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
        }
        
        .welcome-subtitle {
            color: rgba(255, 255, 255, 0.9) !important;
            font-size: 16px;
            font-weight: 400;
            position: relative;
            z-index: 2;
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
        }
        
        .content {
            padding: 40px 30px;
            text-align: center;
        }
        
        .avatar-icon {
            width: 80px;
            height: 80px;
            margin: 0 auto 30px auto;
            background: #10b981;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
        }
 
        .avatar-icon svg {
            width: 40px;
            height: 40px;
            fill: white;
        }

        .greeting {
            font-size: 18px;
            color: #1f2937;
            margin-bottom: 20px;
            font-weight: 600;
            text-align: left;
        }
        
        .message {
            color: #6b7280;
            font-size: 16px;
            margin-bottom: 30px;
            line-height: 1.7;
            text-align: left;
        }
        
        .footer {
            background-color: #2c3e50;
            color: #bdc3c7;
            padding: 30px 40px;
            text-align: center;
            font-size: 12px;
            line-height: 1.5;
        }
        
        .footer .company-name {
            color: #ecf0f1;
            font-weight: 600;
            font-size: 14px;
            margin-bottom: 10px;
        }
        
        .footer .no-reply {
            margin-top: 15px;
            padding-top: 15px;
            border-top: 1px solid #34495e;
            color: #95a5a6;
        }
        
        .footer strong {
            color: #ecf0f1;
        }
        
        /* Email client compatibility fixes */
        table.header-table {
            width: 100%;
            background: #10b981;
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        }
        
        @media (max-width: 480px) {
            body {
                padding: 10px;
            }
            
            .email-container {
                margin: 0;
                border-radius: 0;
            }
            
            .header {
                padding: 30px 20px;
            }
            
            .content {
                padding: 30px 20px;
            }
            
            .welcome-title {
                font-size: 24px;
            }
            
            .footer {
                padding: 25px 20px;
            }
            
            .avatar-icon {
                margin: 0 auto 25px auto; /* Ensure centering on mobile */
            }
        }
    </style>
</head>
<body>
    <div class="email-container">
        <!-- Header Section -->
        <div class="header">
            <div class="header-new">
                <img src="cid:kgisl_logo" alt="KGISL Logo" class="logo-img-centered" />               
            </div>
            <h1 class="welcome-title">Account Created Successfully!</h1>
            <p class="welcome-subtitle">KGGROUP AD Service Portal</p>
        </div>
        
        <!-- Main Content -->
        <div class="content">
            <div class="avatar-icon">
              <img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDI0IDI0Ij48cGF0aCBkPSJNMTIgMTJjMi4yMSAwIDQtMS43OSA0LTQgcy0xLjc5LTQtNC00LTQgMS43OS00IDQgMS43OSA0IDQgNHoNCiBNMTIgMTQuMGMtMi42NyAwLTggMS4zNC04IDR2MiBoMTZ2LTIgYzAtMi42Ni01LjMzLTQtOC00eiIgZmlsbD0id2hpdGUiLz48L3N2Zz4=" alt="avatar" width="40" height="40" style="display: block;" />
            </div>

            <div class="greeting">Hello, ${domainJoinUPN}</div>
            
            <p class="message">
                Great news! Your domain account has been created successfully in our 
                KGGROUP AD Service Portal . You're just one step away and wait for the 
                admin approval.
            </p>
        </div>
        
        <!-- Footer -->
        <div class="footer">
            <div class="company-name">KGGROUP AD Service Portal </div>
            <p>This is an automated message. Please do not reply to this email.</p>
            
            <div class="no-reply">
                © 2024 KGNext. All rights reserved.<br>
                Secure access management solutions.
            </div>
        </div>
    </div>
</body>
</html>`

      );
      res.json({ message: "User created successfully and pending approval." });
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  // Function to authenticate the user against Active Directory
// const authenticateWithAD = async (upn, password) => {
//   const client = createLdapClient();
//   const bindDN = "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com"; // Your bind DN
//   const bindPassword = "CoxatLb2S6gN#i";  // Your bind password

//   return new Promise((resolve, reject) => {
//     // Bind to the LDAP server using the service account
//     client.bind(bindDN, bindPassword, (err) => {
//       if (err) {
//         client.unbind();
//         return reject('Failed to bind to LDAP server: ' + err.message);
//       }

//       // Search for the user by their UPN
//       const searchOptions = {
//         filter: `(userPrincipalName=${upn})`,
//         scope: 'sub',
//         attributes: ['cn'], // Only need the DN of the user to bind with their credentials
//       };

//       client.search('dc=kggroup,dc=com', searchOptions, (err, res) => {
//         if (err) {
//           client.unbind();
//           return reject('LDAP search error: ' + err.message);
//         }

//         let userDN = null;
//         res.on('searchEntry', (entry) => {
//           userDN = entry.attributes.find((attr) => attr.type === "cn")?.values[0];
//         });

//         res.on('end', (result) => {
//           if (!userDN) {
//             client.unbind();
//             return reject('User not found in Active Directory');
//           }

//           // Attempt to bind with the user DN and password
//           client.bind(userDN, password, (err) => {
//             if (err) {
//               client.unbind();
//               console.log("error",err)
//               return reject('Invalid credentials');
//             }
//             client.unbind();
//             resolve(true); // Credentials are valid
//           });
//         });

//         res.on('error', (err) => {
//           client.unbind();
//           reject('Error during search: ' + err.message);
//         });
//       });
//     });
//   });
// };

async function authenticateWithAD(domain_join_upn, password) {
  return new Promise((resolve, reject) => {
    const client = ldap.createClient({
      url: 'ldap://DC01.kggroup.com'
    });
 
    // Attempt to bind using the UPN directly.
    client.bind(domain_join_upn, password, (err) => {
      if (err) {
        // Log full error details for debugging.
        console.error('AD bind error:', err.message || err);
        client.unbind();
        return resolve(false);
      }
      console.log('AD bind successful for', domain_join_upn);
      client.unbind();
      return resolve(true);
    });
  });
}


router.post("/login", async (req, res) => {
  const { domainJoinUPN, email, password } = req.body;
 
  console.log("Received request body:", req.body);
 
  try {
    let user;
 
    // Authenticate using Active Directory (domainJoinUPN)
    if (domainJoinUPN) {
      console.log("Attempting login with domainJoinUPN:", domainJoinUPN);
 
      // Step 1: Authenticate with AD
      const isAuthenticated = await authenticateWithAD(domainJoinUPN, password);
      if (!isAuthenticated) {
        return res.status(401).json({ message: "Invalid username or password" });
      }
 
      // Step 2: Fetch user info from MongoDB
      user = await User.findOne({ domainJoinUPN });
      if (!user) {
        return res.status(404).json({ message: "User not found in database" });
      }
 
      // Check approval status
      if (!user.isApproved) {
        return res.status(403).json({ message: "User account is in pending approval for Admin" });
      }
 
    // } else if (email) {
    //   // Login for Admin users using email
    //   console.log("Attempting login with email:", email);
 
    //   user = await Admin.findOne({ email });
    //   if (!user) {
    //     return res.status(404).json({ message: "Invalid username or password" });
    //   }
 
    //   // Validate password for Admin users
    //   const isPasswordValid = await bcrypt.compare(password, user.password);
    //   if (!isPasswordValid) {
    //     return res.status(401).json({ message: "Invalid username or password" });
    //   }
    } else {
      return res.status(400).json({ message: "Invalid input" });
    }
 
    // Generate Access Token
    const accessToken = jwt.sign(
      { id: user._id, role: user.role || "user" }, // Payload with user ID and role
      process.env.ACCESS_TOKEN_SECRET,            // Secret key
      { expiresIn: "20s" }                        // Token expiration time
    );
 
    // Generate Refresh Token
    const refreshToken = jwt.sign(
      { id: user._id },                           // Payload with user ID
      process.env.REFRESH_TOKEN_SECRET,           // Refresh secret key
      { expiresIn: "1d" }                         // Refresh token expiration
    );
 
    // Save refresh token securely in the database
    user.refreshToken = refreshToken;
    await user.save();
 
    // Send response
    const role = user.role || "user"; // Default role
    console.log("Login successful, returning user role:", role);

    // console.log("user login --> ",user)
 
    res.json({
      message: "Login successful",
      accessToken,  // Short-lived token
      refreshToken, // Long-lived token
      user // Mask sensitive info
    });
 
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Invalid Username or Password" });
  }
});
 
 
// Middleware for Authenticating Access Token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Access token required" });
 
  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, user) => {
    if (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(403).json({ message: "Token expired" }); // Token has expired
      }
      return res.status(403).json({ message: "Invalid token" }); // Other errors
    }
    req.user = user;
    next();
  });
};
 
// Protected Route
router.get("/protected", authenticateToken, (req, res) => {
  res.json({ message: `Welcome, user ID: ${req.user.id}!`, user: req.user });
});
 
// Route for Refreshing Access Tokens
router.post("/token", async (req, res) => {
  const { refreshToken } = req.body;
 
  if (!refreshToken) {
    return res.status(401).json({ message: "Refresh token required" });
  }
 
  try {
    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
 
    // Check if the refresh token matches the one stored in the database
    const user = await User.findById(decoded.id);
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(403).json({ message: "Invalid refresh token" });
    }
 
    // Generate a new access token
    const newAccessToken = jwt.sign(
      { id: user._id, role: user.role || "user" },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "20s" }
    );
 
    res.json({ accessToken: newAccessToken });
  } catch (error) {
    console.error("Refresh token error:", error);
    return res.status(403).json({ message: "Invalid or expired refresh token" });
  }
});
  


//checking AD, if user is registered
router.post("/check-ad", async (req, res) => {
    const { username } = req.body;
  
    // LDAP client configuration with referral handling disabled
    const client = ldap.createClient({
      url: "ldap://DC01.kggroup.com:389",
      followReferrals: false, // Disable referral handling
      reconnect: true,
    });
  
    client.bind(
      "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com",
      "CoxatLb2S6gN#i",
      (err) => {
        if (err) {
          console.error("Failed to bind to AD:", err);
          return res.status(500).json({ message: "Failed to connect to AD" });
        }
  
        const searchOptions = {
          filter: `(userPrincipalName=${username})`,
          scope: "sub",
        };
  
        // Use the correct base DN for your AD environment
        client.search("dc=kggroup,dc=com", searchOptions, (err, search) => {
          if (err) {
            console.error("Error searching AD:", err);
            return res.status(500).json({ message: "Error searching AD" });
          }
  
          let userExists = false;
          search.on("searchEntry", () => {
            userExists = true;
          });
  
          search.on("end", () => {
            client.unbind();
            res.json({ exists: userExists });
          });
  
          search.on("error", (searchErr) => {
            console.error("Search error:", searchErr);
            client.unbind();
            res.status(500).json({ message: "Error during AD search" });
          });
        });
      }
    );
  });



// Route: General Login (for both Admin and Tech Admin)
router.post("/admin/login", async (req, res) => {
    const { email, password } = req.body;
  
    try {
      // Find the admin or tech-admin by email
      const user = await Admin.findOne({ email });
      if (!user) {
        return res.status(400).json({ message: "Invalid email or password" });
      }
  
      // Compare the password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(400).json({ message: "Invalid email or password" });
      }
  
      // If login is successful, send back the user role
      console.log("user",user)
      const role = user.role;
       // Assuming 'role' is either 'admin' or 'tech-admin'
      res.status(200).json({
        message: "Login successful",
        role: user.role,
        user: { email: user.email },
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });
  
  module.exports = router;


//route to get OU details
router.get("/ad-OUdetails", (req, res) => {
    const opts = {
      filter: "(objectClass=organizationalUnit)", // Filter for OUs
      scope: "sub", // Search the entire subtree
      attributes: ["ou", "distinguishedName"], // Fetch 'ou' and 'distinguishedName' attributes
    };
  
    const baseDN = "dc=kggroup,dc=com";
    const client = ldap.createClient({ url: "ldap://DC01.kggroup.com", reconnect: true });
  
    client.bind(
      "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com",
      "CoxatLb2S6gN#i",
      (err) => {
        if (err) {
          console.error("Failed to bind to AD:", err);
          return res.status(500).json({ error: "Failed to bind to AD" });
        }
  
        client.search(baseDN, opts, (err, searchRes) => {
          if (err) {
            console.error("Failed to fetch OUs:", err);
            return res.status(500).json({ error: "Failed to fetch OUs" });
          }
  
          const organizationalUnits = [];
          searchRes.on("searchEntry", (entry) => {
            // Extract 'ou' and 'distinguishedName' attributes
            const ouAttribute = entry.attributes.find((attr) => attr.type === "ou");
            const dnAttribute = entry.attributes.find((attr) => attr.type === "distinguishedName");
  
            // Ensure both attributes are present before adding them to the result
            if (ouAttribute && dnAttribute) {
              organizationalUnits.push({
                ou: ouAttribute.values[0], // Get the OU name
                distinguishedName: dnAttribute.values[0], // Get the full distinguished name (DN)
              });
            }
          });
  
          searchRes.on("end", () => {
            res.status(200).json({
              serverName: "DC01.kggroup.com.kgnext.in",
              serverIP: "DC01.kggroup.com",
              port: 389,
              organizationalUnits,
            });
          });
  
          searchRes.on("error", (err) => {
            console.error("LDAP search stream error:", err);
            res.status(500).json({ error: "Error during LDAP search stream" });
          });
        });
      }
    );
  });
  

  //API routes for the sending the auto gensrated Pssword reset report mail

  // ✅ Function to Convert 12-hour Time to 24-hour Format
const convertTo24HourFormat = (time12h) => {
  const [time, modifier] = time12h.split(" ");
  let [hours, minutes] = time.split(":").map(Number);

  if (modifier.toLowerCase() === "pm" && hours !== 12) {
      hours += 12;
  }
  if (modifier.toLowerCase() === "am" && hours === 12) {
      hours = 0;
  }

  return { hours, minutes };
};

// ✅ Function to Send Email with an Attachment
const sendEmailReport = async (email, subject, message) => {
  const mailOptions = {
      from: 'kgnextsde@gmail.com',
      to: email, // Recipient email
      subject: subject,
      text: message, // Email body
      attachments: [
          {
              filename: "Report.pdf",
              content: "This is the PDF content.", // You can replace this with your generated PDF
              contentType: "application/pdf"
          }
      ]
  };

  try {
      await transporter.sendMail(mailOptions);
      console.log(`✅ Email sent successfully to ${email}`);
  } catch (error) {
      console.error("❌ Error sending email:", error);
  }
};


router.post("/generate-token", async (req, res) => {
    try {
      const { domain_join_upn, role = "user" } = req.body;
  
      if (!domain_join_upn) {
        return res.status(400).json({ message: "Missing domain_join_upn" });
      }
  
      const accessToken = jwt.sign(
        { domain_join_upn, role },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: "20s" }
      );
  
      const refreshToken = jwt.sign(
        { domain_join_upn },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: "1d" }
      );
  
  
  
      res.json({
        accessToken,
        refreshToken,
      });
    } catch (error) {
      console.error("Token generation error:", error);
      res.status(500).json({ message: "Failed to generate tokens" });
    }
  });


//data send message token validate api route
router.post("/validate-message-token", (req, res) => {
  const { token } = req.body;

  // console.log("token",token)

  // console.log("Shared secret at token validate:", process.env.SHARED_SECRET);

  try {
    const decoded = jwt.verify(token, process.env.SHARED_SECRET);

    res.json({
      user: {
        domain_upn: decoded.domain_upn,
        origin: decoded.origin, // 👈 this is what you asked for!
      },
    });
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
});


module.exports = router;
