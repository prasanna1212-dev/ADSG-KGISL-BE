
const express = require('express');
const PasswordResetLog = require('../models/PasswordResetLog');
const PsswordResetLogFailure = require("../models/FailurePasswordReset")
const SelectedDomains = require('../models/SelectedDomains');
const Domains = require('../models/Domains');
const router = express.Router();
const nodemailer = require('nodemailer');
const ldap = require('ldapjs');
const ActiveDirectory = require("activedirectory2");
const multer = require('multer');
const csv = require('csv-parser');
const stream = require('stream');
const { saveLogEntry } = require("../services/logServices");
const Log = require("../models/Log");
// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(), // Store the file in memory as a buffer
  fileFilter: (req, file, cb) => {
    // Only accept CSV files
    if (file.mimetype === "text/csv" || file.mimetype === "application/vnd.ms-excel") {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type, only CSV is allowed!"), false);
    }
  },
});
// const secondaryDb = require('../models/secondaryDbConnection');
// const SecondaryPasswordResetLog = require('../models/SecondaryPasswordResetLog')(secondaryDb);
// const SecondaryPasswordResetFailureLog = require('../models/SecondaryPasswordResetFailureLog')(secondaryDb);
require('dotenv').config();

const config = {
  url: "ldap://DC01.kggroup.com",
  baseDN: "dc=kggroup,dc=com",
  username: "dev-ldap@kggroup.com",
  password: `CoxatLb2S6gN#i`,
  // bindDN: "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com",
};

// const transporter = nodemailer.createTransport({
//   service: "Gmail", // You can use other services like Yahoo, Outlook, etc.
//   auth: {
//     user: "kgnextsde@gmail.com", // Your email address
//     pass: process.env.EMAIL_PASS, // Your email password or app-specific password
//   },
// });
const transporter = nodemailer.createTransport({
  host: process.env.ZIMBRA_HOST_IP,
  port: process.env.ZIMBRA_PORT,
  secure: false,
  auth: {
    user: process.env.ZIMBRA_USER,
    pass: process.env.ZIMBRA_PASS
  },
  tls: {
    rejectUnauthorized: false
  }
});


