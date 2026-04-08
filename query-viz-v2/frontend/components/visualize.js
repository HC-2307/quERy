function renderSchema(schema) {
  var tables = schema.tables;

  document.getElementById('vizEmpty').style.display = 'none';
  document.getElementById('vizContainer').style.display = 'block';
  document.getElementById('vizSubtitle').textContent =
    tables.length + ' table(s) · ' + countAllFKs(tables) + ' relationship(s)';

  renderCards(tables);
  renderERDiagram(tables);
  renderRelationships(tables);
  renderJSON(schema);
}

function renderCards(tables) {
  var grid = document.getElementById('tablesGrid');
  grid.innerHTML = '';

  tables.forEach(function(table) {
    var card = document.createElement('div');
    card.className = 'table-card';
    card.id = 'card-' + table.tableName;

    var header = '<div class="table-card-header">' +
      '<div class="table-icon"></div>' +
      '<span class="table-name">' + escHtml(table.tableName) + '</span>' +
      '<span class="table-col-count">' + table.columns.length + ' cols</span>' +
      '</div>';

    var colsHtml = '';
    table.columns.forEach(function(col) {
      var isPK = table.primaryKeys.includes(col.name) || col.isPrimaryKey;
      var isFKCol = table.foreignKeys.some(function(fk) { return fk.column === col.name; });

      var badges = '<div class="col-badges">';
      if (isPK) badges += '<span class="badge-pk">PK</span>';
      if (isFKCol) badges += '<span class="badge-fk">FK</span>';
      badges += '</div>';

      var constraints = [];
      if (col.notNull) constraints.push('NOT NULL');
      if (col.unique) constraints.push('UNIQUE');
      var constraintStr = constraints.length > 0 ? ' (' + constraints.join(', ') + ')' : '';

      colsHtml += '<div class="table-col">' +
        '<span class="col-name">' + escHtml(col.name) + '</span>' +
        '<span class="col-type">' + escHtml(col.type) + constraintStr + '</span>' +
        badges +
        '</div>';
    });

    card.innerHTML = header + '<div class="table-cols">' + colsHtml + '</div>';
    grid.appendChild(card);
  });
}

function renderERDiagram(tables) {
  var canvas = document.getElementById('erCanvas');
  var ctx = canvas.getContext('2d');

  var CARD_W = 180;
  var CARD_H_BASE = 44;
  var ROW_H = 26;
  var COLS = Math.min(3, tables.length);
  var PAD_X = 40;
  var PAD_Y = 40;
  var GAP_X = 60;
  var GAP_Y = 50;

  var tableHeights = tables.map(function(t) {
    return CARD_H_BASE + t.columns.length * ROW_H;
  });

  var positions = {};
  tables.forEach(function(table, i) {
    var col = i % COLS;
    var row = Math.floor(i / COLS);
    var x = PAD_X + col * (CARD_W + GAP_X);
    var y = PAD_Y + row * (Math.max.apply(null, tableHeights) + GAP_Y);
    positions[table.tableName] = { x: x, y: y, w: CARD_W, h: tableHeights[i] };
  });

  var rows = Math.ceil(tables.length / COLS);
  var maxH = Math.max.apply(null, tableHeights);
  canvas.width  = PAD_X * 2 + COLS * CARD_W + (COLS - 1) * GAP_X;
  canvas.height = PAD_Y * 2 + rows * maxH + (rows - 1) * GAP_Y;

  window._erPositions = positions;
  window._erTables = tables;
  window._erCanvas = canvas;

  drawER(ctx, tables, positions, CARD_W, CARD_H_BASE, ROW_H, canvas);
}

