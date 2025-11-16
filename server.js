const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

const app = express();

// IMPORTANT FOR HOSTING
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname)));  // UPDATED

// Create SQLite database
const dbPath = path.join(__dirname, 'registrations.db');
const db = new sqlite3.Database(dbPath);

// Initialize database and table
function initializeDatabase() {
    return new Promise((resolve, reject) => {
        db.run(`
            CREATE TABLE IF NOT EXISTS registrations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                gender TEXT NOT NULL,
                class TEXT NOT NULL,
                stream TEXT,
                course_name TEXT,
                year TEXT,
                institution TEXT NOT NULL,
                native_place TEXT NOT NULL,
                registration_date TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `, (err) => {
            if (err) {
                console.error('Error initializing database:', err);
                reject(err);
            } else {
                console.log('Database initialized successfully');
                resolve();
            }
        });
    });
}

// API endpoint for registration
app.post('/api/register', (req, res) => {
    const {
        name,
        phone,
        gender,
        class: className,
        stream,
        courseName,
        year,
        institution,
        nativePlace,
        registrationDate
    } = req.body;

    // Validate required fields
    if (!name || !phone || !gender || !className || !institution || !nativePlace) {
        return res.status(400).json({ 
            success: false, 
            message: 'All required fields must be filled' 
        });
    }

    // Validate conditional fields based on class
    if ((className === '+1' || className === '+2') && !stream) {
        return res.status(400).json({ 
            success: false, 
            message: 'Stream is required for +1 and +2 classes' 
        });
    }

    if (className === 'Other' && (!courseName || !year)) {
        return res.status(400).json({ 
            success: false, 
            message: 'Course Name and Year are required for Other class' 
        });
    }

    // Validate phone number
    if (!/^\d{10}$/.test(phone)) {
        return res.status(400).json({ 
            success: false, 
            message: 'Phone number must be exactly 10 digits' 
        });
    }

    // Insert into database
    const query = `
        INSERT INTO registrations 
        (name, phone, gender, class, stream, course_name, year, institution, native_place, registration_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(query, [
        name,
        phone,
        gender,
        className,
        stream,
        courseName,
        year,
        institution,
        nativePlace,
        registrationDate
    ], function(err) {
        if (err) {
            console.error('Error during registration:', err);
            return res.status(500).json({ 
                success: false, 
                message: 'Server error during registration' 
            });
        }

        res.json({ 
            success: true, 
            message: 'Registration successful',
            registrationId: this.lastID
        });
    });
});

// API endpoint to get all registrations
app.get('/api/registrations', (req, res) => {
    db.all('SELECT * FROM registrations ORDER BY created_at DESC', [], (err, rows) => {
        if (err) {
            console.error('Error fetching registrations:', err);
            return res.status(500).json({ 
                success: false, 
                message: 'Error fetching registrations' 
            });
        }
        res.json({ success: true, data: rows });
    });
});

// Export registrations to Excel
app.get('/api/export/excel', async (req, res) => {
    db.all('SELECT * FROM registrations ORDER BY created_at DESC', [], async (err, rows) => {
        if (err) {
            console.error('Error fetching registrations:', err);
            return res.status(500).json({ 
                success: false, 
                message: 'Error fetching registrations' 
            });
        }

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Registrations');

        worksheet.columns = [
            { header: 'ID', key: 'id', width: 10 },
            { header: 'Name', key: 'name', width: 25 },
            { header: 'Phone', key: 'phone', width: 15 },
            { header: 'Gender', key: 'gender', width: 12 },
            { header: 'Class', key: 'class', width: 12 },
            { header: 'Stream', key: 'stream', width: 20 },
            { header: 'Course Name', key: 'course_name', width: 20 },
            { header: 'Year', key: 'year', width: 10 },
            { header: 'Institution', key: 'institution', width: 30 },
            { header: 'Native Place', key: 'native_place', width: 20 },
            { header: 'Registration Date', key: 'registration_date', width: 20 },
            { header: 'Created At', key: 'created_at', width: 20 }
        ];

        worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF4CAF50' }
        };

        rows.forEach(row => worksheet.addRow(row));

        res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
            'Content-Disposition',
            `attachment; filename=registrations_${Date.now()}.xlsx`
        );

        await workbook.xlsx.write(res);
        res.end();
    });
});

// Export registrations to PDF
app.get('/api/export/pdf', (req, res) => {
    db.all('SELECT * FROM registrations ORDER BY created_at DESC', [], (err, rows) => {
        if (err) {
            console.error('Error fetching registrations:', err);
            return res.status(500).json({ 
                success: false, 
                message: 'Error fetching registrations' 
            });
        }

        const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
            'Content-Disposition',
            `attachment; filename=registrations_${Date.now()}.pdf`
        );

        doc.pipe(res);

        doc.fontSize(20).fillColor('#4CAF50').text('CRE ENLIGHTNING MEET', { align: 'center' });
        doc.fontSize(16).fillColor('#000000').text('Registration Records', { align: 'center' });
        doc.moveDown();

        const headerY = doc.y;
        doc.rect(30, headerY, 780, 20).fill('#4CAF50');

        doc.fillColor('#FFFFFF').fontSize(9);
        doc.text('ID', 35, headerY + 5, { width: 30 });
        doc.text('Name', 70, headerY + 5, { width: 100 });
        doc.text('Phone', 175, headerY + 5, { width: 80 });
        doc.text('Gender', 260, headerY + 5, { width: 50 });
        doc.text('Class', 315, headerY + 5, { width: 40 });
        doc.text('Stream/Course', 360, headerY + 5, { width: 80 });
        doc.text('Year', 445, headerY + 5, { width: 30 });
        doc.text('Institution', 480, headerY + 5, { width: 150 });
        doc.text('Native Place', 635, headerY + 5, { width: 100 });
        doc.text('Date', 740, headerY + 5, { width: 70 });

        doc.moveDown();
        doc.fillColor('#000000');

        rows.forEach(row => {
            const y = doc.y;

            if (y > 500) {
                doc.addPage({ margin: 30, size: 'A4', layout: 'landscape' });
            }

            const streamOrCourse = row.stream || row.course_name || '-';
            const regDate = new Date(row.registration_date).toLocaleDateString();

            doc.fontSize(8);
            doc.text(row.id, 35, y, { width: 30 });
            doc.text(row.name, 70, y, { width: 100 });
            doc.text(row.phone, 175, y, { width: 80 });
            doc.text(row.gender, 260, y, { width: 50 });
            doc.text(row.class, 315, y, { width: 40 });
            doc.text(streamOrCourse, 360, y, { width: 80 });
            doc.text(row.year || '-', 445, y, { width: 30 });
            doc.text(row.institution, 480, y, { width: 150 });
            doc.text(row.native_place, 635, y, { width: 100 });
            doc.text(regDate, 740, y, { width: 70 });

            doc.moveDown(0.5);
        });

        doc.moveDown(2);
        doc.fontSize(10).text(`Total Registrations: ${rows.length}`, { align: 'center' });
        doc.fontSize(8).text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' });

        doc.end();
    });
});

// Start server
async function startServer() {
    await initializeDatabase();
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

startServer();