const sendEmailNotification = async (email, upn) => {
  try {
    const mailOptions = {
      from: 'ADSelfServicePortal@kggroup.in', // Replace with your sender email
      to: email, // Recipient's email address
      subject: 'Domain Account Password Update Notification',
      html: `
        <!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Password Update Notification</title>
  <!-- ✅ STYLE SECTION -->
<style>
  body {
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
    background-color: #f0f2f5;
    min-height: 100vh;
    padding: 20px 0;
  }

  .logo-img-centered {
    width: auto;
    height: auto;
    margin-bottom: 15px;
    display: inline-block;
  }

  .check-icon {
    width: 60px;
    height: 60px;
    margin: 0 auto 8px;
    background-color: #10b981; /* Green */
    border-radius: 50%;        /* <-- this ensures it's circular */
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .check-mark {
    color: white;
    font-size: 30px;
    font-weight: bold;
    line-height: 1;
  }


  .decorative-dots {
    text-align: center;
    margin: 5px 0;
    font-size: 12px;
  }
</style>

</head>
<body>
  <div style="max-width: 450px; margin: 20px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);">

    <!-- Header -->
    <div style="background-color: #ffffff; padding: 30px 25px 20px; text-align: center;">
      <!-- Company Logo -->
      <img src="cid:kgisl_logo_bg" alt="KGISL Logo" class="logo-img-centered" style="width: 120px; height: auto; margin-bottom: 50px;" />

      <!-- Success Icon -->
      <div class="check-icon">
        <span class="check-mark">✓</span>
      </div>

      <!-- Decorative dots -->
      <!-- Decorative dots -->
      <div class="decorative-dots">
        <span style="color: #10b981;">●</span>
        <span style="color: #6ee7b7; margin: 0 6px;">●</span>
        <span style="color: #86efac;">●</span>
        <span style="color: #34d399; margin: 0 6px;">●</span>
        <span style="color: #059669;">●</span>
      </div>

    </div>

    <!-- Main Content -->
    <div style="padding: 20px 30px 30px;">
      <h1 style="color: #1f2937; margin: 0 0 10px 0; font-size: 24px; font-weight: 700; text-align: center;">
        PASSWORD<br>
        <span style="color: #10b981; font-weight: 600;">UPDATED SUCCESSFULLY</span>

      </h1>

      <p style="color: #6b7280; font-size: 14px; margin: 15px 0 25px 0; text-align: center; line-height: 1.5;">
        Your password has been successfully updated. Your account is now secured with the new password.
      </p>

      <!-- Account Info -->
      <div style="background-color: #f8fafc; border-radius: 8px; padding: 15px; margin: 20px 0; border: 1px solid #e2e8f0;">
        <div style="margin-bottom: 8px;">
          <strong style="color: #374151; font-size: 13px;">Account:</strong>
        </div>
        <div style="color: #6b7280; font-size: 13px;">
          ${upn}
        </div>      
      </div>

      <!-- Security Tip -->
      <div style="background-color: #d1fae5; border-left: 4px solid #10b981; padding: 12px 15px; margin: 20px 0; border-radius: 0 6px 6px 0;">
        <p style="color: #065f46; font-size: 13px; margin: 0; line-height: 1.4; font-weight: 500;">
          <span style="font-size: 14px;">🔐</span> Keep your password secure and don't share it with anyone.
        </p>
      </div>

    </div>

    <!-- Footer -->
    <div style="background-color: #f8fafc; padding: 20px 25px; text-align: center; border-top: 1px solid #e5e7eb;">
      <p style="color: #9ca3af; font-size: 11px; margin: 0 0 3px 0; line-height: 1.3;">
        This is an automated message from KG Group Self Service Portal.
      </p>
      <p style="color: #9ca3af; font-size: 11px; margin: 0; line-height: 1.3;">
        Please do not reply to this email.
      </p>
    </div>
  </div>
</body>
</html>
      `,
      attachments: [
          {
            filename: 'kgisl_logo_bg.png',              // Name shown in email header
            path: './assets/kgisl_logo_bg.png',         // Adjust this path as needed
            cid: 'kgisl_logo_bg'                        // Used as src="cid:kgisl_logo" in HTML
          }
        ]
      
    };

    await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${email}`);
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

function convertISO8601Timestamp(adTimestamp) {
  // Extract the parts of the AD timestamp string
  // Format: "yyyyMMddHHmmss.0Z"

  const timestamp = adTimestamp.replace(".0Z", "Z"); // Remove the ".0" part and leave the "Z"

  const year = timestamp.substring(0, 4);
  const month = timestamp.substring(4, 6);
  const day = timestamp.substring(6, 8);
  const hours = timestamp.substring(8, 10);
  const minutes = timestamp.substring(10, 12);
  const seconds = timestamp.substring(12, 14);

  // Create an ISO 8601 formatted string
  const iso8601String = `${year}-${month}-${day}T${hours}:${minutes}:${seconds}Z`;

  // Parse the ISO 8601 string into a Date object
  const date = new Date(iso8601String);

  // Check if the date is valid
  if (isNaN(date.getTime())) {
    return "Invalid Date";
  }

  // Convert to local date string
  return date.toLocaleString();
}

function convertADTimestamp(adTimestamp) {
  console.log("ad time -> ", adTimestamp);
  // Active Directory timestamp is in 100-nanosecond intervals since 1601-01-01

  const windowsEpoch = new Date(Date.UTC(1601, 0, 1)); // January 1, 1601
  const timestampInMs = adTimestamp / 10000; // Convert 100-nanosecond intervals to milliseconds

  // Add the AD timestamp to the Windows epoch
  const finalDate = new Date(windowsEpoch.getTime() + timestampInMs);

  return finalDate.toLocaleString(); // Convert to local date string
}

router.get("/ad-OUdetails", (req, res) => {
  console.log("ous api call");
  const opts = {
    filter: "(objectClass=organizationalUnit)",
    scope: "sub",
    attributes: ["ou", "distinguishedName"],
  };

  const baseDN = "dc=kgnext,dc=in";
  const client = ldap.createClient({
    url: "ldap://kgn-dc01",
    reconnect: true,
  });

  client.bind(
    "CN=appsupport,OU=Service Account,DC=kgnext,DC=in",
    "P@ssw0rd",
    // "CN=DEV-LDAP,OU=KG NEXT,dc=kggroup,dc=com",
    // "CoxatLb2S6gN#i",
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
          const ouAttribute = entry.attributes.find(
            (attr) => attr.type === "ou"
          );
          const dnAttribute = entry.attributes.find(
            (attr) => attr.type === "distinguishedName"
          );

          if (ouAttribute && dnAttribute) {
            organizationalUnits.push({
              ou: ouAttribute.values[0],
              distinguishedName: dnAttribute.values[0],
            });
          }
        });

        searchRes.on("end", () => {
          res.status(200).json({
            // serverName: "kgn-dc01.kgnext.in",
            // serverIP: "kgn-dc01",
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

// A helper function to extract the OU name from a distinguished name.
const getOUNameFromDN = (dn) => {
  const parts = dn.split(",");
  const ouPart = parts.find(part => part.startsWith("OU="));
  if (ouPart) {
    return ouPart.split("=")[1];
  }
  return null;
};

// This is the code for the backend route with the new fields added.

router.post("/ad-createUser/:adname", (req, res) => {
  // Destructure the required user details from the request body
  const {
    firstName,
    lastName,
    fullName,
    userLogonName,
    password,
    organizationalUnit,
    mail,          // <-- ADDED: mail field
    mobile,        // <-- ADDED: mobile field
    employeeNumber,  // <-- ADDED: employeeNumber field
    createdBy,       // <-- ADDED: createdBy field
  } = req.body;

  // Initial validation to ensure all required data is present
  if (
    !firstName ||
    !lastName ||
    !fullName ||
    !userLogonName ||
    !password ||
    !organizationalUnit ||
    !mail ||          // <-- ADDED: mail validation
    !mobile ||        // <-- ADDED: mobile validation
    !employeeNumber     // <-- ADDED: employeeNumber validation
  ) {
    return res.status(400).json({
      message: "Missing required fields in the request body.",
    });
  }

  // Define server-specific configuration
  let baseDN;
  let serverURL;

  // Use the adname parameter to select the correct AD server details
  const { adname } = req.params;
  switch (adname) {
    case "kgn-dc01":
      serverURL = "ldap://kgn-dc01";
      baseDN = "dc=kgnext,dc=in";
      break;
    default:
      return res.status(400).json({
        message: "Invalid Active Directory server name provided.",
      });
  }
  
  // Extract just the OU name from the distinguishedName sent by the frontend
  const ouName = getOUNameFromDN(organizationalUnit);

  if (!ouName) {
    return res.status(400).json({
      message: "Invalid Organizational Unit provided.",
    });
  }

  // Define the new user object with the correct LDAP attributes
  const newUser = {
    cn: fullName,
    sn: lastName,
    givenName: firstName,
    sAMAccountName: userLogonName.split("@")[0],
    userPrincipalName: userLogonName,
    userPassword: password,
    mail: mail,         // <-- ADDED: mail attribute
    mobile: mobile,       // <-- ADDED: mobile attribute
    employeeNumber: employeeNumber, // <-- ADDED: employeeNumber attribute
    objectClass: ["top", "person", "organizationalPerson", "user"],
  };

  // Create the LDAP client and set up the connection
  const client = ldap.createClient({
    url: serverURL,
    reconnect: true,
  });

  // Add a listener to handle client errors and prevent crashes
  client.on('error', (err) => {
    console.error('LDAP client error:', err.message);
  });


  // Start the LDAP operation chain
  client.bind(
    process.env.AD_BIND_DN, // Bind DN from environment variables
    process.env.AD_BIND_PASSWORD, // Bind password from environment variables
    (bindErr) => {
      if (bindErr) {
        console.error("LDAP bind error:", bindErr.message);
        client.unbind(() => {}); // Attempt to unbind even on error
        // Log bind failure
        const logData = {
          adServer: adname,
          actionType: "single_create",
          status: "failed",
          createdBy: createdBy, // <-- ADDED
          report: {
              user: { fullName, userLogonName, organizationalUnit }, // <--- MODIFIED
              reason: `LDAP bind error: ${bindErr.message}`
          },
          message: "Failed to authenticate with the Active Directory server.",
        };
        saveLogEntry(logData);
        return res.status(500).json({
          message: "Failed to authenticate with the Active Directory server.",
        });
      }

      // If bind is successful, attempt to add the new user
      // Use the corrected ouName in the userDN
      const userDN = `cn=${fullName},ou=${ouName},${baseDN}`;
      client.add(userDN, newUser, (addErr) => {
        if (addErr) {
          console.error("LDAP add error:", addErr.message);
          // Log user creation failure
          const logData = {
            adServer: adname,
            actionType: "single_create",
            status: "failed",
            createdBy: createdBy, // <-- ADDED
            report: {
                user: { fullName, userLogonName, organizationalUnit }, // <--- MODIFIED
                reason: `Failed to create user: ${addErr.message}`
            },
            message: `Failed to create user: ${addErr.message}`,
          };
          saveLogEntry(logData);
          client.unbind(() => {});
          // Return a specific error message from the LDAP server
          return res.status(500).json({
            message: `Failed to create user: ${addErr.message}`,
          });
        }

        console.log("User added successfully:", userDN);
        const logData = {
          adServer: adname,
          actionType: "single_create",
          status: "success",
          createdBy: createdBy, // <-- ADDED
          report: {
              user: { fullName, userLogonName, organizationalUnit }, // <--- MODIFIED
              reason: "User created successfully."
          },
          message: "User created successfully in Active Directory.",
        };
        saveLogEntry(logData);
        // Send a success response to the client
        res.status(200).json({
          message: "User created successfully in Active Directory.",
        });

        // Disconnect from the LDAP server after all operations are complete
        client.unbind((unbindErr) => {
          if (unbindErr) {
            console.error("LDAP unbind error:", unbindErr.message);
          } else {
            console.log("LDAP connection unbound successfully.");
          }
        });
      });
    }
  );
});

router.post("/ad-bulk-create-users/:adname", upload.single("usersCsv"), async (req, res) => {
  // Validate that a file was uploaded
  if (!req.file) {
      return res.status(400).json({ message: "No CSV file uploaded." });
  }
  // Extract the createdBy value from the uploaded form data
  const { createdBy } = req.body; // <-- ADDED
  // Define server-specific configuration
  let baseDN;
  let serverURL;

  const { adname } = req.params;
  switch (adname) {
      case "kgn-dc01":
          serverURL = "ldap://kgn-dc01";
          baseDN = "dc=kgnext,dc=in";
          break;
      default:
          return res.status(400).json({
              message: "Invalid Active Directory server name provided.",
          });
  }

  // Create an array to store the results of each user creation attempt
  const creationResults = [];
  const processedUsers = [];
  
  // Create a readable stream from the uploaded file's buffer
  const bufferStream = new stream.PassThrough();
  bufferStream.end(req.file.buffer);

  // Parse the CSV file asynchronously
  bufferStream
      .pipe(csv())
      .on("data", (data) => {
          // Push each parsed row into our processedUsers array
          processedUsers.push(data);
      })
      .on("end", async () => {
          // === Make the .on("end", ...) callback an async function ===
          
          // Create a single LDAP client for all operations to reduce overhead
          const client = ldap.createClient({
              url: serverURL,
              reconnect: true,
          });

          try {
              // Bind to the AD server once at the beginning
              await new Promise((resolve, reject) => {
                  client.bind(process.env.AD_BIND_DN, process.env.AD_BIND_PASSWORD, (bindErr) => {
                      if (bindErr) return reject(bindErr);
                      resolve();
                  });
              });

              // Process each user sequentially to avoid overwhelming the LDAP server
              for (const userData of processedUsers) {
                  // Validate required fields for the current user
                  // ADDED: Destructure the new fields: mail, mobile, and employeeNumber.
                  const { firstName, lastName, fullName, userLogonName, password, organizationalUnit, mail, mobile, employeeNumber } = userData;

                  if (!firstName || !lastName || !fullName || !userLogonName || !password || !organizationalUnit) {
                      creationResults.push({
                          user: { ...userData, organizationalUnit }, // <--- MODIFIED
                          status: "failed",
                          reason: "Missing one or more required fields.",
                      });
                      continue; // Skip to the next user in the loop
                  }
                  
                  const samAccountName = userLogonName.split("@")[0];

                  // === New Logic: Proactive Duplicate Check ===
                  let userExists = false;
                  try {
                      const searchOptions = {
                          scope: "sub",
                          filter: `(&(|(sAMAccountName=${samAccountName})(userPrincipalName=${userLogonName}))(objectClass=user))`,
                          attributes: ["dn"],
                      };
                      
                      const searchPromise = new Promise((resolve, reject) => {
                          client.search(baseDN, searchOptions, (err, res) => {
                              if (err) return reject(err);
                              
                              let foundEntry = false;
                              res.on("searchEntry", () => {
                                  foundEntry = true;
                              });
                              res.on("end", (result) => {
                                  if (result.status === 0) {
                                      resolve(foundEntry);
                                  } else {
                                      reject(new Error("LDAP search failed with non-zero status."));
                                  }
                              });
                              res.on("error", (searchErr) => {
                                  reject(searchErr);
                              });
                          });
                      });

                      userExists = await searchPromise;
                      
                  } catch (error) {
                      console.error(`Error during duplicate check for ${userLogonName}:`, error.message);
                      creationResults.push({
                          user: { fullName, userLogonName, organizationalUnit }, // <--- MODIFIED
                          status: "failed",
                          reason: "Failed to check for user existence. " + error.message,
                      });
                      continue; // Skip to next user
                  }

                  if (userExists) {
                      creationResults.push({
                          user: { fullName, userLogonName, organizationalUnit }, // <--- MODIFIED
                          status: "failed",
                          reason: "User already exists.",
                      });
                      console.log(`Skipped user: ${userLogonName} (Already exists)`);
                      continue; // Skip to the next user
                  }

                  // === End of New Logic ===

                  try {
                      // Extract the OU name from the DN
                      const ouName = getOUNameFromDN(organizationalUnit);
                      if (!ouName) {
                          throw new Error("Invalid Organizational Unit provided.");
                      }

                      // Define the new user object
                      // ADDED: Map the new fields to LDAP attributes.
                      const newUser = {
                          cn: fullName,
                          sn: lastName,
                          givenName: firstName,
                          sAMAccountName: samAccountName,
                          userPrincipalName: userLogonName,
                          userPassword: password,
                          objectClass: ["top", "person", "organizationalPerson", "user"],
                          // --- ADDED NEW FIELDS ---
                          mail: mail || undefined, // Set to undefined if empty to avoid LDAP errors
                          mobile: mobile || undefined,
                          employeeNumber: employeeNumber || undefined,
                          // --- END OF NEW FIELDS ---
                      };

                      // Attempt to add the new user
                      const userDN = `cn=${fullName},ou=${ouName},${baseDN}`;
                      await new Promise((resolve, reject) => {
                          client.add(userDN, newUser, (addErr) => {
                              if (addErr) return reject(addErr);
                              resolve();
                          });
                      });

                      // If the promise resolves, it means the user was added successfully
                      creationResults.push({

                          user: { fullName, userLogonName, organizationalUnit }, // <--- MODIFIED
                          status: "success",
                          reason: "User created successfully.",
                      });
                      console.log(`Successfully created user: ${userLogonName}`);

                  } catch (error) {
                      // If the user creation failed
                      creationResults.push({
                          user: { fullName, userLogonName, organizationalUnit }, // <--- MODIFIED
                          status: "failed",
                          reason: error.message || "An unknown error occurred.",
                      });
                      console.error(`Failed to create user: ${userLogonName} - ${error.message}`);
                  }
              }
          } catch (bindError) {
              console.error("LDAP bind failed:", bindError.message);
              
              // Log bind failure for bulk operation
              const logData = {
                  adServer: adname,
                  actionType: "bulk_create",
                  status: "failed",
                  createdBy: createdBy, // <-- ADDED
                  totalUsers: processedUsers.length,
                  processedUsers: 0,
                  successCount: 0,
                  failureCount: processedUsers.length,
                  report: { error: bindError.message },
                  message: "Failed to connect to Active Directory. Please check credentials.",
              };
              await saveLogEntry(logData);

              return res.status(500).json({
                  message: "Failed to connect to Active Directory. Please check credentials.",
                  error: bindError.message,
              });
          } finally {
              client.unbind(() => {
                  console.log("LDAP client unbound.");
              });
              
              const createdUsers = creationResults.filter(result => result.status === "success").length;
              const failedUsers = creationResults.filter(result => result.status === "failed").length;
              const totalUsers = processedUsers.length;
              
              const logData = {
                  adServer: adname,
                  actionType: "bulk_create",
                  status: failedUsers > 0 ? "failed" : "success",
                  createdBy: createdBy, // <-- ADDED
                  totalUsers: totalUsers,
                  processedUsers: creationResults.length,
                  successCount: createdUsers,
                  failureCount: failedUsers,
                  report: creationResults,
                  message: "Bulk creation process completed.",
              };
              
              // It is correct to await this here
              await saveLogEntry(logData);

              if (!res.headersSent) {
                  let finalMessage;
                  const skippedUsers = creationResults.filter(result => result.status === "skipped").length;
                  
                  if (failedUsers > 0) {
                      finalMessage = `Bulk creation failed: ${failedUsers} of ${totalUsers} user accounts could not be created. Please review the report for details.`;
                  } else if (skippedUsers > 0) {
                      finalMessage = `Bulk creation completed with warnings: ${skippedUsers} of ${totalUsers} user accounts were not created as they already exist.`;
                  } else {
                      finalMessage = `Bulk user creation process completed successfully. All ${totalUsers} user accounts were created.`;
                  }
                  
                  res.locals.finalMessage = finalMessage;
                  res.status(200).json({
                      message: finalMessage,
                      report: creationResults,
                  });
              }
          }
      })
      .on("error", async (error) => {
          // === Make the .on("error", ...) callback an async function ===
          console.error("CSV parsing error:", error);
          
          // Log the failure to MongoDB
          const logData = {
              adServer: adname,
              actionType: "bulk_create",
              status: "failed",
              totalUsers: 0,
              processedUsers: 0,
              successCount: 0,
              failureCount: 0,
              report: { error: error.message },
              message: "Failed to parse the uploaded CSV file.",
          };

          // It is correct to await this here
          await saveLogEntry(logData);
          
          res.status(500).json({
              message: "Failed to parse the uploaded CSV file.",
              error: error.message,
          });
      });
});

router.get("/ad-ouUsers/:adname", (req, res) => {
  let baseDN = "";
  let bindDN = "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com";
  let bindPassword = "CoxatLb2S6gN#i";

  let client;

  const { adname } = req.params;
  const { ou } = req.query;
  // const { skip = 0, limit = 10 } = req.query; // Extract skip and limit from query, with defaults

  // selectAdConfig(adname);

  // if (adname === "kgn-dc01") {
  //   baseDN = `ou=${ou},DC=kggroup,DC=com`;
  //   client = ldap.createClient({ url: "ldap://kgn-dc01", reconnect: true });
  // }

  if (adname === "DC01.kggroup.com") {
    baseDN = `ou=${ou},DC=kggroup,DC=com`;
    client = ldap.createClient({
      url: "ldap://DC01.kggroup.com",
      reconnect: true,
    });
  }

  client.bind(bindDN, bindPassword, (err) => {
    if (err) {
      console.error("LDAP bind error:", err);
      return res.status(500).json({ error: "Failed to bind to LDAP" });
    }

    const opts = {
      filter:
        "(|(&(objectClass=user)(objectCategory=person))(objectClass=group))",
      scope: "sub",
      attributes: [
        "sAMAccountName",
        "cn",
        "mail",
        "distinguishedName",
        "userPrincipalName",
        "objectClass",
        "member",
        "lastLogonTimestamp",
        "whenCreated",
        "whenChanged",
        "badPasswordTime",
        "badPwdCount",
      ],
    };

    client.search(baseDN, opts, (err, searchResult) => {
      if (err) {
        console.error("LDAP search error:", err);
        return res.status(500).json({ error: "Failed to search LDAP" });
      }

      const users = [];
      searchResult.on("searchEntry", (entry) => {
        // Extract attributes from the entry and store them in an object
        const user = {};
        entry.attributes.forEach((attr) => {
          user[attr.type] =
            attr.values.length === 1 ? attr.values[0] : attr.values.join(", "); // Store the attribute values dynamically
        });

        user["lastLogonTimestamp"] = convertADTimestamp(
          user["lastLogonTimestamp"]
        );
        if (user["badPasswordTime"] !== "0") {
          user["badPasswordTime"] = convertADTimestamp(user["badPasswordTime"]);
        } else {
          user["badPasswordTime"] = "Never";
        }
        user["whenCreated"] = convertISO8601Timestamp(user["whenCreated"]);
        user["whenChanged"] = convertISO8601Timestamp(user["whenChanged"]);

        if (user.objectClass && user.objectClass.includes("group")) {
          user.type = "group";
          if (user.member) {
            user.members = user.member.split(", "); // Split DN list into array
          }
        } else if (user.objectClass && user.objectClass.includes("user")) {
          user.type = "user";
        }
        // Add user details to the array
        users.push(user);
      });

      searchResult.on("end", () => {
        if (users.length === 0) {
          return res.status(404).json({ message: "No users found" });
        }

        // Pagination logic
        // const totalUsers = users.length; // Total number of users
        // const skipNum = parseInt(skip, 10); // Convert skip to an integer
        // const limitNum = parseInt(limit, 10); // Convert limit to an integer
        // const paginatedUsers = users.slice(skipNum, skipNum + limitNum); // Apply skip and limit

        res.status(200).json({
          // serverName: "kgn-dc01.kgnext.in",
          // serverIP: "kgn-dc01",
          port: 389,
          // totalUsers, // Send the total user count for pagination
          users: users, // Send paginated data
        });
      });

      searchResult.on("error", (error) => {
        console.error("LDAP search stream error:", error);
        res.status(500).json({ error: "Error during LDAP search stream" });
      });
    });
  });
});


router.post('/check-ad-user', async (req, res) => {
  const { upn } = req.body;

  if (!upn) {
    return res.status(400).json({ error: 'UPN is required in the request body.' });
  }

  const aactiveDirectory = new ActiveDirectory(config);

  try {
    aactiveDirectory.findUser(upn, (err, user) => {
      if (err) {
        console.error('Error searching for user:', err);
        return res.status(500).json({ error: 'An error occurred while searching for the user.' });
      }

      if (!user) {
        return res.status(404).json({ message: `User not found.` });
      }

      return res.status(200).json({ message: `User found.` });
    });
  } catch (error) {
    console.error('Unexpected error:', error);
    res.status(500).json({ error: 'An unexpected error occurred.' });
  }
});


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



router.post('/reset-password', async (req, res) => {
  const { upn, newPassword, email } = req.body; // Added email field

  if (!upn || !newPassword || !email) {
    return res.status(400).json({ error: 'Missing required fields: upn, newPassword, or email' });
  }

  const userDN = await getUserDN(upn);
  console.log("userDN ---> ", userDN);

  if (!userDN) {
    console.error("User DN not found for:", upn);

    // Log the failed attempt in the database
    const failedLog = new PsswordResetLogFailure({
      email: email,
      upn: upn,
      status: "Failed",
      reason: "User DN not found",
      userDn:userDN
    });
    await failedLog.save();

    return res.status(404).json({ error: "User not found in Active Directory" });
  }

  const client = ldap.createClient({
    url: "ldaps://DC01.kggroup.com:636",
    reconnect: true,
    tlsOptions: {
      rejectUnauthorized: false
    }
  });

  const encodePassword = (password) => {
    return Buffer.from(`"${password}"`, 'utf16le');
  };

  const newPasswordBuffer = encodePassword(newPassword);

  client.bind("CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com", "CoxatLb2S6gN#i", (err) => {
    if (err) {
      console.error('Error binding to LDAP:', err);
      const failedLog = new PsswordResetLogFailure({
        email: email,
        upn: upn,
        status: "Failed",
        reason: "LDAP Bind Failed",
        userDn:userDN
      });
      failedLog.save();
      return res.status(500).json({ message: 'LDAP bind failed', error: err });
    }

    const change = new ldap.Change({
      operation: 'replace',
      modification: new ldap.Attribute({
        type: 'unicodePwd',
        values: [newPasswordBuffer]
      })
    });

    client.modify(userDN, change, async (modifyErr) => {
      if (modifyErr) {
        console.error(`Failed to reset password for user ${upn}:`, modifyErr);

        const failedLog = new PsswordResetLogFailure({
          email: email,
          upn: upn,
          status: "Failed",
          reason: modifyErr.lde_message,
          userDn:userDN
        });
        await failedLog.save();

        return res.status(500).json({
          error: `Failed to reset password for user ${upn}: ${modifyErr.lde_message}`
        });
      }

      console.log(`Password successfully reset for user ${upn}`);

      // Save password reset log to the database
      try {
        const passwordResetLog = new PasswordResetLog({
          email: email,
          upn: upn,
        });
        await passwordResetLog.save(); // Save the log to MongoDB
        console.log("Password reset log saved successfully.");
      } catch (logErr) {
        console.error("Error saving password reset log:", logErr);
        return res.status(500).json({ error: 'Failed to save password reset log', details: logErr });
      }

      // Send email notification
      try {
        await sendEmailNotification(email, upn);
        console.log(`Email sent successfully to ${email}`);
      } catch (emailErr) {
        console.error('Error sending email notification:', emailErr);
        return res.status(500).json({
          error: `Password reset was successful, but failed to send email notification: ${emailErr.message}`
        });
      }

      res.status(200).json({ message: `Password successfully reset for user ${upn}` });

      // Unbind from the LDAP server
      client.unbind((unbindErr) => {
        if (unbindErr) {
          console.error('Error unbinding from LDAP:', unbindErr);
        }
      });
    });
  });
});

// GET endpoint to retrieve password reset logs
router.get('/password-reset-logs', async (req, res) => {
  const domain = req.query.domain || 'kggroup.com';  // default domain for filtering secondary logs

  try {
    // Primary: fetch all (no filter)
    const PrimaryLogs = await PasswordResetLog.find();

    // Secondary: apply UPN domain filter
    // const SecondaryLogs = await SecondaryPasswordResetLog.find({
    //   upn: { $regex: `@${domain}$`, $options: 'i' }
    // });

    // Combine and sort
    const combinedLogs = [...PrimaryLogs];
    combinedLogs.sort((a, b) => new Date(b.resetDate) - new Date(a.resetDate));

    res.status(200).json(combinedLogs);
  } catch (error) {
    console.error('Error fetching password reset logs:', error);
    res.status(500).json({ error: 'Failed to retrieve password reset logs' });
  }
});


router.get('/password-reset-failure-logs', async (req, res) => {
  const domain = req.query.domain || 'kggroup.com'; // default filter domain for secondary DB

  try {
    // Fetch from primary DB (no domain filter)
    const primaryLogs = await PsswordResetLogFailure.find();

    // Fetch from secondary DB (with domain filter)
    // const secondaryLogs = await SecondaryPasswordResetFailureLog.find({
    //   upn: { $regex: `@${domain}$`, $options: 'i' }
    // });

    // Merge and sort
    const combinedLogs = [...primaryLogs];
    combinedLogs.sort((a, b) => new Date(b.resetDate) - new Date(a.resetDate));

    res.status(200).json(combinedLogs);
  } catch (error) {
    console.error('Error fetching failure password reset logs:', error);
    res.status(500).json({ error: 'Failed to retrieve failure password reset logs' });
  }
});

// GET endpoint to retrieve password reset logs
// router.get('/password-reset-logs', async (req, res) => {
//   try {
//     const logs = await PasswordResetLog.find().sort({ resetDate: -1 });  // Sort by most recent first
//     res.status(200).json(logs);
//   } catch (error) {
//     console.error('Error fetching password reset logs:', error);
//     res.status(500).json({ error: 'Failed to retrieve password reset logs' });
//   }
// });

// router.get('/password-reset-failure-logs', async (req, res) => {
//   try {
//     const logs = await FailurePasswordResetLog.find().sort({ resetDate: -1 });  // Sort by most recent first
//     res.status(200).json(logs);
//   } catch (error) {
//     console.error('Error fetching password reset logs:', error);
//     res.status(500).json({ error: 'Failed to retrieve password reset logs' });
//   }
// });


// Routes

// 1. Add a new domain
router.post("/create-domains", async (req, res) => {
  try {
    const { domain } = req.body;
    if (!domain) return res.status(400).json({ message: "Domain name is required" });

    const newDomain = new Domains({ name: domain });
    await newDomain.save();
    res.status(201).json({ message: "Domain added successfully" });
  } catch (error) {
    if (error.code === 11000) {
      res.status(409).json({ message: "Domain already exists" });
    } else {
      res.status(500).json({ message: "Error adding domain", error });
    }
  }
});

// 2. Fetch all domains
router.get("/create-domains", async (req, res) => {
  try {
    const domains = await Domains.find().select("name -_id");
    res.json({ domains: domains.map((d) => d.name) });
  } catch (error) {
    res.status(500).json({ message: "Error fetching domains", error });
  }
});


// Route to delete a specific domain
router.delete("/create-domains", async (req, res) => {
  const { domain } = req.body; // Expecting domain name in the request body

  if (!domain) {
    return res.status(400).json({ message: "Domain name is required." });
  }

  try {
    // Check if the domain exists
    const existingDomain = await Domains.findOne({ name: domain });

    if (!existingDomain) {
      return res.status(404).json({ message: "Domain not found." });
    }

    // Delete the domain
    await Domains.deleteOne({ name: domain });

    res.json({ message: `Domain '${domain}' deleted successfully.` });
  } catch (error) {
    res.status(500).json({ message: "Error deleting domain", error });
  }
});



// 3. Fetch selected domains
router.get("/selected-domains", async (req, res) => {
  try {
    const selectedDomains = await SelectedDomains.findOne();
    if (!selectedDomains) {
      return res.json({ selectedDomains: [] });
    }
    res.json({ selectedDomains: selectedDomains.domains });
  } catch (error) {
    res.status(500).json({ message: "Error fetching selected domains", error });
  }
});

// 4. Update selected domains
router.post("/selected-domains", async (req, res) => {
  try {
    const { selectedDomains } = req.body;
    if (!Array.isArray(selectedDomains)) {
      return res.status(400).json({ message: "Selected domains should be an array" });
    }

    let selected = await SelectedDomains.findOne();
    if (!selected) {
      selected = new SelectedDomains({ domains: selectedDomains });
    } else {
      selected.domains = selectedDomains;
    }
    await selected.save();
    res.json({ message: "Selected domains updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error updating selected domains", error });
  }
});


router.get('/AddADUser-single-bulk-logs', async (req, res) => {
  try {
      // Find all log documents in the collection
      // .sort({ timestamp: -1 }) sorts the documents by the 'timestamp' field
      // in descending order, returning the newest logs first.
      const logs = await Log.find().sort({ timestamp: -1 });
      
      // Send the logs back as a JSON response
      res.status(200).json(logs);

  } catch (error) {
      console.error("Error fetching logs from MongoDB:", error.message);
      // Send a 500 Internal Server Error status with a descriptive message
      res.status(500).json({
          message: "Failed to fetch logs.",
          error: error.message
      });
  }
});


router.post("/create-ou/:adname", async (req, res) => {
  const { ouName, parentOu } = req.body;
  const { adname } = req.params;

  if (!ouName) {
    return res.status(400).json({ error: "OU name is required" });
  }

  // 🔹 Define server-specific configuration
  let baseDN;
  let serverURL;

  switch (adname) {
    case "kgn-dc01":
      serverURL = "ldap://kgn-dc01";
      baseDN = "dc=kgnext,dc=in";
      break;
    default:
      return res.status(400).json({
        message: "Invalid Active Directory server name provided.",
      });
  }

  const client = ldap.createClient({
    url: serverURL,
    reconnect: true,
  });

  try {
    // 🔹 Bind to AD
    await new Promise((resolve, reject) => {
      client.bind(
        process.env.AD_BIND_DN,
        process.env.AD_BIND_PASSWORD,
        (err) => {
          if (err) return reject(err);
          resolve();
        }
      );
    });

    // 🔹 Construct DN for new OU
    let dn;
    if (parentOu) {
      dn = `OU=${ouName},${parentOu}`;
    } else {
      dn = `OU=${ouName},${baseDN}`;
    }

    // 🔹 Check if OU already exists
    const searchOptions = {
      scope: "sub",
      filter: `(ou=${ouName})`,
      attributes: ["ou"],
    };

    const searchBase = parentOu ? parentOu : baseDN;

    const exists = await new Promise((resolve, reject) => {
      client.search(searchBase, searchOptions, (err, resSearch) => {
        if (err) return reject(err);

        let found = false;
        resSearch.on("searchEntry", () => {
          found = true;
        });
        resSearch.on("error", (err) => reject(err));
        resSearch.on("end", () => resolve(found));
      });
    });

    if (exists) {
      return res.status(400).json({
        success: false,
        message: `OU '${ouName}' already exists.`,
      });
    }

    // 🔹 OU attributes
    const entry = {
      objectClass: ["top", "organizationalUnit"],
      ou: ouName,
      description: `Organizational Unit for ${ouName}`,
    };

    // 🔹 Add OU
    await new Promise((resolve, reject) => {
      client.add(dn, entry, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    // 🔹 If parentOu exists → send only the first term after "="
    let parentDisplay = null;
    if (parentOu) {
      const firstTerm = parentOu.split(",")[0]; // e.g. "OU=ParentOU"
      parentDisplay = firstTerm.split("=")[1];  // take only "ParentOU"
    }

    res.status(200).json({
      success: true,
      message: parentDisplay
        ? `OU '${ouName}' created successfully inside '${parentDisplay}'.`
        : `OU '${ouName}' created successfully in root.`,
      ou: ouName, // ✅ return only OU name
    });
  } catch (error) {
    console.error("Error creating OU:", error.message);
    res
      .status(500)
      .json({ error: error.message || "OU creation failed", details: error.message });
  } finally {
    client.unbind(() => {
      console.log("LDAP client unbound.");
    });
  }
});

router.post("/create-group/:adname", async (req, res) => {
  const { groupName, parentOu } = req.body;
  const { adname } = req.params;

  if (!groupName) {
    return res.status(400).json({ error: "Group name is required" });
  }

  // 🔹 Define server-specific configuration
  let baseDN;
  let serverURL;

  switch (adname) {
    case "kgn-dc01":
      serverURL = "ldap://kgn-dc01";
      baseDN = "dc=kgnext,dc=in";
      break;
    default:
      return res.status(400).json({
        message: "Invalid Active Directory server name provided.",
      });
  }

  const client = ldap.createClient({
    url: serverURL,
    reconnect: true,
  });

  try {
    // 🔹 Bind to AD
    await new Promise((resolve, reject) => {
      client.bind(
        process.env.AD_BIND_DN,
        process.env.AD_BIND_PASSWORD,
        (err) => {
          if (err) return reject(err);
          resolve();
        }
      );
    });

    // 🔹 Determine parent DN
    let parentDN;
    if (parentOu) {
      // e.g. "OU=IT,OU=Departments"
      parentDN = parentOu;
    } else {
      // ✅ No parentOu → try OU=Groups → else fallback CN=Users
      const hasGroupsOU = await new Promise((resolve) => {
        const searchOptions = {
          scope: "sub",
          filter: "(ou=Groups)",
          sizeLimit: 1,
        };
        client.search(baseDN, searchOptions, (err, resSearch) => {
          if (err) return resolve(false);
          let found = false;
          resSearch.on("searchEntry", () => (found = true));
          resSearch.on("end", () => resolve(found));
        });
      });

      parentDN = hasGroupsOU
        ? `OU=Groups,${baseDN}`
        : `CN=Users,${baseDN}`;
    }

    // 🔹 Final group DN
    const dn = `CN=${groupName},${parentDN}`;

    // 🔹 Group attributes (for AD)
    const entry = {
      cn: groupName,
      objectClass: ["top", "group"],
      sAMAccountName: groupName,
      description: `Security group for ${groupName}`,
    };

    // 🔹 Check if group already exists
    const exists = await new Promise((resolve, reject) => {
      const searchOptions = {
        scope: "sub",
        filter: `(cn=${groupName})`,
        attributes: ["cn"],
      };
      client.search(parentDN, searchOptions, (err, resSearch) => {
        if (err) return reject(err);
        let found = false;
        resSearch.on("searchEntry", () => (found = true));
        resSearch.on("end", () => resolve(found));
        resSearch.on("error", (err) => reject(err));
      });
    });

    if (exists) {
      return res.status(400).json({
        success: false,
        message: `Group '${groupName}' already exists.`,
      });
    }

    // 🔹 Add group
    await new Promise((resolve, reject) => {
      client.add(dn, entry, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    // 🔹 For response clarity → show only the immediate parent container
    let parentDisplay = null;
    if (parentOu) {
      parentDisplay = parentOu.split(",")[0].split("=")[1]; // e.g. IT from OU=IT,OU=Departments
    } else {
      parentDisplay = parentDN.split(",")[0].split("=")[1]; // Groups or Users
    }

    res.status(200).json({
      success: true,
      message: `Group '${groupName}' created successfully inside '${parentDisplay}'.`,
      group: groupName,
    });
  } catch (error) {
    console.error("Error creating group:", error);
    res.status(500).json({
      error: error.message || "Group creation failed",
      details: error.message,
    });
  } finally {
    client.unbind(() => {
      console.log("LDAP client unbound.");
    });
  }
});


module.exports = router;