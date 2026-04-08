function loadHistory() {
  document.getElementById('historyLoading').style.display = 'block';
  document.getElementById('historyList').innerHTML = '';
  document.getElementById('historyEmpty').style.display = 'none';

  fetch('http://localhost:3003/api/history')
    .then(function(res) { return res.json(); })
    .then(function(data) {
      document.getElementById('historyLoading').style.display = 'none';
      var history = data.history || [];
      if (history.length === 0) {
        document.getElementById('historyEmpty').style.display = 'block';
        return;
      }
      renderHistory(history);
    })
    .catch(function() {
      document.getElementById('historyLoading').style.display = 'none';
      document.getElementById('historyList').innerHTML =
        '<div class="qv-alert error" style="display:flex;">Could not load history. Is MongoDB running?</div>';
    });
}

function deleteHistory(id, el) {
  if (!confirm('Delete this history entry?')) return;
  fetch('http://localhost:3003/api/history/' + id, { method: 'DELETE' })
    .then(function(res) { return res.json(); })
    .then(function() {
      var item = el.closest('.history-item');
      item.style.opacity = '0';
      item.style.transform = 'translateX(20px)';
      item.style.transition = 'all 0.3s';
      setTimeout(function() { item.remove(); }, 300);
    })
    .catch(function() { alert('Could not delete. Is MongoDB running?'); });
}

function loadHistorySQL(sql, schemaJSON) {
  document.getElementById('sqlInput').value = sql;
  var schema = JSON.parse(schemaJSON);
  window._lastSchema = schema;
  window._lastSQL = sql;
  renderSchema(schema);
  showTab('visualize', document.querySelector('.qv-tab:nth-child(2)'));
}

function renderHistory(history) {
  var list = document.getElementById('historyList');
  history.forEach(function(item) {
    var div = document.createElement('div');
    div.className = 'history-item';

    var dateStr = new Date(item.createdAt).toLocaleString();
    var tableCount = item.parsedSchema ? item.parsedSchema.tableCount : 0;

    div.innerHTML =
      '<div class="history-item-header">' +
        '<div class="history-meta">' +
          '<span>' + escHtml(dateStr) + '</span>' +
          '<span>' + tableCount + ' table(s)</span>' +
        '</div>' +
      '</div>' +
      '<div class="history-sql-preview">' + escHtml(item.sqlInput.substring(0, 200)) + (item.sqlInput.length > 200 ? '...' : '') + '</div>' +
      '<div class="history-actions">' +
        '<button class="btn-load" onclick="loadHistorySQL(\'' + item.sqlInput.replace(/'/g, '\\\'').replace(/\n/g, '\\n').replace(/\r/g, '') + '\', \'' + JSON.stringify(item.parsedSchema).replace(/'/g, '\\\'') + '\')">Load & View Schema</button>' +
        '<button class="btn-delete" onclick="deleteHistory(\'' + item._id + '\', this)">Delete</button>' +
      '</div>';

    list.appendChild(div);
  });
}

function escHtml(str) {
  var div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}