// const express = require("express");
// const router = express.Router();
// const Otp = require("../models/Otp");
// const validator = require("validator");
// const nodemailer = require("nodemailer");
// require("dotenv").config();
// const ActiveDirectory = require("activedirectory2")

// const config = {
//   url: "ldap://DC01.kggroup.com",
//   baseDN: "dc=kggroup,dc=com",
//   username: "dev-ldap@kggroup.com",
//   password: `CoxatLb2S6gN#i`,
//   // bindDN: "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com",
// };


// const generateOTP = () => {
//     return Math.floor(100000 + Math.random() * 900000).toString(); // Generates a 6-digit OTP
//   };

//   // const transporter = nodemailer.createTransport({
//   //   service: process.env.EMAIL_SERVICE, // You can use other services like Yahoo, Outlook, etc.
//   //   auth: {
//   //     user: process.env.EMAIL_USER, // Your email address
//   //     pass: process.env.EMAIL_PASS, // Your email password or app-specific password
//   //   },
//   // });
//   const transporter = nodemailer.createTransport({
//   host: process.env.ZIMBRA_HOST_IP,
//   port: process.env.ZIMBRA_PORT,
//   secure: false,
//   auth: {
//     user: process.env.ZIMBRA_USER,
//     pass: process.env.ZIMBRA_PASS
//   },
//   tls: {
//     rejectUnauthorized: false
//   }
// });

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
  

// router.post("/send-otp", async (req, res) => {
//   const { email, username,upn } = req.body;

//   if (!email || !validator.isEmail(email)) {
//     return res.status(400).send("Invalid email format");
//   }

//   try {
//     // Generate OTP and expiry time
//     const userDn = getUserDN(upn)
//     console.log("userDn otp --> ",userDn)
//     const otp = generateOTP();
//     const otpExpiry = new Date(Date.now() + 1 * 60000); // Valid for 1 minutes

//     // Check if OTP already exists for the email and update it
//     const existingOtp = await Otp.findOne({ email });
//     if (existingOtp) {
//       existingOtp.otp = otp;
//       existingOtp.otpExpiry = otpExpiry;
//       await existingOtp.save();
//     } else {
//       // Create a new OTP record if it doesn't exist
//       const newOtp = new Otp({ email, username, otp, otpExpiry });
//       await newOtp.save();
//     }

//     // Send OTP via email
//     const mailOptions = {
//       from: 'ADSelfServicePortal@kggroup.in',
//       to: email,
//       subject: "Security Code for Password Reset Verification",
//       text: `Hello ${email}! Please find the OTP ${otp} for updating password for your Domain account ${upn}.`,
//     };

//     transporter.sendMail(mailOptions, (error, info) => {
//       if (error) {
//         console.error("Error sending email:", error);
//         return res.status(500).send("Failed to send OTP. Please try again.");
//       }
//       res.status(200).json({ message: "OTP has been sent to your email." ,success:true});
//     });
//   } catch (error) {
//     console.error("Error processing OTP request:", error);
//     // res.status(500).send("An error occurred. Please try again.");
//     res.status(200).json({ message: "An error occurred. Please try again." ,success:false});
//   }
// });

// router.post("/verify-otp", async (req, res) => {
//   const { email, otp } = req.body;

//   if (!email || !otp) {
//     return res.status(400).json({ message: "Email and OTP are required.",success:false });
//   }

//   try {
//     // Find the OTP record for the provided email
//     const otpRecord = await Otp.findOne({ email });

//     if (!otpRecord) {
//       return res.status(404).json({ message: "OTP record not found.",success:false });
//     }

//     // Check if the OTP has expired
//     if (new Date() > otpRecord.otpExpiry) {
//       return res.status(400).json({ message: "OTP has expired.",success:false });
//     }

//     // Verify if the provided OTP matches the stored one
//     if (otpRecord.otp === otp) {
//       // Clear the OTP record after successful verification
//       await Otp.deleteOne({ email });

//       return res.status(200).json({ message: "OTP verified successfully.",success:true });
//     } else {
//       return res.status(400).json({ message: "Invalid OTP.",success:false });
//     }
//   } catch (error) {
//     console.error("Error verifying OTP:", error);
//     return res.status(500).json({ message: "Error verifying OTP.",success:false });
//   }
// });

// module.exports = router;



const express = require("express");
const router = express.Router();
const Otp = require("../models/Otp");
const validator = require("validator");
const nodemailer = require("nodemailer");
require("dotenv").config();
const ActiveDirectory = require("activedirectory2")

const config = {
  url: "ldap://DC01.kggroup.com",
  baseDN: "dc=kggroup,dc=com",
  username: "dev-ldap@kggroup.com",
  password: `CoxatLb2S6gN#i`,
  // bindDN: "CN=DEV-LDAP,OU=KG NEXT,DC=kggroup,DC=com",
};


const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString(); // Generates a 6-digit OTP
  };

  // const transporter = nodemailer.createTransport({
  //   service: process.env.EMAIL_SERVICE, // You can use other services like Yahoo, Outlook, etc.
  //   auth: {
  //     user: process.env.EMAIL_USER, // Your email address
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
  

