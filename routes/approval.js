// // routes/approval.js
// const express = require('express');
// const router = express.Router();
// const User = require('../models/User');
// const nodemailer = require("nodemailer");
// // Middleware to check if the user is authenticated
// const cors = require('cors');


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

// // Middleware
// const corsOptions = {
//     origin: ["http://172.30.6.7:3012","http://172.30.6.7:8083"],// Replace with the domain you want to allow
//     methods: ['GET', 'POST','PUT','DELETE'],
//     allowedHeaders: ["Content-Type", "Authorization"],
//     credentials: true,
// };
// router.use(cors(corsOptions));


// // Get all pending users
// router.get('/pending-users', async (req, res) => {
//     try {
//         const pendingUsers = await User.find({ isApproved: false });
//         res.json(pendingUsers);
//     } catch (error) {
//         console.error('Error fetching pending users:', error);
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// // Approve a user
// router.post('/approve-user', async (req, res) => {
//     const { username, email } = req.body;
//     try {
//         await User.updateOne({domainJoinUPN: username }, { isApproved: true });
//         await sendMail(
//             email,
//             "Domain Admin Account Creation Status - AD Service Portal KGGROUP",
//             `Hello, ${username}. Your Account has been created successfully! Admin Approved your account, now you can Login!`
//           );
//         res.json({ message: 'User approved successfully' });
//     } catch (error) {
//         console.error('Error approving user:', error);
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// // Reject a user
// router.post('/reject-user', async (req, res) => {
//     const { username } = req.body;
//     try {
//         await User.deleteOne({ domainJoinUPN: username  });
//         res.json({ message: 'User rejected successfully' });
//     } catch (error) {
//         console.error('Error rejecting user:', error);
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// module.exports = router;


// routes/approval.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const nodemailer = require("nodemailer");
// Middleware to check if the user is authenticated
const cors = require('cors');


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

// Middleware
const corsOptions = {
    origin: ["http://172.30.6.7:3012","http://172.30.6.7:8083"],// Replace with the domain you want to allow
    methods: ['GET', 'POST','PUT','DELETE'],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
};
router.use(cors(corsOptions));


// Get all pending users
router.get('/pending-users', async (req, res) => {
    try {
        const pendingUsers = await User.find({ isApproved: false });
        res.json(pendingUsers);
    } catch (error) {
        console.error('Error fetching pending users:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Approve a user
router.post('/approve-user', async (req, res) => {
    const { username, email } = req.body;
    try {
        await User.updateOne({domainJoinUPN: username }, { isApproved: true });
        await sendMail(
            email,
            "Domain Admin Account Creation Status - AD Service Portal KGGROUP",
            

            `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Admin Approved - KGGROUP</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      background-color: #f8fafc;
      padding: 20px;
      margin: 0;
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
      background-color: #10b981;
      text-align: center;
      padding: 40px 30px;
    }

    .logo-img-centered {
      width: 100px;
      height: auto;
      display: block;
      margin: 0 auto 16px;
    }

    welcome-title {
            color: #ffffff;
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

    .mail-icon {
      width: 80px;
      height: 80px;
      margin: 0 auto 30px;
      background-color: #f0fdf4;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid #bbf7d0;
      font-size: 32px;
      color: #10b981;
      font-weight: bold;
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

    .cta-section {
      text-align: center;
      margin: 40px 0;
      padding: 30px;
      background-color: #f0fdf4;
      border-radius: 12px;
      border: 1px solid #bbf7d0;
    }

    .cta-title {
      font-size: 20px;
      font-weight: 700;
      color: #065f46;
      margin-bottom: 8px;
    }

    .cta-description {
      color: #047857;
      font-size: 16px;
      margin-bottom: 25px;
      line-height: 1.5;
    }

    .login-button {
      display: inline-block;
      background-color: #10b981;
      color: white;
      padding: 14px 32px;
      border-radius: 10px;
      text-decoration: none;
      font-weight: 600;
      font-size: 16px;
    }

    .login-button:hover {
      background-color: #059669;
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
  </style>
</head>
<body>
  <div class="email-container">
    
    <!-- Header Section -->
    <div class="header">
      <img src="cid:kgisl_logo" alt="KGISL Logo" class="logo-img-centered" />
      <h1 class="welcome-title">Admin Approved Successfully!</h1>
      <p class="welcome-subtitle">AD Service Portal</p>
    </div>

    <!-- Main Content -->
    <div class="content">
      <div class="mail-icon">✓</div>

      <div class="greeting">Hello, ${username}</div>
      <p class="message">
        Great news! Your domain account has been created successfully in our 
        KGGROUP. You're just one step away from accessing your new workspace.
      </p>

      <!-- CTA -->
      <div class="cta-section">
        <h3 class="cta-title">Ready to Get Started?</h3>
        <p class="cta-description">
          Click the button below to access your AD Service Portal and begin managing your workspace.
        </p>
        <a href="https://adsg.kggroup.com/" class="login-button">▶ Login to Portal</a>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <div class="company-name">KGGROUP AD Service Portal</div>
      <p>This is an automated message. Please do not reply to this email.</p>
      <div class="no-reply">
        © 2024 KGNext. All rights reserved.<br>
        Secure access management solutions.
      </div>
    </div>

  </div>
</body>
</html>
`
          );
        res.json({ message: 'User approved successfully' });
    } catch (error) {
        console.error('Error approving user:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Reject a user
router.post('/reject-user', async (req, res) => {
    const { username } = req.body;
    try {
        await User.deleteOne({ domainJoinUPN: username  });
        res.json({ message: 'User rejected successfully' });
    } catch (error) {
        console.error('Error rejecting user:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