function drawER(ctx, tables, positions, CARD_W, CARD_H_BASE, ROW_H, canvas) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  var isDark = document.body.classList.contains('dark') ||
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  var colors = {
    bg: isDark ? '#1a1d27' : '#ffffff',
    header: isDark ? '#22263a' : '#f0f4ff',
    border: isDark ? '#2e3350' : '#c5cde8',
    text: isDark ? '#e8eaf6' : '#1e2240',
    muted: isDark ? '#8892b0' : '#6b7280',
    pk: '#fbbf24',
    fk: '#34d399',
    accent: '#4f8ef7',
    line: isDark ? '#4f8ef7' : '#3b7de8',
    type: isDark ? '#a78bfa' : '#7c3aed'
  };

  tables.forEach(function(table) {
    table.foreignKeys.forEach(function(fk) {
      var from = positions[table.tableName];
      var to   = positions[fk.refTable];
      if (!from || !to) return;

      var colIdx = table.columns.findIndex(function(c) { return c.name === fk.column; });
      var fromY = from.y + CARD_H_BASE + colIdx * ROW_H + ROW_H / 2;
      var fromX = from.x + CARD_W;
      var toX = to.x;
      var toY = to.y + CARD_H_BASE / 2;

      if (from.x > to.x) { fromX = from.x; toX = to.x + CARD_W; }

      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      var cpX = (fromX + toX) / 2;
      ctx.bezierCurveTo(cpX, fromY, cpX, toY, toX, toY);
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      drawArrow(ctx, cpX, toY, toX, toY, colors.line);

      var midX = (fromX + toX) / 2;
      var midY = (fromY + toY) / 2 - 8;
      ctx.fillStyle = colors.line;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('FK', midX, midY);
    });
  });

  tables.forEach(function(table) {
    var p = positions[table.tableName];
    if (!p) return;
    var x = p.x, y = p.y, w = p.w, h = p.h;

    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;

    roundRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = colors.bg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    roundRectTop(ctx, x, y, w, CARD_H_BASE, 8);
    ctx.fillStyle = colors.header;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x, y + CARD_H_BASE);
    ctx.lineTo(x + w, y + CARD_H_BASE);
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 0.5;
    ctx.stroke();

    ctx.fillStyle = colors.accent;
    ctx.font = 'bold 12px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(table.tableName, x + 10, y + CARD_H_BASE / 2 + 4);

    table.columns.forEach(function(col, ci) {
      var rowY = y + CARD_H_BASE + ci * ROW_H;
      var isPK = table.primaryKeys.includes(col.name) || col.isPrimaryKey;
      var isFKCol = table.foreignKeys.some(function(fk) { return fk.column === col.name; });

      if (ci > 0) {
        ctx.beginPath();
        ctx.moveTo(x, rowY);
        ctx.lineTo(x + w, rowY);
        ctx.strokeStyle = isDark ? '#1c1f31' : '#e8edf8';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      var bx = x + 8;
      if (isPK) {
        ctx.fillStyle = 'rgba(251,191,36,0.18)';
        ctx.fillRect(bx, rowY + 6, 20, 14);
        ctx.fillStyle = colors.pk;
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PK', bx + 10, rowY + 16);
        bx += 24;
      }
      if (isFKCol) {
        ctx.fillStyle = 'rgba(52,211,153,0.15)';
        ctx.fillRect(bx, rowY + 6, 20, 14);
        ctx.fillStyle = colors.fk;
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FK', bx + 10, rowY + 16);
        bx += 24;
      }

      ctx.fillStyle = colors.text;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(col.name, x + 56, rowY + ROW_H / 2 + 4);

      ctx.fillStyle = colors.type;
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      var typeStr = col.type.length > 10 ? col.type.substring(0, 9) + '…' : col.type;
      ctx.fillText(typeStr, x + w - 8, rowY + ROW_H / 2 + 4);
    });
  });
}

