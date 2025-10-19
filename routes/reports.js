const express = require("express");
require("dotenv").config();
const router = express.Router();
const nodemailer = require("nodemailer");
const PasswordResetLog = require('../models/PasswordResetLog');
const cron = require("node-cron");
const FailurePasswordResetLog = require("../models/FailurePasswordReset");
const { jsPDF } = require("jspdf");
const { autoTable } = require("jspdf-autotable");
// import "jspdf-autotable"
require("dotenv").config()
const fs = require("fs");
const path = require("path");
const { ChartJSNodeCanvas } = require('chartjs-node-canvas');
const ReportSchedules = require("../models/Reports");
const { DateTime } = require('luxon');
const axios = require("axios");



const getBase64Image = (imagePath) => {
    try {
        const imageData = fs.readFileSync(imagePath);
        return `data:image/png;base64,${imageData.toString("base64")}`;
    } catch (error) {
        console.error("❌ Error loading image:", error);
        return null;
    }
};


const kgnlogoPath = path.resolve(__dirname, "../assets/logo_bg.png");
const signaturePath = path.resolve(__dirname, "../assets/signature.jfif");

const logoBase64 = getBase64Image(kgnlogoPath);
const signatureBase64 = getBase64Image(signaturePath);




// const transporter = nodemailer.createTransport({
//     service: process.env.EMAIL_SERVICE,
//     auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASS,
//     },
// });

const transporter = nodemailer.createTransport({
    host: process.env.ZIMBRA_HOST_IP, // Example: '192.168.1.100'
    port: process.env.ZIMBRA_PORT, // Use 465 for SSL, 587 for TLS
    secure: false, // true for port 465, false for 587
    auth: {
        user: process.env.ZIMBRA_USER, // Your Zimbra email
        pass: process.env.ZIMBRA_PASS, // Your Zimbra password
    },
    tls: {
        rejectUnauthorized: false, // In case of self-signed certificates
    },

});

//API routes for the sending the auto gensrated Pssword reset report mail

let scheduledJobs = []; // ✅ Store active cron jobs

// ✅ Function to Stop All Existing Cron Jobs Before Restarting
const stopAllCronJobs = () => {
    console.log("🛑 Stopping all scheduled cron jobs...");
    scheduledJobs.forEach(job => job.stop());
    scheduledJobs = []; // Reset the jobs array
};


const formatDateTime = (date) => {
    return new Date(date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,  // ✅ Ensures AM/PM format
    });
};

// ✅ Function to Convert 12-hour Time to 24-hour Format
const convertTo24HourFormat = (time12h) => {
    const [time, modifier] = time12h.split(" ");
    let [hours, minutes] = time.split(":").map(Number);

    return { hours, minutes };
};




const fetchReportData = async (reportType, startDateParam, endDateParam) => {
    console.log("report type --> ", reportType)
    try {
        let startDate, endDate;
        const today = new Date();

        // ✅ Handle "Date Range" Type (Use Custom Start and End Dates)
        if (reportType === "Date Range" && startDateParam && endDateParam) {
            startDate = new Date(startDateParam);
            endDate = new Date(endDateParam);
            endDate.setHours(23, 59, 59, 999); // Set end time to last second of the day
        } else {
            // ✅ Otherwise, filter based on predefined report types
            if (reportType === "Daily") {
                startDate = new Date(today.setHours(0, 0, 0, 0));
                endDate = new Date(today.setHours(23, 59, 59, 999));
            } else if (reportType === "Weekly") {
                // ✅ Get Last Week's Sunday (Start of Last Week)
                const lastSunday = new Date(today);
                lastSunday.setDate(today.getDate() - today.getDay() - 7);
                lastSunday.setHours(0, 0, 0, 0);

                // ✅ Get Last Week's Saturday (End of Last Week)
                const lastSaturday = new Date(lastSunday);
                lastSaturday.setDate(lastSunday.getDate() + 6);
                lastSaturday.setHours(23, 59, 59, 999);

                startDate = lastSunday;
                endDate = lastSaturday;
            } else if (reportType === "Monthly") {
                // ✅ Get First Day of Last Month
                // const firstDayLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                // firstDayLastMonth.setHours(0, 0, 0, 0);

                // // ✅ Get Last Day of Last Month
                // const lastDayLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
                // lastDayLastMonth.setHours(23, 59, 59, 999);

                // startDate = firstDayLastMonth;
                // endDate = lastDayLastMonthmonthly



                // ✅ Get First Day of Last Month
                const firstDayLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                firstDayLastMonth.setHours(0, 0, 0, 0);

                // ✅ Get Last Day of Last Month
                const lastDayLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
                lastDayLastMonth.setHours(23, 59, 59, 999);

                // ✅ Ensure that it's filtering only Last Month Data
                startDate = firstDayLastMonth;
                endDate = lastDayLastMonth;
            } else if (reportType === "CurrentWeek") {
                // ✅ Current Week: Sunday to Saturday of this week
                const sunday = new Date(today);
                sunday.setDate(today.getDate() - today.getDay());
                sunday.setHours(0, 0, 0, 0);

                const saturday = new Date(sunday);
                saturday.setDate(sunday.getDate() + 6);
                saturday.setHours(23, 59, 59, 999);

                startDate = sunday;
                endDate = saturday;

            } else if (reportType === "CurrentMonth") {
                // ✅ Current Month: 1st to last day of current month
                const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
                firstDay.setHours(0, 0, 0, 0);

                const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
                lastDay.setHours(23, 59, 59, 999);

                startDate = firstDay;
                endDate = lastDay;
            } else {
                console.error("❌ Invalid Report Type");
                return [];
            }


        }

        console.log(`📅 Fetching logs from ${startDate} to ${endDate} for report type: ${reportType || "Date Range"}`);

        // ✅ Fetch Data from MongoDB
        const resetLogs = await PasswordResetLog.find({
            resetDate: { $gte: startDate, $lte: endDate }
        }).lean(); // Convert to plain JavaScript objects

        const failureLogs = await FailurePasswordResetLog.find({
            resetDate: { $gte: startDate, $lte: endDate }
        }).lean();

        // ✅ Add Status for Logs
        const formattedLogs = [
            ...resetLogs.map(log => ({ ...log, status: "Success" })),
            ...failureLogs.map(log => ({ ...log, status: "Failure" }))
        ];

        console.log("✅ Fetched Logs:", formattedLogs.length, "entries found.");
        return formattedLogs;

    } catch (error) {
        console.error("❌ Error fetching data from MongoDB:", error);
        return [];
    }
};

