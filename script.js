document.addEventListener('DOMContentLoaded', function() {
    // Initialize PeerJS
    let peer;
    let conn;
    let currentSessionId = '';
    let filesToSend = [];
    let isSender = false;

    // DOM elements
    const createSessionBtn = document.getElementById('createSessionBtn');
    const joinSessionBtn = document.getElementById('joinSessionBtn');
    const sessionIdInput = document.getElementById('sessionIdInput');
    const sessionSection = document.getElementById('sessionSection');
    const receiveSection = document.getElementById('receiveSection');
    const sessionIdDisplay = document.getElementById('sessionIdDisplay');
    const connectionStatus = document.getElementById('connectionStatus');
    const fileList = document.getElementById('fileList');
    const addFilesBtn = document.getElementById('addFilesBtn');
    const fileInput = document.getElementById('fileInput');
    const sendFilesBtn = document.getElementById('sendFilesBtn');
    const transferProgress = document.getElementById('transferProgress');
    const progressBar = document.getElementById('progressBar');
    const transferPercentage = document.getElementById('transferPercentage');
    const receiveStatus = document.getElementById('receiveStatus');
    const receivedFiles = document.getElementById('receivedFiles');

    // Create a new session
    createSessionBtn.addEventListener('click', function() {
        isSender = true;
        peer = new Peer();
        
        peer.on('open', function(id) {
            currentSessionId = id;
            sessionIdDisplay.textContent = id;
            sessionSection.classList.remove('hidden');
            connectionStatus.innerHTML = `
                <div class="w-3 h-3 rounded-full bg-yellow-400 mr-2"></div>
                <span class="text-gray-600 dark:text-gray-300">Waiting for receiver to join...</span>
            `;
            
            // Listen for incoming connections
            peer.on('connection', function(connection) {
                conn = connection;
                updateConnectionStatus(true);
                
                conn.on('data', function(data) {
                    console.log('Received:', data);
                });
                
                conn.on('close', function() {
                    updateConnectionStatus(false);
                });
            });
        });
        
        peer.on('error', function(err) {
            console.error('Peer error:', err);
            alert('Error creating session: ' + err.message);
        });
    });

    // Join an existing session
    joinSessionBtn.addEventListener('click', function() {
        const sessionId = sessionIdInput.value.trim();
        if (!sessionId) {
            alert('Please enter a session ID');
            return;
        }
        
        isSender = false;
        currentSessionId = sessionId;
        peer = new Peer();
        
        peer.on('open', function(id) {
            conn = peer.connect(sessionId);
            
            conn.on('open', function() {
                sessionIdDisplay.textContent = sessionId;
                receiveSection.classList.remove('hidden');
                updateConnectionStatus(true);
                
                conn.on('data', function(data) {
                    if (data.type === 'file') {
                        handleReceivedFile(data);
                    }
                });
                
                conn.on('close', function() {
                    updateConnectionStatus(false);
                });
            });
            
            conn.on('error', function(err) {
                console.error('Connection error:', err);
                alert('Error connecting to session: ' + err.message);
            });
        });
        
        peer.on('error', function(err) {
            console.error('Peer error:', err);
            alert('Error joining session: ' + err.message);
        });
    });

    // Add files to send
    addFilesBtn.addEventListener('click', function() {
        fileInput.click();
    });

    fileInput.addEventListener('change', function(e) {
        filesToSend = Array.from(e.target.files);
        updateFileList();
    });

    // Send files
    sendFilesBtn.addEventListener('click', function() {
        if (!filesToSend.length || !conn || conn.open !== true) return;
        
        transferProgress.classList.remove('hidden');
        sendFilesBtn.classList.add('hidden');
        
        filesToSend.forEach((file, index) => {
            const reader = new FileReader();
            
            reader.onload = function(e) {
                const fileData = {
                    type: 'file',
                    name: file.name,
                    size: file.size,
                    data: e.target.result,
                    mimeType: file.type,
                    lastModified: file.lastModified
                };
                
                conn.send(fileData);
                
                // Update progress
                const progress = ((index + 1) / filesToSend.length) * 100;
                progressBar.style.width = `${progress}%`;
                transferPercentage.textContent = `${Math.round(progress)}%`;
                
                if (index === filesToSend.length - 1) {
                    setTimeout(() => {
                        transferProgress.classList.add('hidden');
                        sendFilesBtn.classList.remove('hidden');
                        progressBar.style.width = '0%';
                        transferPercentage.textContent = '0%';
                    }, 1000);
                }
            };
            
            reader.onerror = function(error) {
                console.error('File reading error:', error);
                alert('Error reading file: ' + file.name);
            };
            
            reader.readAsDataURL(file);
        });
    });

    // Update connection status UI
    function updateConnectionStatus(connected) {
        if (connected) {
            connectionStatus.innerHTML = `
                <div class="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                <span class="text-gray-600 dark:text-gray-300">Connected</span>
            `;
            receiveStatus.innerHTML = `
                <div class="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                <span class="text-gray-600 dark:text-gray-300">Connected to sender</span>
            `;
            
            if (isSender && filesToSend.length > 0) {
                sendFilesBtn.classList.remove('hidden');
            }
        } else {
            connectionStatus.innerHTML = `
                <div class="w-3 h-3 rounded-full bg-red-500 mr-2"></div>
                <span class="text-gray-600 dark:text-gray-300">Disconnected</span>
            `;
            receiveStatus.innerHTML = `
                <div class="w-3 h-3 rounded-full bg-red-500 mr-2"></div>
                <span class="text-gray-600 dark:text-gray-300">Disconnected</span>
            `;
            
            if (isSender) {
                sendFilesBtn.classList.add('hidden');
            }
        }
    }

    // Update file list UI
    function updateFileList() {
        if (filesToSend.length === 0) {
            fileList.innerHTML = '<p class="text-gray-500 dark:text-gray-400 text-center py-4">No files selected</p>';
            sendFilesBtn.classList.add('hidden');
            return;
        }
        
        fileList.innerHTML = '';
        filesToSend.forEach(file => {
            const fileElement = document.createElement('div');
            fileElement.className = 'file-item bg-gray-50 dark:bg-gray-700 rounded-lg p-3 mb-2 flex justify-between items-center';
            fileElement.innerHTML = `
                <div class="flex items-center">
                    <i data-feather="file" class="w-5 h-5 text-gray-500 dark:text-gray-400 mr-3"></i>
                    <span class="text-gray-800 dark:text-gray-200 truncate max-w-xs">${file.name}</span>
                </div>
                <span class="text-sm text-gray-500 dark:text-gray-400">${formatFileSize(file.size)}</span>
            `;
            fileList.appendChild(fileElement);
        });
        
        if (conn && conn.open) {
            sendFilesBtn.classList.remove('hidden');
        }
        
        feather.replace();
    }

    // Handle received files
    function handleReceivedFile(fileData) {
        receiveStatus.innerHTML = `
            <div class="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
            <span class="text-gray-600 dark:text-gray-300">Receiving files...</span>
        `;
        
        if (receivedFiles.querySelector('p')) {
            receivedFiles.innerHTML = '';
        }
        
        const fileElement = document.createElement('div');
        fileElement.className = 'file-item bg-gray-50 dark:bg-gray-700 rounded-lg p-3 mb-2 flex justify-between items-center';
        fileElement.innerHTML = `
            <div class="flex items-center">
                <i data-feather="file" class="w-5 h-5 text-gray-500 dark:text-gray-400 mr-3"></i>
                <span class="text-gray-800 dark:text-gray-200 truncate max-w-xs">${fileData.name}</span>
            </div>
            <div class="flex items-center">
                <span class="text-sm text-gray-500 dark:text-gray-400 mr-3">${formatFileSize(fileData.size)}</span>
                <a href="${fileData.data}" download="${fileData.name}" class="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300">
                    <i data-feather="download" class="w-5 h-5"></i>
                </a>
            </div>
        `;
        receivedFiles.appendChild(fileElement);
        
        feather.replace();
    }

    // Format file size
    function formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
});