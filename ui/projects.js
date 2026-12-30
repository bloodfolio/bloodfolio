const entries = JSON.parse(document.getElementById('data').textContent)
for (const {project,baseline,change} of entries) Object.assign(project,{baseline,change})
// Prefer reviewed project artwork. Otherwise use the repository owner avatar from GitHub.
const logos = {
 'juanlatorre/bloodtray': 'assets/icon.svg',
 'rishabhx29/serumui': 'site/assets/icon-dark.svg',
 'anomalyco/bloodshot': 'docs/brand/bloodshot-dark.svg',
 'R44VC0RP/bleed': 'web/public/brand/icon-192.png',
 'R44VC0RP/bloom': 'art/logo.png',
 'anomalyco/blood': 'site/public/apple-touch-icon.png',
 'erkamyaman/blood-native': 'assets/icon.svg',
 'BenGFly/retina': 'assets/icon.svg',
 'ilyasakin/bloodpdf': 'web/assets/icon.svg',
 'G-man3207/Hemoglobin': 'brand/icon.svg'
}
const names = {
 serumui:'SerumUI',
 bloodfolio:'BloodFolio', bloodshot:'Bloodshot', bleed:'Bleed', bloom:'Bloom',
 blood:'Blood', 'blood-native':'Blood Native', batatui:'Batatui', retina:'Retina', bloodpdf:'BloodPDF'
}
const titleFor = repo => names[repo.split('/')[1]] || repo.split('/')[1]
const initials = {
 Blood:'BL', Bloodshot:'BS', Bleed:'BE', Bloom:'BM', 'Blood Native':'BN',
 BloodPDF:'BP', Batatui:'BT', Hemoglobin:'HG', Retina:'RE'
}
const $ = selector => document.querySelector(selector)
$('form').onsubmit = e=>e.preventDefault()
$('dialog button').onclick = ()=>$('dialog').close()