const getChartData = async (reportType, chartType) => {

    if (chartType === "Weekly") {
        const fetchedData = await fetchReportData(reportType, "", "");

        if(fetchedData.length  === 0){
            return null
        }

        const result = {
            success: Array(7).fill(0),
            failure: Array(7).fill(0),
        };

        fetchedData.forEach(entry => {
            const date = new Date(entry.resetDate);
            const dayOfWeek = date.getDay(); // Sunday = 0, Monday = 1, ..., Saturday = 6

            if (entry.status === 'Success') {
                result.success[dayOfWeek]++;
            } else if (entry.status === 'Failure') {
                result.failure[dayOfWeek]++;
            }
        });

        return result;
    }

    if (chartType === "Monthly") {
        const fetchedData = await fetchReportData(reportType, "", "");

          if(fetchedData.length  === 0){
            return null
        }

        const result = {
            success: 0,
            failure: 0
        };

        fetchedData.forEach(entry => {
            if (entry.status === 'Success') {
                result.success++;
            } else if (entry.status === 'Failure') {
                result.failure++;
            }
        });

        return result;
    }

}

const width = 800; // px
const height = 400; // px

const chartCanvas = new ChartJSNodeCanvas({ width, height });

async function generateStackedBarChart() {


    const shiftSundayToEnd = (arr) => {
        return arr.slice(1).concat(arr[0]); // Remove Sunday, push it to end
    };

    const chartData = await getChartData("Weekly", 'Weekly');

    if(!chartData || chartData == null){
        return null;
    }


    const adjustedSuccess = shiftSundayToEnd(chartData.success);
    const adjustedFailure = shiftSundayToEnd(chartData.failure);

    const configuration = {
        type: 'bar',
        data: {
            labels: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
            datasets: [
                {
                    label: 'Success',
                    data: adjustedSuccess || [],
                    backgroundColor: '#74C365',
                    stack: 'reset-stack',
                },
                {
                    label: 'Failure',
                    data: adjustedFailure || [],
                    backgroundColor: '#ED2939',
                    stack: 'reset-stack',
                }
            ]
        },
        options: {
            indexAxis: 'y',
            plugins: {
                title: {
                    display: true,
                    text: 'Weekly Password Reset Summary',
                    font: { size: 18 }
                },
                legend: {
                    position: 'bottom',
                },
                tooltip: {
                    mode: 'index',
                    intersect: false
                }
            },
            responsive: true,
            scales: {
                x: {
                    stacked: true,
                    ticks: {
                        precision: 0,           // ✅ integer-only ticks
                        callback: (val) => Number(val).toFixed(0)
                    },
                    title: {
                        display: true,
                        text: 'Number of Resets',
                        font: { weight: 'bold' }
                    }
                },
                y: {
                    stacked: true
                }
            }
        },
        plugins: [{
            id: 'bar-values',
            afterDatasetsDraw(chart) {
                const { ctx } = chart;

                chart.data.datasets.forEach((dataset, datasetIndex) => {
                    const meta = chart.getDatasetMeta(datasetIndex);

                    meta.data.forEach((bar, index) => {
                        const value = dataset.data[index];

                        if (value > 0) {
                            ctx.save();
                            ctx.fillStyle = '#fff';
                            ctx.font = 'bold 12px sans-serif';
                            ctx.textAlign = 'center';
                            ctx.textBaseline = 'middle';

                            const x = (bar.x + bar.base) / 2; // 👈 this centers the label in the stack segment
                            const y = bar.y;

                            ctx.fillText(value.toFixed(0), x, y);
                            ctx.restore();
                        }
                    });
                });
            }
        }]
    };


    const buffer = await chartCanvas.renderToBuffer(configuration);
    // fs.writeFileSync('stacked-bar-chart.png', buffer);
    console.log('Stacked chart saved as stacked-bar-chart.png');
    return buffer;
}

// Custom dimensions
const donutwidth = 600;  // Width of the donut chart image
const donutheight = 600; // Height of the donut chart image

// Custom canvas variable
const donutchartCanvas = new ChartJSNodeCanvas({
    width: donutwidth,
    height: donutheight,


    chartCallback: (ChartJS) => {
        // Custom plugin to draw values inside arcs
        ChartJS.register({
            id: 'centered-numbers-on-donut',
            afterDraw(chart) {
                const { ctx } = chart;
                const meta = chart.getDatasetMeta(0);
                const dataset = chart.data.datasets[0];

                meta.data.forEach((arc, index) => {
                    const value = dataset.data[index];
                    const angle = (arc.startAngle + arc.endAngle) / 2;
                    const radius = (arc.outerRadius + arc.innerRadius) / 2;

                    // ✅ Use actual chart center from arc object
                    const x = arc.x + Math.cos(angle) * radius;
                    const y = arc.y + Math.sin(angle) * radius;

                    ctx.save();
                    ctx.fillStyle = '#ffffff';                 // High contrast white
                    ctx.font = 'bold 20px Arial';
                    // ctx.font = 'bold 16px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(value.toString(), x, y);
                    ctx.restore();
                });
            }
        });


    }
});


