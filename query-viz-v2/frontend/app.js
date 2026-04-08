document.addEventListener('DOMContentLoaded', function() {
  var user = JSON.parse(localStorage.getItem('qv_user'));
  if (user) {
    document.getElementById('navUsername').textContent = user.username;
  }
});

function logout() {
  localStorage.removeItem('qv_user');
  window.location.href = 'login.html';
}

function showTab(tabName, btn) {
  var panels = document.querySelectorAll('.qv-panel');
  panels.forEach(p => p.classList.remove('active'));
  var tabs = document.querySelectorAll('.qv-tab');
  tabs.forEach(t => t.classList.remove('active'));
  document.getElementById('tab-' + tabName).classList.add('active');
  btn.classList.add('active');
}