// Modules to control application life and create native browser window
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
const sqlite3 = require('sqlite3').verbose();

// Determine the database path
const isDev = process.env.NODE_ENV !== 'production';
const dbPath = isDev ? path.join(__dirname, '..', 'school.db') : path.join(app.getPath('userData'), 'school.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Database connected successfully at', dbPath);
        db.exec('PRAGMA foreign_keys = ON;', (err) => {
            if (err) console.error("Could not enable foreign keys:", err);
        });
        createTables();
    }
});

// Function to create database tables
function createTables() {
    const queries = [
        `CREATE TABLE IF NOT EXISTS Classes (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE);`,
        `CREATE TABLE IF NOT EXISTS Divisions (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, classId INTEGER NOT NULL, FOREIGN KEY(classId) REFERENCES Classes(id) ON DELETE CASCADE);`,
        `CREATE TABLE IF NOT EXISTS Students (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, divisionId INTEGER NOT NULL, FOREIGN KEY(divisionId) REFERENCES Divisions(id) ON DELETE CASCADE);`,
        `CREATE TABLE IF NOT EXISTS Subjects (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, classId INTEGER NOT NULL, FOREIGN KEY(classId) REFERENCES Classes(id) ON DELETE CASCADE);`,
        `CREATE TABLE IF NOT EXISTS Grades (
            id INTEGER PRIMARY KEY AUTOINCREMENT, 
            studentId INTEGER NOT NULL, 
            subjectId INTEGER NOT NULL, 
            firstSemExam REAL DEFAULT 0, 
            midYearExam REAL DEFAULT 0, 
            secondSemExam REAL DEFAULT 0,
            finalExam REAL DEFAULT 0,
            supplementaryExam REAL DEFAULT 0,
            UNIQUE(studentId, subjectId), 
            FOREIGN KEY(studentId) REFERENCES Students(id) ON DELETE CASCADE, 
            FOREIGN KEY(subjectId) REFERENCES Subjects(id) ON DELETE CASCADE
        );`
    ];
    db.serialize(() => {
        queries.forEach(query => {
            db.run(query, (err) => {
                if (err) console.error('Table creation error:', err.message);
            });
        });
    });
}

function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        icon: path.join(__dirname, '..', 'public', 'icon.png'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        }
    });

    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
    }
}

// IPC Handlers
ipcMain.handle('db:run', (_, sql, params) => new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
        if (err) reject(err); else resolve({ lastID: this.lastID, changes: this.changes });
    });
}));
ipcMain.handle('db:get', (_, sql, params) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => { if (err) reject(err); else resolve(row); });
}));
ipcMain.handle('db:all', (_, sql, params) => new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => { if (err) reject(err); else resolve(rows); });
}));

ipcMain.handle('db:saveGrades', async (_, grades, subjectId) => {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run('BEGIN TRANSACTION;');
            const stmt = db.prepare(`
                INSERT INTO Grades (studentId, subjectId, firstSemExam, midYearExam, secondSemExam, finalExam, supplementaryExam) 
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(studentId, subjectId) DO UPDATE SET
                firstSemExam=excluded.firstSemExam,
                midYearExam=excluded.midYearExam,
                secondSemExam=excluded.secondSemExam,
                finalExam=excluded.finalExam,
                supplementaryExam=excluded.supplementaryExam;
            `);

            let errorOccurred = false;
            grades.forEach(grade => {
                if(errorOccurred) return;
                stmt.run(grade.studentId, subjectId, grade.firstSemExam, grade.midYearExam, grade.secondSemExam, grade.finalExam, grade.supplementaryExam, function(err) {
                    if (err) {
                        errorOccurred = true;
                        db.run('ROLLBACK;');
                        reject(err);
                    }
                });
            });

            if(errorOccurred) return;
            
            stmt.finalize((err) => {
                 if (err) {
                    db.run('ROLLBACK;');
                    reject(err);
                 } else {
                     db.run('COMMIT;', (commitErr) => {
                        if(commitErr) reject(commitErr); else resolve({ success: true });
                     });
                 }
            });
        });
    });
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