function drawArrow(ctx, fromX, fromY, toX, toY, color) {
  var headLen = 8;
  var angle = Math.atan2(toY - fromY, toX - fromX);
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - headLen * Math.cos(angle - Math.PI / 6), toY - headLen * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - headLen * Math.cos(angle + Math.PI / 6), toY - headLen * Math.sin(angle + Math.PI / 6));
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([]);
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function roundRectTop(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function renderRelationships(tables) {
  var relList = document.getElementById('relationsList');
  relList.innerHTML = '';
  var allFKs = countAllFKs(tables, true);

  if (allFKs.length === 0) {
    relList.innerHTML = '<div class="no-relations">No foreign key relationships found.</div>';
    return;
  }

  allFKs.forEach(function(fk) {
    var row = document.createElement('div');
    row.className = 'relation-row';
    row.innerHTML =
      '<div class="rel-from"><span class="rel-table">' + escHtml(fk.fromTable) + '</span>' +
      '.<span class="rel-col">' + escHtml(fk.fromCol) + '</span></div>' +
      '<span class="rel-arrow">──FK──▶</span>' +
      '<div class="rel-from"><span class="rel-table">' + escHtml(fk.toTable) + '</span>' +
      '.<span class="rel-col">' + escHtml(fk.toCol) + '</span></div>';
    relList.appendChild(row);
  });
}

function exportSQL() {
  var schema = window._lastSchema;
  if (!schema || !schema.tables) {
    alert('No schema loaded. Generate a schema first.');
    return;
  }

  var lines = [];
  lines.push('-- ============================================');
  lines.push('-- SQL Schema exported by Query-Viz');
  lines.push('-- Generated: ' + new Date().toLocaleString());
  lines.push('-- ============================================');
  lines.push('');

  schema.tables.forEach(function(table) {
    lines.push('CREATE TABLE ' + table.tableName + ' (');
    var defs = [];

    table.columns.forEach(function(col) {
      var def = '  ' + col.name + ' ' + col.type;
      if (col.notNull) def += ' NOT NULL';
      if (col.unique && !col.isPrimaryKey) def += ' UNIQUE';
      if (col.defaultVal !== null && col.defaultVal !== undefined) def += ' DEFAULT ' + col.defaultVal;
      if (col.isPrimaryKey && table.primaryKeys.length === 1) def += ' PRIMARY KEY';
      defs.push(def);
    });

    if (table.primaryKeys.length > 1) {
      defs.push('  PRIMARY KEY (' + table.primaryKeys.join(', ') + ')');
    }

    table.foreignKeys.forEach(function(fk) {
      defs.push('  FOREIGN KEY (' + fk.column + ') REFERENCES ' + fk.refTable + '(' + fk.refColumn + ')');
    });

    lines.push(defs.join(',\n'));
    lines.push(');');
    lines.push('');
  });

  var sqlText = lines.join('\n');
  var blob = new Blob([sqlText], { type: 'text/plain' });
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  a.href     = url;
  a.download = 'schema_export.sql';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  document.getElementById('sqlExportBox').textContent = sqlText;
  document.getElementById('sqlExportPanel').style.display = 'block';
}

function renderJSON(schema) {
  document.getElementById('jsonOutput').textContent = JSON.stringify(schema, null, 2);
}

function copyJSON() {
  var text = document.getElementById('jsonOutput').textContent;
  if (!text) return;
  navigator.clipboard.writeText(text).then(function() {
    var btn = document.querySelector('.btn-copy');
    var orig = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(function() { btn.textContent = orig; }, 2000);
  });
}

function copySQL() {
  var text = document.getElementById('sqlExportBox').textContent;
  if (!text) return;
  navigator.clipboard.writeText(text).then(function() {
    var btn = document.getElementById('copySQLBtn');
    btn.textContent = 'Copied!';
    setTimeout(function() { btn.textContent = 'Copy SQL'; }, 2000);
  });
}

function countAllFKs(tables, returnArray) {
  var arr = [];
  tables.forEach(function(t) {
    t.foreignKeys.forEach(function(fk) {
      arr.push({ fromTable: t.tableName, fromCol: fk.column, toTable: fk.refTable, toCol: fk.refColumn });
    });
  });
  return returnArray ? arr : arr.length;
}

function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}