async function generateDonutChart() {

    const chartData = await getChartData("Monthly", 'Monthly');

    const configuration = {
        type: 'doughnut',
        data: {
            labels: ['Failure', 'Success'],
            datasets: [{
                data: [chartData.failure, chartData.success],
                backgroundColor: ['#ED2939', '#74C365'],
                borderWidth: 1,
                borderColor: '#ffffff',
                radius: '80%' // keep or adjust as needed
            }]
        },
        options: {
            plugins: {
                title: {
                    display: true,
                    text: 'Monthly Password Reset Summary',
                    font: {
                        size: 18
                    },
                    padding: {
                        top: 10,
                        bottom: 0 // 👈 use negative value to reduce space between title and chart
                    }
                },
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        font: {
                            size: 14
                        },
                        padding: 30
                    },
                    margin: 0 // 👈 additional property to reduce margin
                }
            },
            layout: {
                padding: {
                    top: 0,
                    bottom: 0,
                    left: 0,
                    right: 0
                }
            },
            cutout: '60%'
        },


    };

    const buffer = await donutchartCanvas.renderToBuffer(configuration);
    // fs.writeFileSync('donut-chart.png', buffer);
    console.log('Chart saved as donut-chart.png');
    return buffer;
}


const dailyChartwidth = 800;
const dailyChartheight = 400;


const dailyChartNodeCanvas = new ChartJSNodeCanvas({
    width: dailyChartwidth, height: dailyChartheight, chartCallback: (ChartJS) => {
        ChartJS.register(require('chart.js').TimeScale); // register time scale if needed
    }
});



const generateDailyBubbleChart = async (resetLogs) => {
    const bubbleMap = {};

    resetLogs.forEach(log => {
        const time = DateTime.fromISO(log.timestamp).toFormat('HH:mm');
        const key = `${time}-${log.status}`;
        if (!bubbleMap[key]) {
            bubbleMap[key] = { x: time, y: 1, r: 1, status: log.status };
        } else {
            bubbleMap[key].y += 1;
            bubbleMap[key].r += 1;
        }
    });

    const successBubbles = [];
    const failureBubbles = [];

    Object.values(bubbleMap).forEach(({ x, y, r, status }) => {
        const point = { x, y, r: r * 2 }; // scale radius
        status === 'Success'
            ? successBubbles.push(point)
            : failureBubbles.push(point);
    });

    const configuration = {
        type: 'bubble',
        data: {
            datasets: [
                {
                    label: 'Success',
                    data: successBubbles,
                    backgroundColor: 'rgba(0, 200, 0, 0.5)',
                    borderColor: 'green',
                    borderWidth: 1,
                    font: { size: 18 },
                },
                {
                    label: 'Failure',
                    data: failureBubbles,
                    backgroundColor: 'rgba(255, 0, 0, 0.5)',
                    borderColor: 'red',
                    borderWidth: 1,
                    font: { size: 18 },

                }
            ]
        },
        options: {
            responsive: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Daily Password Reset Summary',
                    font: { size: 22 }
                },
                legend: { position: 'top' }
            },
            scales: {
                x: {
                    type: 'category',
                    title: {
                        display: true,
                        text: 'Active Hours (IST)',
                        font: { size: 18 }
                    },
                    ticks: {
                        autoSkip: false
                    }
                },
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Number of Resets',
                        font: { size: 18 }
                    },
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    };

    return await dailyChartNodeCanvas.renderToBuffer(configuration);
};

const fetchAndGenerateDailyChart = async () => {
    const resetLogs = await fetchReportData("Daily"); // Your DB fetch function

    // 🧠 Step 2: Map to format: { timestamp, status }

    if (resetLogs.length === 0) {
        return null;
    }


    const chartLogs = resetLogs.map(log => ({
        timestamp: new Date(log.resetDate).toISOString(), // Ensure ISO format
        status: log.status
    }));

    // 🧠 Step 3: Generate Chart Buffer
    const imageBuffer = await generateDailyBubbleChart(chartLogs);

    return imageBuffer;

    // 🧠 Step 4: Save (or return) buffer
    // fs.writeFileSync('./bubble_daily_chart.png', imageBuffer);

};


const bufferToBase64 = (buffer) => `data:image/png;base64,${buffer.toString("base64")}`;


