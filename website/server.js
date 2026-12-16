require("dotenv").config();

const express = require("express");
const nodemailer = require("nodemailer");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve website
app.use(express.static(path.join(__dirname, "public")));

// Email transporter
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
    }
});

// Free Tour application
app.post("/api/free-tour", async (req, res) => {

    try {

        const {
            name,
            email,
            phone,
            date,
            students,
            message
        } = req.body;

        if (!name || !email || !phone || !date) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required fields."
            });
        }

        await transporter.sendMail({

            from: process.env.EMAIL_USER,

            to: process.env.TOUR_NOTIFICATION_EMAIL,

            replyTo: email,

            subject:
                `🤖 New RoboVentors Free Tour Request - ${name}`,

            html: `
                <div style="font-family: Arial, sans-serif;">

                    <h2>🤖 New RoboVentors Free Tour Request</h2>

                    <p>
                        <strong>Name:</strong>
                        ${name}
                    </p>

                    <p>
                        <strong>Email:</strong>
                        ${email}
                    </p>

                    <p>
                        <strong>Phone:</strong>
                        ${phone}
                    </p>

                    <p>
                        <strong>Preferred Date:</strong>
                        ${date}
                    </p>

                    <p>
                        <strong>Students:</strong>
                        ${students || "Not specified"}
                    </p>

                    <p>
                        <strong>Message:</strong><br>
                        ${message || "No message provided"}
                    </p>

                    <hr>

                    <p>
                        You can reply directly to this email
                        to contact the applicant.
                    </p>

                </div>
            `
        });

        res.json({
            success: true,
            message: "Tour request submitted successfully!"
        });

    } catch (error) {

        console.error("EMAIL ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Unable to send the tour request right now."
        });

    }

});


// Send index.html for other pages
app.use((req, res) => {

    res.sendFile(
        path.join(__dirname, "public", "index.html")
    );

});


// Start server
app.listen(PORT, () => {

    console.log(
        `🤖 RoboVentors running at http://localhost:${PORT}`
    );

});