router.post("/send-otp", async (req, res) => {
  const { email, username,upn } = req.body;

  if (!email || !validator.isEmail(email)) {
    return res.status(400).send("Invalid email format");
  }

  try {
    // Generate OTP and expiry time
    const userDn = getUserDN(upn)
    console.log("userDn otp --> ",userDn)
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 3 * 60000); // Valid for 1 minutes

    // Check if OTP already exists for the email and update it
    const existingOtp = await Otp.findOne({ email });

    if (existingOtp) {
      existingOtp.set({ otp, otpExpiry }); // safer way to update fields
      await existingOtp.save();
    } else {
      const newOtp = new Otp({ email, username, otp, otpExpiry });
      await newOtp.save();
    }


//  await Otp.updateOne(
//       { email, username },                // ← filter by both
//       { $set: { otp, otpExpiry } },       // ← set new values
//       { upsert: true, new: true }         // ← create if not exist
//     );
    

    // Send OTP via email
    const mailOptions = {
      from: 'ADSelfServicePortal@kggroup.in',
      to: email,
      subject: "Security Code for Password Reset Verification",
      html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Password Reset Verification - KGGROUP</title>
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
      <h1 class="header-title">AD Self Service Portal</h1>
    </div>

    <div class="content">
      <div class="icon-container">
        <div class="emoji-icon">🔒</div>
      </div>

      <h1 class="title">Password Reset Verification</h1>

      <div class="user-greeting">
        Hello <strong id="username">${email}</strong>,
      </div>

      <p class="description">
       You have requested to reset your password for your domain account <strong>${upn}</strong>. Please use the verification code below to complete the password reset process.
      </p>

      <div class="otp-section">
        <div class="otp-label">Verification Code</div>
        <div class="otp-code" id="otpDisplay">${otp}</div>
        <div class="timer-warning">
          <span class="timer-icon">⏱️</span>
          Expires in 3 minutes
        </div>
      </div>
    </div>

    <div class="footer">
      <div class="company-name">KGGROUP AD Self Service Portal</div>
      <p>This is an automated message. Please do not reply to this email.</p>
      <div class="no-reply">
        © 2024 KGNext. All rights reserved.<br/>
        Secure access management solutions.
      </div>
    </div>
  </div>
</body>
</html>
`,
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
        return res.status(500).send("Failed to send OTP. Please try again.");
      }
      res.status(200).json({ message: "OTP has been sent to your email." ,success:true});
    });
  } catch (error) {
    console.error("Error processing OTP request:", error);
    // res.status(500).send("An error occurred. Please try again.");
    res.status(200).json({ message: "An error occurred. Please try again." ,success:false});
  }
});


// router.post("/verify-otp", async (req, res) => {
//   const { email, username, otp } = req.body;

//   // 1) Basic validation
//   if (!email || !username || !otp) {
//     return res
//       .status(400)
//       .json({ message: "Email, username and OTP are required.", success: false });
//   }

//   try {
//     // 2) Find the OTP record matching both email + username
//     const otpRecord = await Otp.findOne({ email, username });
//     if (!otpRecord) {
//       return res
//         .status(404)
//         .json({ message: "OTP record not found for that user.", success: false });
//     }

//     // 3) Check expiry
//     if (new Date() > otpRecord.otpExpiry) {
//       return res
//         .status(400)
//         .json({ message: "OTP has expired.", success: false });
//     }

//     // 4) Validate
//     if (otpRecord.otp !== otp) {
//       return res
//         .status(400)
//         .json({ message: "Invalid OTP.", success: false });
//     }

//     // 5) On success, delete that record (so you can’t reuse it)
//     await Otp.deleteOne({ email, username });

//     return res
//       .status(200)
//       .json({ message: "OTP verified successfully.", success: true });
//   } catch (error) {
//     console.error("Error verifying OTP:", error);
//     return res
//       .status(500)
//       .json({ message: "Error verifying OTP.", success: false });
//   }
// });

router.post("/verify-otp", async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ message: "Email and OTP are required.",success:false });
  }

  try {
    // Find the OTP record for the provided email
    const otpRecord = await Otp.findOne({ email });

    if (!otpRecord) {
      return res.status(404).json({ message: "OTP record not found.",success:false });
    }

    // Check if the OTP has expired
    if (new Date() > otpRecord.otpExpiry) {
      return res.status(400).json({ message: "OTP has expired.",success:false });
    }

    // Verify if the provided OTP matches the stored one
    if (otpRecord.otp === otp) {
      // Clear the OTP record after successful verification
      await Otp.deleteOne({ email });

      return res.status(200).json({ message: "OTP verified successfully.",success:true });
    } else {
      return res.status(400).json({ message: "Invalid OTP.",success:false });
    }
  } catch (error) {
    console.error("Error verifying OTP:", error);
    return res.status(500).json({ message: "Error verifying OTP.",success:false });
  }
});

module.exports = router;