const generatePDF = async (reportType, startDate, endDate) => {
    console.log("Generating PDF...");

    const doc = new jsPDF({ unit: "mm", format: "a4" });

    const pageHeight = doc.internal.pageSize.height;
    const marginTop = 50; // Space reserved for header
    const marginBottom = 35; // Space reserved for footer


    const logsData = await fetchReportData(reportType, startDate, endDate);

    if (!logsData || logsData.length === 0) {
        console.warn("No data available for the report!");
        return null;
    }

    const donutBuffer = await generateDonutChart();
    const barChartBuffer = await generateStackedBarChart();
    const bubbleChartBuffer = await fetchAndGenerateDailyChart();

    return new Promise((resolve, reject) => {
        if (!logoBase64 || !signatureBase64) {
            console.warn("⚠️ Error loading images.");
            reject("Error loading images");
        }

        const addWatermark = () => {
            doc.saveGraphicsState();
            if (doc.setGState) {
                doc.setGState(new doc.GState({ opacity: 0.1 })); // 20% opacity
            }
            doc.setFontSize(40);
            doc.setTextColor(150, 150, 150);
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            doc.text("OFFICIAL COPY", pageWidth / 2, pageHeight / 2, {
                angle: 25,
                align: "center",
            });

            doc.restoreGraphicsState();
        };

        const addHeader = (isReportPage) => {
            doc.addImage(logoBase64, "PNG", 10, 10, 45, 25);

            doc.setFontSize(12).setTextColor(45, 54, 142).text("KG Information Systems Private Limited", 120, 12);
            ["No.365, KGISL Campus, Thudiyalur Road,", "Saravanampatti, Coimbatore - 641035", "Email: info@kgisl.com", "Website: www.kgisl.com"].map((text, i) =>
                doc.setFontSize(10).setTextColor(0, 0, 0).text(text, 120, 17 + i * 5)
            );

            doc.setFontSize(16);
            const title = `${reportType !== "dateRange" ? reportType : ""} Password Reset Report`;
            if (isReportPage) doc.text(title, 60, 45);
        };

        const addFooter = () => {
            const footerY = pageHeight - marginBottom;

            doc.setFillColor("#E32636").rect(10, footerY, 190, 0.5, "F");

            doc.setFontSize(10).setTextColor(0, 0, 0).text(`Generated On: ${formatDateTime(new Date())}`, 12, footerY + 6);

            doc.addImage(signatureBase64, "PNG", 140, footerY + 5, 40, 15);
            [["Devaraj Palaniswamy", 45, 54, 142], ["Group Senior Vice President", 0, 0, 0]].map(([text, r, g, b], i) =>
                doc.setTextColor(r, g, b).text(text, 150, footerY + 20 + i * 5)
            );
        };

        addHeader(false);
        addFooter();
        addWatermark();


        // doc.setFontSize(16);
        // doc.text("Password Reset Summary", 105, 50, { align: "center" });

        
       
        

        if (reportType === "Daily"){
            if(bubbleChartBuffer){
                const bubbleBase64 = bufferToBase64(bubbleChartBuffer);
                doc.addImage(bubbleBase64, "PNG", 20, 60, 160, 80);
            }else{
                return null
            }
        }
         

        if (reportType === "Weekly"){
            if(barChartBuffer){
                const barBase64 = bufferToBase64(barChartBuffer);
                doc.addImage(barBase64, "PNG", 20, 60, 160, 80); // Bar chart
            }else{
                return null
            }
        }


        if (reportType === "Monthly"){
            const donutBase64 = bufferToBase64(donutBuffer);
            doc.addImage(donutBase64, "PNG", 55, 50, 100, 100);  // Donut chart
        }

        // ✅ Table starts after the charts
        const tableStartY = 170;

        doc.setFontSize(14);
        doc.setTextColor(0, 0, 0);
        //  doc.text("Password Reset Logs", 14, tableStartY); // Title above table

        doc.text(
            "Password Reset Logs",
            doc.internal.pageSize.getWidth() / 2,
            tableStartY - 5,
            {
                align: "center",
            }
        );

        const columns = ["Domain Account", "Attempted By", "Date & Time", "Status"];
        const rows = logsData.map((log) => [
            log.upn,
            log.email,
            formatDateTime(log.resetDate),
            { content: log.status, styles: { textColor: log.status === "Success" ? [0, 128, 0] : [255, 0, 0] } },
        ]);

        autoTable(doc, {
            head: [columns],
            body: rows,
            startY: tableStartY,
            margin: { top: marginTop, bottom: marginBottom, left: 10, right: 10 }, // Ensuring space for header and footer
            theme: "grid",
            headStyles: { fillColor: "#003366", textColor: "#FFFFFF" },
            styles: { fontSize: 10, cellPadding: 2 },
            pageBreak: "auto",

            willDrawPage: () => {
                addHeader(true);
            },

            didDrawPage: () => {

                addFooter();
                addWatermark();
            },
        });

        resolve(new Blob([doc.output("blob")], { type: "application/pdf" }));
    });
};


const blobToBuffer = async (blob) => {
    const arrayBuffer = await blob.arrayBuffer(); // Convert Blob to ArrayBuffer
    return Buffer.from(arrayBuffer); // Convert ArrayBuffer to Buffer
};

const formatReportType = (reportType) => {
    const today = new Date();

    if (reportType === "Daily") {
        // ✅ Format: "Mar 11, 2025 - Tuesday"
        return today.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        }) + ` - ${today.toLocaleDateString("en-US", { weekday: "long" })}`;

    } else if (reportType === "Weekly") {
        // ✅ Format: "Last Week (Mar 3 - Mar 9, 2025)"
        const lastSunday = new Date(today);
        lastSunday.setDate(today.getDate() - today.getDay() - 7);
        lastSunday.setHours(0, 0, 0, 0);

        const lastSaturday = new Date(lastSunday);
        lastSaturday.setDate(lastSunday.getDate() + 6);
        lastSaturday.setHours(23, 59, 59, 999);

        return `Last Week (${lastSunday.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${lastSaturday.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${lastSaturday.getFullYear()})`;

    } else if (reportType === "Monthly") {
        // ✅ Format: "Month (February 2025)"
        const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        return `Month (${lastMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })})`;

    } else {
        return reportType; // If no match, return as is
    }
};


// ✅ Function to Send Email with an Attachment
// const sendEmailReport = async (cc, bcc, reportType, email, subject, message) => {
//     try {
//         // ✅ Generate PDF as Blob
//         const pdfBlob = await generatePDF(reportType, "", "");

//         // ✅ Convert Blob to Buffer
//         const pdfBuffer = await blobToBuffer(pdfBlob);

//         if (!pdfBuffer) {
//             console.log("❌ No data available, skipping email.");
//             return;
//         }

//         const formattedReportType = formatReportType(reportType);

//         const emailBody = `
//         Hello ${email},

//         Please find the attached report summary of the activity metrics logs of successful and failed password resets for ${formattedReportType}.

//         Thanks & Regards,
//         KG - AD Service Gateway
//     `;

