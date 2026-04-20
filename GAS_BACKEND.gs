/**
 * GOOGLE APPS SCRIPT BACKEND FOR STUDENT ADMIN DASHBOARD
 * 
 * Instructions:
 * 1. Open your Google Sheet: https://docs.google.com/spreadsheets/d/1xA17_ISlFSMw4iUqpYVrGTps_dMlN_6aVqXNBYymKpQ/edit
 * 2. Go to Extensions > Apps Script.
 * 3. Delete any existing code and paste this script.
 * 4. Update the SHEET_NAME if necessary (default is "Sheet1").
 * 5. Click "Deploy" > "New Deployment".
 * 6. Select "Web App".
 * 7. Set "Execute as" to "Me" and "Who has access" to "Anyone".
 * 8. Copy the Web App URL and paste it into the Web App's environment variables (VITE_GAS_URL).
 */

const SHEET_ID = '1xA17_ISlFSMw4iUqpYVrGTps_dMlN_6aVqXNBYymKpQ';
const SHEET_NAME = 'Form Responses'; // Change this to your actual tab name
const LOGS_SHEET_NAME = 'LOGS';

function doGet(e) {
  // If e is undefined (happens when running manually via the "Run" button), 
  // we provide a safe fallback to prevent the TypeError.
  const action = (e && e.parameter) ? e.parameter.action : null;
  
  if (action === 'getData') {
    return handleGetData();
  }
  
  if (action === 'getLogs' || action === 'get_logs') {
    return handleGetLogs();
  }
  
  // If run manually without parameters, return a friendly message
  if (!e || !e.parameter) {
    return ContentService.createTextOutput("Scripts is running! Please access it via the Web App URL with an action parameter (e.g. ?action=getData).")
      .setMimeType(ContentService.MimeType.TEXT);
  }
  
  return createResponse('error', 'Invalid action: ' + (action || 'none'));
}

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return createResponse('error', 'Invalid JSON payload');
  }
  
  const action = data.action;
  const userEmail = data.userEmail || 'Unknown User';
  
  if (action === 'updateData') {
    return handleUpdateData(data.id, data.updatedFields, userEmail);
  }
  
  if (action === 'deleteData' || action === 'delete_student') {
    return handleDeleteData(data.id, userEmail);
  }
  
  if (action === 'addLog' || action === 'add_log') {
    writeLog(userEmail, data.logAction, data.details);
    return createResponse('success', 'Log added');
  }

  if (action === 'getLogs' || action === 'get_logs') {
    return handleGetLogs();
  }
  
  return createResponse('error', 'Invalid action: ' + (action || 'none'));
}

function get_sheet() {
  let ss;
  try {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  } catch (e) {}

  if (!ss) {
    try {
      ss = SpreadsheetApp.openById(SHEET_ID);
    } catch (e) {
      throw new Error("Could not access spreadsheet.");
    }
  }

  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.getSheets()[0];
  }
  return sheet;
}

function get_logs_sheet() {
  let ss;
  try {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  } catch (e) {}

  if (!ss) {
    ss = SpreadsheetApp.openById(SHEET_ID);
  }

  let sheet = ss.getSheetByName(LOGS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(LOGS_SHEET_NAME);
    sheet.appendRow(['Timestamp', 'User', 'Action', 'Details']);
    sheet.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#f1f5f9');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function writeLog(userEmail, action, details) {
  try {
    const sheet = get_logs_sheet();
    sheet.appendRow([new Date(), userEmail, action, details]);
  } catch (e) {
    console.error("Failed to write log: " + e.toString());
  }
}

function handleGetLogs() {
  try {
    const sheet = get_logs_sheet();
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) return createResponse('success', []);
    
    const headers = values[0].map(h => h.toString().toLowerCase());
    const logs = values.slice(1).map(row => {
      const obj = {};
      headers.forEach((h, i) => obj[h] = row[i]);
      return obj;
    }).reverse(); // Latest logs first
    
    return createResponse('success', logs);
  } catch (error) {
    return createResponse('error', error.toString());
  }
}

