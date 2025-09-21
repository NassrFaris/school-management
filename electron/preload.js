const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('api', {
    db: {
        run: (sql, params) => ipcRenderer.invoke('db:run', sql, params),
        get: (sql, params) => ipcRenderer.invoke('db:get', sql, params),
        all: (sql, params) => ipcRenderer.invoke('db:all', sql, params),
        saveGrades: (grades, subjectId) => ipcRenderer.invoke('db:saveGrades', grades, subjectId)
    }
});