//         const mailOptions = {
//             from: 'ADSelfServicePortal@kggroup.in', // Sender's email (Zimbra account)
//             to: email,
//             cc: cc,
//             bcc: bcc,
//             subject: `${reportType} Password Reset Report`,
//             text: emailBody,
//             attachments: [
//                 {
//                     filename: "Generated_Report.pdf",
//                     content: pdfBuffer,
//                     encoding: "base64",
//                 },
//             ],
//         };

//         // Send email
//         await transporter.sendMail(mailOptions);
//         console.log("✅ Report Email Sent Successfully!");
//     } catch (error) {
//         console.error("❌ Error Sending Email:", error);
//     }
// };



const sendEmailReport = async (
    cc,
    bcc,
    reportType,
    email,
    subject,
    message
) => {
    try {
        // ✅ Generate PDF as Blob
        const pdfBlob = await generatePDF(reportType, "", "");
        const formattedReportType = formatReportType(reportType);
        const currentDate = new Date().toLocaleDateString();

        let pdfBuffer = null;
        let emailBody = "";

        // ✅ Try converting to Buffer
        if (pdfBlob && pdfBlob!= null) {
            pdfBuffer = await blobToBuffer(pdfBlob);
        }

        console.log("mail trggered time ", new Date())

        // ✅ If we have a valid buffer, send with attachment
        if (pdfBuffer && pdfBuffer!=null) {
             emailBody = `

<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Security Report - Password Reset Activity</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 50%, #f0f9ff 100%);
      min-height: 100vh;
      padding: 20px;
    }

    .email-wrapper {
      max-width: 650px;
      margin: 0 auto;
      background: white;
      border-radius: 20px;
      box-shadow: 0 25px 50px rgba(0, 0, 0, 0.1);
      overflow: hidden;
      border: 1px solid #e0f2fe;
      animation: fadeInUp 0.8s ease-out;
    }

    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(40px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .header-section {
        background: linear-gradient(135deg, #0891b2 0%, #0e7490 100%);
        background-color: #0891b2; /* fallback for email clients */
        padding: 40px 30px;
        min-height: 80px; /* ensures background shows */
        text-align: center;
        position: relative;
        color: white;
        }


    .header-section::before {
      content: '';
      position: absolute;
      top: -50%;
      left: -50%;
      width: 200%;
      height: 200%;
      background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
      animation: rotate 20s linear infinite;
    }

    @keyframes rotate {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .header-content {
      position: relative;
      z-index: 2;
    }

    .company-logo {
      width: 80px;
      height: 80px;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 20px;
      margin: 0 auto 25px;
      display: flex;
      align-items: center;
      justify-content: center;
      backdrop-filter: blur(10px);
      border: 2px solid rgba(255, 255, 255, 0.3);
    }

    .company-logo svg {
      width: 40px;
      height: 40px;
      fill: white;
    }

    .header-title {
      color: white;
      font-size: 28px;
      font-weight: 700;
      margin: 0 0 8px 0;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .header-subtitle {
      color: rgba(255, 255, 255, 0.9);
      font-size: 16px;
      margin: 0;
      font-weight: 400;
    }

    .main-content {
      padding: 45px 40px;
    }

    .greeting {
      font-size: 18px;
      color: #1f2937;
      margin-bottom: 30px;
      font-weight: 500;
    }

    .user-email {
      color: #0891b2;
      font-weight: 600;
      text-decoration: none;
    }

    .message-body {
      background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
      border-radius: 16px;
      padding: 30px;
      margin: 25px 0;
      border-left: 4px solid #0891b2;
      position: relative;
    }

    .message-body::before {
      content: '';
      position: absolute;
      top: 0;
      right: 0;
      width: 100px;
      height: 100px;
      background: linear-gradient(135deg, rgba(8, 145, 178, 0.1) 0%, transparent 100%);
      border-radius: 0 16px 0 100px;
    }

    .message-text {
      color: #374151;
      font-size: 16px;
      line-height: 1.8;
      margin: 0;
      position: relative;
      z-index: 1;
    }

    .report-period {
        color: #dc2626;
        font-weight: 700;
        }


    .attachment-section {
      background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
      border: 2px dashed #10b981;
      border-radius: 12px;
      padding: 25px;
      margin: 30px 0;
      text-align: center;
      position: relative;
      overflow: hidden;
    }

    .attachment-section::before {
      content: '';
      position: absolute;
      top: 10px;
      right: 10px;
      width: 60px;
      height: 60px;
      background: rgba(16, 185, 129, 0.1);
      border-radius: 50%;
    }

    .attachment-icon {
      width: 48px;
      height: 48px;
      background: #10b981;
      border-radius: 12px;
      margin: 0 auto 15px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
    }

    .attachment-icon svg {
      width: 24px;
      height: 24px;
      fill: white;
    }

    .attachment-title {
      font-size: 18px;
      font-weight: 600;
      color: #065f46;
      margin-bottom: 8px;
    }

    .attachment-description {
      font-size: 14px;
      color: #047857;
      margin-bottom: 15px;
    }

    .file-info {
      display: inline-flex;
      align-items: center;
      background: white;
      padding: 8px 16px;
      border-radius: 25px;
      font-size: 12px;
      color: #059669;
      font-weight: 500;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .file-info svg {
      width: 14px;
      height: 14px;
      margin-right: 6px;
      fill: currentColor;
    }

    

    
    .footer-section {
      background: #f9fafb;
      padding: 35px 40px;
      border-top: 1px solid #e5e7eb;
    }

    .signature-block {
      color: #4b5563;
      line-height: 1.6;
    }

    .signature-name {
      font-size: 18px;
      font-weight: 700;
      color: #1f2937;
      margin-bottom: 5px;
    }

    .signature-title {
      font-size: 14px;
      color: #6b7280;
      margin-bottom: 15px;
    }

    .contact-details {
      font-size: 12px;
      color: #9ca3af;
      border-top: 1px solid #e5e7eb;
      padding-top: 15px;
      margin-top: 15px;
    }

    @media (max-width: 640px) {
      body {
        padding: 10px;
      }

      .email-wrapper {
        border-radius: 16px;
      }

      .main-content, .footer-section {
        padding: 25px 20px;
      }

      .header-section {
        padding: 30px 20px;
      }

      .header-title {
        font-size: 24px;
      }

      .metrics-preview {
        grid-template-columns: repeat(2, 1fr);
      }

      .message-body {
        padding: 20px;
      }
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <!-- Header Section -->
    <div class="header-section">
      <div class="header-content">
        <img src="cid:kgisl_logo" alt="KGISL Logo" style="width: 120px; height: auto; display: block; margin: 0 auto 12px;" />
        <h1 class="header-title">Password Reset Report</h1>
        <p class="header-subtitle">Password Reset Activity Summary</p>
      </div>
    </div>

    <!-- Main Content -->
    <div class="main-content">
      <!-- Centered PDF Icon -->
      <div style="
        width: 80px;
        height: 80px;
        background-color: #0891b2;
        border-radius: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 30px;
      ">
        <img src="https://img.icons8.com/ios-filled/50/ffffff/pdf-2--v1.png"
             alt="PDF Icon"
             style="width: 36px; height: 36px;" />
      </div>

      <div style="text-align: center;">
        <div class="greeting" style="margin: 0 0 10px;">
            Hello <span class="user-email">${email}</span>,
        </div>

        <div class="message-body" style="display: inline-block; text-align: left; max-width: 500px;">
            <p class="message-text" style="margin: 0;">
            Please find the attached report summary of the activity metrics logs of 
            successful and failed password resets for 
            <strong style="color: #dc2626;">${formattedReportType}</strong>.
            </p>
        </div>
      </div>

      

    <div class="footer-section">
      <div class="signature-block">
        <div class="signature-name">KGGROUP - AD Service Gateway</div>
        <div class="signature-title">KGNext</div>
        <div class="contact-details">
          This is an automated message from KG Group Self Service Portal.
          Please do not reply to this email.
        </div>
      </div>
    </div>
  </div>
</body>

</html>`;

            const mailOptions = {
                from: 'ADSelfServicePortal@kggroup.in',

                // from: '"KG AD Service" <adselfserviceportal@kggroup.in>',
                to: email,
                cc: cc,
                bcc: bcc,
                subject: `${reportType} Password Reset Report`,
                html: emailBody,
                attachments: [
                    {
                        filename: "Generated_Report.pdf",
                        content: pdfBuffer,
                        encoding: "base64",
                        cid: "pdf_attachment"
                    },
                    {
                        filename: "kgisl_logo.png",
                        path: "./assets/kgisl_logo.png", // adjust path as needed
                        cid: "kgisl_logo" // referenced in the HTML as cid:kgisl_logo
                    }
                ]

            };

            await transporter.sendMail(mailOptions);
            console.log("✅ Report Email with attachment sent successfully!");
        } else {
            // ❌ No data, send plain email without attachment
            emailBody = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Security Report - No Password Reset Activity</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 50%, #f0f9ff 100%);
      min-height: 100vh;
      padding: 20px;
    }

    .email-wrapper {
      max-width: 600px;
      margin: 0 auto;
      background: white;
      border-radius: 20px;
      box-shadow: 0 25px 50px rgba(0, 0, 0, 0.1);
      overflow: hidden;
      border: 1px solid #e0f2fe;
      animation: fadeInUp 0.8s ease-out;
    }

    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(40px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .header-section {
        background: linear-gradient(135deg, #0891b2 0%, #0e7490 100%);
        background-color: #0891b2; /* fallback for email clients */
        padding: 40px 30px;
        min-height: 80px; /* ensures background shows */
        text-align: center;
        position: relative;
        color: white;
        }

    .header-section::before {
      content: '';
      position: absolute;
      top: -50%;
      left: -50%;
      width: 200%;
      height: 200%;
      background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
      animation: rotate 20s linear infinite;
    }

    @keyframes rotate {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .header-content {
      position: relative;
      z-index: 2;
    }

    .header-title {
      color: white;
      font-size: 28px;
      font-weight: 700;
      margin: 0 0 8px 0;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .header-subtitle {
      color: rgba(255, 255, 255, 0.9);
      font-size: 16px;
      margin: 0;
      font-weight: 400;
    }

    .main-content {
      padding: 45px 40px;
    }

    .greeting {
      font-size: 18px;
      color: #1f2937;
      margin-bottom: 30px;
      font-weight: 500;
    }

    .user-email {
      color: #0891b2;
      font-weight: 600;
      text-decoration: none;
    }

    .message-body {
      background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
      border-radius: 16px;
      padding: 30px;
      margin: 25px 0;
      border-left: 4px solid #f59e0b;
      position: relative;
      border: 1px solid #fbbf24;
    }

    .message-body::before {
      content: '';
      position: absolute;
      top: 0;
      right: 0;
      width: 100px;
      height: 100px;
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.1) 0%, transparent 100%);
      border-radius: 0 16px 0 100px;
    }

    .message-text {
      color: #374151;
      font-size: 16px;
      line-height: 1.8;
      margin: 0;
      position: relative;
      z-index: 1;
    }

    .report-period {
        color: #dc2626;
        font-weight: 700;
        }

    

    .footer-section {
      background: #f9fafb;
      padding: 35px 40px;
      border-top: 1px solid #e5e7eb;
    }

    .signature-block {
      color: #4b5563;
      line-height: 1.6;
    }

    .signature-name {
      font-size: 18px;
      font-weight: 700;
      color: #1f2937;
      margin-bottom: 5px;
    }

    .signature-title {
      font-size: 14px;
      color: #6b7280;
      margin-bottom: 15px;
    }

    .contact-details {
      font-size: 12px;
      color: #9ca3af;
      border-top: 1px solid #e5e7eb;
      padding-top: 15px;
      margin-top: 15px;
    }

    @media (max-width: 640px) {
      body {
        padding: 10px;
      }

      .email-wrapper {
        border-radius: 16px;
      }

      .main-content, .footer-section {
        padding: 25px 20px;
      }

      .header-section {
        padding: 30px 20px;
      }

      .header-title {
        font-size: 24px;
      }

      .message-body {
        padding: 20px;
      }
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <!-- Header Section -->
    <div class="header-section">
      <div class="header-content">
        <img src="cid:kgisl_logo" alt="KGISL Logo" style="width: 120px; height: auto; display: block; margin: 0 auto 12px;" />
        <h1 class="header-title">Password Reset Report</h1>
        <p class="header-subtitle">No Activity Found</p>
      </div>
    </div>

    <div class="main-content">
      <!-- Centered PDF Icon -->
      <div style="
        width: 80px;
        height: 80px;
        background-color: #0891b2;
        border-radius: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 30px;
      ">
        <img src="https://img.icons8.com/ios-filled/50/ffffff/pdf-2--v1.png"
             alt="PDF Icon"
             style="width: 36px; height: 36px;" />
      </div>

      <div style="text-align: center;">
        <div class="greeting" style="margin: 0 0 10px;">
            Hello <span class="user-email">${email}</span>,
        </div>

        <div class="message-body" style="display: inline-block; text-align: left; max-width: 500px;">
  <p class="message-text" style="margin: 0;">
    This is to inform you that there were no recorded password reset activities during the reporting period 
    <strong class="report-period">${formattedReportType}</strong>. 
    As of <strong>${currentDate}</strong>, no relevant events have been logged in the system.
  </p>
</div>
</div>


      

    <div class="footer-section">
      <div class="signature-block">
        <div class="signature-name">KGGROUP - AD Service Gateway</div>
        <div class="signature-title">KGNext</div>
        <div class="contact-details">
          This is an automated message from KG Group Self Service Portal.
          Please do not reply to this email.
        </div>
      </div>
    </div>
  </div>
</body>
</html>
            `;

            const mailOptions = {
                from: 'ADSelfServicePortal@kggroup.in',
                // from: '"KG AD Service" <adselfserviceportal@kggroup.in>',
                to: email,
                cc: cc,
                bcc: bcc,
                subject: `${reportType} Password Reset Report`,
                html: emailBody,
                attachments: [
                    {
                        filename: "kgisl_logo.png",
                        path: "./assets/kgisl_logo.png", // adjust path as needed
                        cid: "kgisl_logo"
                    },
                ]
            };


            await transporter.sendMail(mailOptions);
            console.log("📭 Report Email (no data) sent successfully!");
        }
    } catch (error) {
        console.error("❌ Error Sending Email:", error);
    }
};


router.post("/schedule-report-mail", async (req, res) => {
    const {
        email,
        cc = [],
        bcc = [],
        daily_time,
        weekly_day,
        weekly_time,
        monthly_day,
        monthly_time,
    } = req.body;

    try {
        const updateFields = {};

        // Build daily schedule entry
        if (daily_time && email) {
            updateFields.daily = {
                time: daily_time,
                email,
                cc,
                bcc,
                status: "in_active",
            };
        }

        // Build weekly schedule entry
        if (weekly_day && weekly_time && email) {
            updateFields.weekly = {
                time: weekly_time,
                weekday: weekly_day,
                email,
                cc,
                bcc,
                status: "in_active",
            };
        }

        // Build monthly schedule entry
        if (monthly_day != null && monthly_time && email) {
            updateFields.monthly = {
                time: monthly_time,
                day: monthly_day,
                email,
                cc,
                bcc,
                status: "in_active",
            };
        }

        if (Object.keys(updateFields).length === 0) {
            return res
                .status(400)
                .json({ message: "No valid schedule data provided." });
        }

        // Find or create schedule doc (assumes only one exists)
        let schedule = await ReportSchedules.findOne();

        if (!schedule) {
            schedule = new ReportSchedules({});
        }

        // Append to daily if not exists
        if (updateFields.daily) {
            const exists = schedule.daily.some(
                (d) =>
                    d.time === updateFields.daily.time &&
                    d.email === updateFields.daily.email
            );
            if (!exists) schedule.daily.push(updateFields.daily);
        }

        // Append to weekly if not exists
        if (updateFields.weekly) {
            const exists = schedule.weekly.some(
                (w) =>
                    w.time === updateFields.weekly.time &&
                    w.weekday === updateFields.weekly.weekday &&
                    w.email === updateFields.weekly.email
            );
            if (!exists) schedule.weekly.push(updateFields.weekly);
        }

        // Append to monthly if not exists
        if (updateFields.monthly) {
            const exists = schedule.monthly.some(
                (m) =>
                    m.time === updateFields.monthly.time &&
                    m.day === updateFields.monthly.day &&
                    m.email === updateFields.monthly.email
            );
            if (!exists) schedule.monthly.push(updateFields.monthly);
        }

        await schedule.save();
        res.status(200).json({ message: "Schedule updated", data: schedule });
    } catch (error) {
        console.error("Error updating schedule:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

router.get("/report-mail-schedules", async (req, res) => {
    try {
        const schedules = await ReportSchedules.findOne();
        res.json(schedules || {});
    } catch (error) {
        res.status(500).json({ message: "Error fetching schedule", error });
    }
});

router.put("/update-report-mail-schedule", async (req, res) => {
    const { daily = [], weekly = [], monthly = [] } = req.body;

    try {
        const schedule = await ReportSchedules.findOne();

        if (!schedule) {
            return res.status(404).json({ message: "Schedule document not found." });
        }

        // Utility to update only status by time & email
        const updateStatusByTimeAndEmail = (existingArray, updates) => {
            updates.forEach(incoming => {
                const matchIndex = existingArray.findIndex(
                    item => item.time === incoming.time && item.email === incoming.email
                );

                if (matchIndex !== -1) {
                    existingArray[matchIndex].status = incoming.status;
                }
            });
        };

        updateStatusByTimeAndEmail(schedule.daily, daily);
        updateStatusByTimeAndEmail(schedule.weekly, weekly);
        updateStatusByTimeAndEmail(schedule.monthly, monthly);

        await schedule.save();

        res.json({ message: "Statuses updated successfully", data: schedule });
    } catch (error) {
        console.error("Error updating statuses:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});


router.delete('/report-schedule', async (req, res) => {
    const { reportType, time, email } = req.body;

    // Validate input
    if (!["daily", "weekly", "monthly"].includes(reportType)) {
        return res.status(400).json({ message: "Invalid report type." });
    }

    if (!time || !email) {
        return res.status(400).json({ message: "Time and email are required." });
    }

    try {
        const schedule = await ReportSchedules.findOne();

        if (!schedule) {
            return res.status(404).json({ message: "No schedule document found." });
        }

        const originalLength = schedule[reportType].length;

        // Filter out matching entry
        schedule[reportType] = schedule[reportType].filter(
            item => !(item.time === time && item.email === email)
        );

        const updatedLength = schedule[reportType].length;

        if (originalLength === updatedLength) {
            return res.status(404).json({ message: "No matching schedule found to delete." });
        }

        await schedule.save();
        res.json({ message: "Schedule deleted successfully", data: schedule });
    } catch (error) {
        console.error("Error deleting schedule:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// === 3. Cron Job: runs every minute ===
cron.schedule("* * * * *", async () => {
    const now = new Date();
    // console.log("now", now)
    const currentHour = String(now.getHours()).padStart(2, "0");
    const currentMinute = String(now.getMinutes()).padStart(2, "0");
    const currentTime = `${currentHour}:${currentMinute}`;
    const currentWeekday = now.toLocaleString("en-US", { weekday: "long" });
    const currentDate = now.getDate();


    console.log(
        `⏰ Cron triggered at ${currentTime} | ${currentWeekday}, Day ${currentDate}`
    );

    console.log("🕒 currentHour:", currentHour);
    console.log("🕒 currentMinute:", currentMinute);
    console.log("🕓 currentTime (HH:mm):", currentTime);
    console.log("📅 currentWeekday:", currentWeekday);
    console.log("📆 currentDate (day of month):", currentDate);

    try {
        const res = await axios.get(
            "http://172.30.6.7:5012/api/reports/report-mail-schedules"
        ); // adjust endpoint as needed
        const data = res.data;

        // console.log("🔍 Data fetched from API:", data) ;

        if (!data) return console.log("⚠️ No schedule data found");

        // === 3A. Daily reports ===
        data.daily.forEach((entry) => {
            if (entry.time === currentTime && entry.status === "active") {
                sendEmailReport(entry.cc, entry.bcc, "Daily", entry.email);
            }
        });

        // === 3B. Weekly reports ===
        data.weekly.forEach((entry) => {
            if (entry.time === currentTime && entry.weekday === currentWeekday && entry.status === "active") {
                sendEmailReport(entry.cc, entry.bcc, "Weekly", entry.email);
            }
        });

        // === 3C. Monthly reports ===
        data.monthly.forEach((entry) => {
            if (entry.time === currentTime && entry.day === currentDate && entry.status === "active") {
                sendEmailReport(entry.cc, entry.bcc, "Monthly", entry.email);
            }
        });
    } catch (error) {
        console.error("❌ Error in cron job:", error);
    }
});


// ✅ Function to Schedule Email Reports
// const scheduleEmailReports = (email, cc, bcc, dailyTime, weeklyDay, weeklyTime, monthlyDay, monthlyTime) => {
//     stopAllCronJobs()

//     if (dailyTime) {
//         const dailyTime24 = convertTo24HourFormat(dailyTime);
//         console.log("dailyTime24 ---> ", dailyTime24)
//         const dailyJob = cron.schedule(`${dailyTime24.minutes} ${dailyTime24.hours} * * *`, () => {
//             console.log("📢 Sending Daily Report...");
//             sendEmailReport(cc, bcc, "Daily", email, "Daily Report", "Here is your daily report.");
//         });
//         scheduledJobs.push(dailyJob);
//     }


//     // 📌 Weekly Report
//     if (weeklyDay && weeklyTime) {
//         const weeklyTime24 = convertTo24HourFormat(weeklyTime);
//         const weeklyJob = cron.schedule(`${weeklyTime24.minutes} ${weeklyTime24.hours} * * ${weeklyDay}`, () => {
//             console.log(`📢 Sending Weekly Report on Day ${weeklyDay}...`);
//             sendEmailReport(cc, bcc, "Weekly", email, "Weekly Report", "Here is your weekly report.");
//         });
//         scheduledJobs.push(weeklyJob);
//     }

//     // 📌 Monthly Report
//     if (monthlyDay && monthlyTime) {
//         const monthlyTime24 = convertTo24HourFormat(monthlyTime);
//         const monthlyJob = cron.schedule(`${monthlyTime24.minutes} ${monthlyTime24.hours} ${monthlyDay} * *`, () => {
//             console.log(`📢 Sending Monthly Report on Day ${monthlyDay}...`);
//             sendEmailReport(cc, bcc, "Monthly", email, "Monthly Report", "Here is your monthly report.");
//         });
//         scheduledJobs.push(monthlyJob);
//     }


//     console.log("🚀 Auto Mail Scheduler Started!");
// };


module.exports = router;