function handleGetData() {
  try {
    const sheet = get_sheet();
    const values = sheet.getDataRange().getValues();
    
    if (values.length <= 1) {
      return createResponse('success', [], 'Empty sheet');
    }
    
    const headers = values[0];
    const records = values.slice(1).map(row => {
      const obj = {};
      headers.forEach((header, index) => {
        const normalizedHeader = header.toString().toLowerCase().trim().replace(/ /g, '_');
        const keyMap = {
          'lrn': 'lrn', 'last_name': 'last_name', 'first_name': 'first_name',
          'middle_name': 'middle_name', 'extension': 'extension', 'sex': 'sex',
          'gpa': 'gpa', 'pathway': 'pathway', 'session': 'session',
          'contact_number': 'contact_number', 'email_address': 'email_address'
        };
        const key = keyMap[normalizedHeader] || normalizedHeader;
        obj[key] = row[index];
      });
      return obj;
    });
    
    return createResponse('success', records);
  } catch (error) {
    return createResponse('error', error.toString());
  }
}

function handleUpdateData(lrn, updatedFields, userEmail) {
  try {
    const sheet = get_sheet();
    const values = sheet.getDataRange().getValues();
    const headers = values[0];
    
    let lrnIndex = -1;
    for (let j = 0; j < headers.length; j++) {
      if (headers[j].toString().toLowerCase().trim() === 'lrn') {
        lrnIndex = j;
        break;
      }
    }
    
    if (lrnIndex === -1) return createResponse('error', 'LRN column not found');
    
    let rowIndex = -1;
    let oldData = {};
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][lrnIndex]).trim() === String(lrn).trim()) {
        rowIndex = i + 1;
        headers.forEach((h, idx) => oldData[h] = values[i][idx]);
        break;
      }
    }
    
    if (rowIndex === -1) return createResponse('error', 'Student not found');
    
    const reverseKeyMap = {
      'lrn': 'LRN', 'last_name': 'last_name', 'first_name': 'first_name',
      'middle_name': 'middle_name', 'extension': 'extension', 'sex': 'sex',
      'gpa': 'gpa', 'pathway': 'pathway', 'session': 'session',
      'contact_number': 'Contact Number', 'email_address': 'Email Address'
    };
    
    let changes = [];
    for (const key in updatedFields) {
      const targetHeader = reverseKeyMap[key] || key;
      let colIndex = -1;
      for (let j = 0; j < headers.length; j++) {
        const hNormalized = headers[j].toString().toLowerCase().trim().replace(/ /g, '_');
        const targetNormalized = targetHeader.toLowerCase().trim().replace(/ /g, '_');
        if (hNormalized === targetNormalized) {
          colIndex = j;
          break;
        }
      }
      
      if (colIndex !== -1) {
        const newValue = updatedFields[key];
        const oldValue = values[rowIndex-1][colIndex];
        if (String(newValue) !== String(oldValue)) {
          changes.push(`${targetHeader}: "${oldValue}" -> "${newValue}"`);
          sheet.getRange(rowIndex, colIndex + 1).setValue(newValue);
        }
      }
    }
    
    if (changes.length > 0) {
      writeLog(userEmail, 'EDIT_STUDENT', `LRN: ${lrn}. Changes: ${changes.join(', ')}`);
    }
    
    return createResponse('success', 'Update successful');
  } catch (error) {
    return createResponse('error', error.toString());
  }
}

function handleDeleteData(lrn, userEmail) {
  try {
    const sheet = get_sheet();
    const values = sheet.getDataRange().getValues();
    const headers = values[0];
    
    let lrnIndex = -1;
    for (let j = 0; j < headers.length; j++) {
      if (headers[j].toString().toLowerCase().trim() === 'lrn') {
        lrnIndex = j;
        break;
      }
    }
    
    if (lrnIndex === -1) return createResponse('error', 'LRN column not found');
    
    let rowIndex = -1;
    let studentName = '';
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][lrnIndex]).trim() === String(lrn).trim()) {
        rowIndex = i + 1;
        // Attempt to find name for better logging
        const fnIdx = headers.findIndex(h => h.toString().toLowerCase().includes('first'));
        const lnIdx = headers.findIndex(h => h.toString().toLowerCase().includes('last'));
        if (fnIdx !== -1 && lnIdx !== -1) {
          studentName = `${values[i][fnIdx]} ${values[i][lnIdx]}`;
        }
        break;
      }
    }
    
    if (rowIndex === -1) return createResponse('error', 'Student not found');
    
    sheet.deleteRow(rowIndex);
    writeLog(userEmail, 'DELETE_STUDENT', `LRN: ${lrn}${studentName ? ' (' + studentName + ')' : ''}`);
    
    return createResponse('success', 'Delete successful');
  } catch (error) {
    return createResponse('error', error.toString());
  }
}

function createResponse(status, dataOrMessage) {
  const result = { status: status };
  if (status === 'success') {
    result.data = dataOrMessage;
  } else {
    result.message = dataOrMessage;
  }
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}
