const fs = require('fs');
const content = fs.readFileSync('d:/Bridge/Codex/Agenda-Residencia/js/pages/CertamesPage.js', 'utf8');
const lines = content.split('\n');
let balance = 0;
lines.forEach((line, i) => {
    const opens = (line.match(/{/g) || []).length;
    const closes = (line.match(/}/g) || []).length;
    balance += opens - closes;
    if (balance < 0) console.log(`Balance negative at line ${i + 1}: ${balance}`);
});
console.log(`Final balance: ${balance}`);
