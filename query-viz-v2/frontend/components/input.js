var samples = {
  single: `-- Single Table Example
CREATE TABLE students (
  student_id INT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  age INT,
  enrollment_date DATE DEFAULT '2024-01-01'
);`,

  multi: `-- Multiple Tables with Foreign Keys
CREATE TABLE departments (
  dept_id INT PRIMARY KEY,
  dept_name VARCHAR(100) NOT NULL,
  location VARCHAR(100)
);

CREATE TABLE employees (
  emp_id INT PRIMARY KEY,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  salary DECIMAL(10,2),
  dept_id INT,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);

CREATE TABLE projects (
  project_id INT PRIMARY KEY,
  project_name VARCHAR(100) NOT NULL,
  start_date DATE,
  lead_emp_id INT,
  FOREIGN KEY (lead_emp_id) REFERENCES employees(emp_id)
);`,

  ecommerce: `-- E-Commerce Database Schema
CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(15),
  address TEXT
);

CREATE TABLE products (
  product_id INT PRIMARY KEY,
  product_name VARCHAR(100) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  stock_quantity INT DEFAULT 0
);

CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT,
  order_date DATE DEFAULT CURRENT_DATE,
  total_amount DECIMAL(10,2),
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

CREATE TABLE order_items (
  order_item_id INT PRIMARY KEY,
  order_id INT,
  product_id INT,
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id)
);`
};

function loadSample(key) {
  document.getElementById('sqlInput').value = samples[key];
  resetFileUploadState();
}

function onDragOver(event) {
  event.preventDefault();
  document.getElementById('dropZone').classList.add('drag-over');
}

function onDragLeave() {
  document.getElementById('dropZone').classList.remove('drag-over');
}

function onDrop(event) {
  event.preventDefault();
  onDragLeave();
  var files = event.dataTransfer.files;
  if (files.length > 0) {
    handleFile(files[0]);
  }
}

function triggerFileUpload() {
  document.getElementById('sqlFileInput').click();
}

function handleFileUpload(event) {
  var file = event.target.files[0];
  if (file) {
    handleFile(file);
  }
}

function handleFile(file) {
  var ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
  if (!['.sql', '.txt'].includes(ext)) {
    showAlert('error', 'Only .sql or .txt files are supported.');
    return;
  }
  var reader = new FileReader();
  reader.onload = function(e) {
    document.getElementById('sqlInput').value = e.target.result;
    document.getElementById('fileNameBadge').textContent = file.name + ' (' + formatBytes(file.size) + ')';
    document.getElementById('fileInfoRow').style.display = 'flex';
    showAlert('success', 'File loaded: ' + file.name + ' — click Generate Schema.');
  };
  reader.onerror = function() { showAlert('error', 'Could not read file.'); };
  reader.readAsText(file);
}

function resetFileUploadState() {
  document.getElementById('fileInfoRow').style.display = 'none';
  document.getElementById('sqlFileInput').value = '';
  showAlert('', '');
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  var k = 1024;
  var sizes = ['Bytes', 'KB', 'MB', 'GB'];
  var i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function clearInput() {
  document.getElementById('sqlInput').value = '';
  resetFileUploadState();
}

function generateSchema() {
  var sql = document.getElementById('sqlInput').value;
  if (!sql || sql.trim() === '') {
    showAlert('error', 'Please enter or upload SQL before generating.');
    return;
  }
  var btn = document.getElementById('generateBtn');
  var btnContent = document.getElementById('btnContent');
  btnContent.innerHTML = '<span class="spinner"></span> &nbsp;Parsing...';
  btn.disabled = true;
  showAlert('', '');

  fetch('http://localhost:3003/api/parse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sql })
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    if (data.success && data.schema) {
      window._lastSchema = data.schema;
      window._lastSQL = sql;
      showAlert('success', 'Schema generated! Found ' + data.schema.tableCount + ' table(s).');
      renderSchema(data.schema);
      showTab('visualize', document.querySelector('.qv-tab:nth-child(2)'));
    } else {
      showAlert('error', (data.error || 'Could not parse SQL.'));
    }
  })
  .catch(function(err) {
    var msg = (err.data && err.data.error) ? err.data.error : 'Server error — is the backend running on port 3000?';
    showAlert('error', msg);
  })
  .finally(function() {
    btnContent.innerHTML = 'Generate Schema';
    btn.disabled = false;
  });
}

function showAlert(type, msg) {
  var alertBox = document.getElementById('alertBox');
  var alertIcon = document.getElementById('alertIcon');
  var alertMsg = document.getElementById('alertMsg');
  if (type === 'success') {
    alertBox.className = 'qv-alert success';
    alertIcon.textContent = '✓';
  } else if (type === 'error') {
    alertBox.className = 'qv-alert error';
    alertIcon.textContent = '✗';
  } else {
    alertBox.className = 'qv-alert';
    alertIcon.textContent = '';
  }
  alertMsg.textContent = msg;
}