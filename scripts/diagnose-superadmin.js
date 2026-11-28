const fs = require('fs');
const html = fs.readFileSync('public/superadmin.html', 'utf8');

const elements = {};
const idRegex = /id=["']([^"']+)["']/g;
let m;
while ((m = idRegex.exec(html)) !== null) {
  elements[m[1]] = {
    id: m[1],
    innerHTML: '',
    textContent: '',
    classList: {
      add: function() {},
      remove: function() {}
    },
    addEventListener: function() {},
    value: ''
  };
}

global.document = {
  readyState: 'complete',
  getElementById: (id) => elements[id] || null,
  querySelectorAll: () => [],
  addEventListener: () => {}
};
global.window = {
  location: { pathname: '/superadmin', href: '' },
  addEventListener: () => {}
};
global.localStorage = {
  getItem: () => '', // empty token
  setItem: () => {}
};
// 401 unauthorized simulate
global.fetch = () => Promise.resolve({
  ok: false,
  status: 401,
  json: () => Promise.resolve({ error: 'Unauthorized' })
});

const code = fs.readFileSync('public/superadmin.js', 'utf8');
try {
  eval(code);
  setTimeout(() => {
    console.log('After async:');
    console.log('clients-table-body HTML length:', elements['clients-table-body']?.innerHTML?.length);
    console.log('orders-table-body HTML length:', elements['orders-table-body']?.innerHTML?.length);
  }, 100);
} catch (e) {
  console.error('CRASH:', e);
}
